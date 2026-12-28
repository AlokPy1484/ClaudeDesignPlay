import { bakeGradient, defaultColor, hexToRgb, type BubbleColor } from "./color";
import { FRAGMENT, VERTEX } from "./shader";

export type BubbleItem = {
  id: string;
  /** Not drawn. Used as the accessible name of the bubble. */
  label: string;
  /** Image URL. A square SVG with a transparent background looks best. */
  logo: string;
  /** 6-digit hex, the logo's own colour. Lights the bubble from inside, see `color.glow`. */
  tint: string;
};

export type BubbleOptions = {
  background?: string;
  /** How much of the area the bubbles fill, 0 to about 0.5. */
  fill?: number;
  /** Logo half-width as a fraction of the bubble's radius. */
  logoSize?: number;
  /** Anything left out keeps its value from `defaultColor`. */
  color?: Partial<BubbleColor>;
  /** Brightness of the reflections. */
  shine?: number;
  onSelect?: (id: string) => void;
};

export type Bubbles = {
  shuffle(): void;
  /** Recolours live, without restarting. Anything left out goes back to its default. */
  setColor(color: Partial<BubbleColor>): void;
  dispose(): void;
};

type Body = {
  x: number; y: number; vx: number; vy: number;
  r: number; vr: number; target: number; weight: number;
  // Squash: direction and amount in one vector, on a spring so it jiggles.
  qx: number; qy: number; wx: number; wy: number;
  hover: number; over: boolean; seed: number;
  tint: [number, number, number];
  button: HTMLButtonElement;
};

const LOGO_PX = 512;
const STEP = 1 / 120;
const STRIDE = 14;

const MODES = { rainbow: 0, gradient: 1, single: 2, logo: 2 };

/** Random sizes that always include one clear hero and some small ones. */
function randomWeights(count: number) {
  const weights = Array.from({ length: count }, (_, i) => {
    const step = count > 1 ? i / (count - 1) : 0;
    return (1 - 0.66 * Math.pow(step, 0.75)) * (0.92 + Math.random() * 0.16);
  });
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [weights[i], weights[j]] = [weights[j], weights[i]];
  }
  return weights;
}

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.error("Bubble shader:", gl.getProgramInfoLog(program));
  return null;
}

/** Fills `root` (which needs a size and position: relative) with bubbles. */
export function createBubbles(root: HTMLElement, items: BubbleItem[], options: BubbleOptions = {}): Bubbles {
  const { background = "#0b0b0c", fill = 0.44, logoSize = 0.42, shine = 1, onSelect } = options;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const abort = new AbortController();
  const { signal } = abort;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  root.append(canvas);

  let width = 0;
  let height = 0;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let flow = 0;
  let color: BubbleColor = { ...defaultColor, ...options.color };
  let onScreen = true;
  let placed = false;
  const light = { x: 0, y: 0, tx: 0, ty: 0 };
  const pointer = { x: 0, y: 0, inside: false };
  let held: { body: Body; dx: number; dy: number; moved: number } | null = null;

  const weights = randomWeights(items.length);
  const bodies = items.map((item, i): Body => {
    // A real button over each bubble gives clicks, focus and screen readers for free.
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", item.label);
    button.style.cssText =
      "position:absolute;left:0;top:0;padding:0;border:0;border-radius:50%;background:none;cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent";
    root.append(button);

    const body: Body = {
      x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, target: 0, weight: weights[i],
      qx: 0, qy: 0, wx: 0, wy: 0, hover: 0, over: false, seed: Math.random(),
      tint: hexToRgb(item.tint), button,
    };
    const poke = () => {
      const angle = Math.random() * Math.PI * 2;
      body.wx += Math.cos(angle) * 2.6;
      body.wy += Math.sin(angle) * 2.6;
    };
    button.addEventListener("pointerenter", () => (body.over = true), { signal });
    button.addEventListener("pointerleave", () => (body.over = false), { signal });
    button.addEventListener("focus", () => (body.over = button.matches(":focus-visible")), { signal });
    button.addEventListener("blur", () => (body.over = false), { signal });
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      const box = root.getBoundingClientRect();
      button.setPointerCapture(event.pointerId);
      button.style.cursor = "grabbing";
      Object.assign(pointer, { x: event.clientX - box.left, y: event.clientY - box.top });
      held = { body, dx: body.x - pointer.x, dy: body.y - pointer.y, moved: 0 };
      wake();
    }, { signal });
    const release = () => {
      button.style.cursor = "grab";
      // The click event comes right after pointerup and still needs `moved`.
      const drop = held;
      setTimeout(() => { if (held === drop) held = null; });
    };
    button.addEventListener("pointerup", release, { signal });
    button.addEventListener("pointercancel", release, { signal });
    button.addEventListener("click", () => {
      if (held && held.moved > 6) return; // that was a drag
      poke();
      onSelect?.(item.id);
      wake();
    }, { signal });
    return body;
  });

  // ---- Physics -----------------------------------------------------------

  function size() {
    let area = 0;
    for (const b of bodies) area += Math.PI * b.weight * b.weight;
    const scale = Math.min(
      Math.sqrt((width * height * fill) / area),
      (Math.min(width, height) * 0.36) / Math.max(...bodies.map((b) => b.weight)),
    );
    for (const b of bodies) b.target = b.weight * scale;
  }

  function step(dt: number) {
    const gap = Math.min(width, height) * 0.012;
    // Pull harder along the short side, so the cluster takes the shape of its box.
    const aspect = width / Math.max(1, height);
    const pullX = 5 / Math.max(1, aspect);
    const pullY = 5 * Math.min(1, aspect);

    for (const b of bodies) {
      b.vr += ((b.target * (1 + b.hover * 0.05) - b.r) * 90 - b.vr * 13) * dt;
      b.r = Math.max(0, b.r + b.vr * dt);
      b.hover += ((b.over || held?.body === b ? 1 : 0) - b.hover) * Math.min(1, dt * 9);

      let ax = (width / 2 - b.x) * pullX;
      let ay = (height / 2 - b.y) * pullY;
      if (!still.matches) {
        ax += Math.sin(clock * 0.5 + b.seed * 50) * 26;
        ay += Math.cos(clock * 0.43 + b.seed * 90) * 26;
      }
      if (held?.body === b) {
        ax = (pointer.x + held.dx - b.x) * 260 - b.vx * 22;
        ay = (pointer.y + held.dy - b.y) * 260 - b.vy * 22;
      }
      b.vx = (b.vx + ax * dt) * (1 - 2.4 * dt);
      b.vy = (b.vy + ay * dt) * (1 - 2.4 * dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Stretch along the direction of travel, using the doubled angle.
      const speed = Math.hypot(b.vx, b.vy);
      const stretch = Math.min(0.11, speed / 7000);
      const goalX = speed > 1 ? (stretch * (b.vx * b.vx - b.vy * b.vy)) / (speed * speed) : 0;
      const goalY = speed > 1 ? (stretch * 2 * b.vx * b.vy) / (speed * speed) : 0;
      b.wx += ((goalX - b.qx) * 320 - b.wx * 7) * dt;
      b.wy += ((goalY - b.qy) * 320 - b.wy * 7) * dt;
      b.qx = Math.max(-0.14, Math.min(0.14, b.qx + b.wx * dt));
      b.qy = Math.max(-0.14, Math.min(0.14, b.qy + b.wy * dt));
    }

    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const overlap = a.r + b.r + gap - dist;
        if (overlap <= 0) continue;
        const nx = dx / dist;
        const ny = dy / dist;
        const ma = held?.body === a ? 1e9 : a.r * a.r + 1;
        const mb = held?.body === b ? 1e9 : b.r * b.r + 1;
        const share = mb / (ma + mb);
        a.x -= nx * overlap * share * 0.5;
        a.y -= ny * overlap * share * 0.5;
        b.x += nx * overlap * (1 - share) * 0.5;
        b.y += ny * overlap * (1 - share) * 0.5;
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (closing <= 0) continue;
        a.vx -= nx * closing * share * 1.2;
        a.vy -= ny * closing * share * 1.2;
        b.vx += nx * closing * (1 - share) * 1.2;
        b.vy += ny * closing * (1 - share) * 1.2;
        // Flatten both along the line of the hit.
        const dent = Math.min(1.6, closing / 260);
        const cx = (nx * nx - ny * ny) * dent;
        const cy = 2 * nx * ny * dent;
        a.wx -= cx * share; a.wy -= cy * share;
        b.wx -= cx * (1 - share); b.wy -= cy * (1 - share);
      }
    }

    for (const b of bodies) {
      const m = b.r + gap;
      if (b.x < m) { b.x = m; b.vx = Math.abs(b.vx) * 0.3; }
      if (b.x > width - m) { b.x = width - m; b.vx = -Math.abs(b.vx) * 0.3; }
      if (b.y < m) { b.y = m; b.vy = Math.abs(b.vy) * 0.3; }
      if (b.y > height - m) { b.y = height - m; b.vy = -Math.abs(b.vy) * 0.3; }
    }
  }

  function scatter() {
    bodies.forEach((b, i) => {
      const angle = i * 2.4 + b.seed;
      b.x = width / 2 + Math.cos(angle) * width * 0.3;
      b.y = height / 2 + Math.sin(angle) * height * 0.3;
    });
  }

  /** Jump to the resting layout, for people who prefer no motion. */
  function settle() {
    for (const b of bodies) b.r = b.target;
    for (let i = 0; i < 1500; i++) step(STEP);
  }

  // ---- Drawing -----------------------------------------------------------

  const data = new Float32Array(bodies.length * STRIDE);
  let gl: WebGL2RenderingContext | null = null;
  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  const images: (HTMLImageElement | null)[] = items.map(() => null);

  function setup() {
    gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
    const program = gl && !gl.isContextLost() ? createProgram(gl) : null;
    if (!gl || !program) {
      gl = null;
      flat(true);
      return;
    }
    flat(false);
    gl.useProgram(program);
    uniforms = Object.fromEntries(
      [
        "view", "light", "shine", "logoSize", "logos", "gradient", "flow", "mode", "amount", "strength", "spread",
        "middle", "saturation", "bands", "direction", "swirl", "shift", "variation", "contrast",
      ].map((n) => [n, gl!.getUniformLocation(program, n)]),
    );
    gl.uniform1f(uniforms.shine, shine);
    gl.uniform1f(uniforms.logoSize, logoSize);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(...hexToRgb(background), 1);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    [[4, 0], [4, 4], [3, 8], [3, 11]].forEach(([count, offset], i) => {
      gl!.enableVertexAttribArray(i);
      gl!.vertexAttribPointer(i, count, gl!.FLOAT, false, STRIDE * 4, offset * 4);
      gl!.vertexAttribDivisor(i, 1);
    });

    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, LOGO_PX, LOGO_PX, Math.max(1, items.length));
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    images.forEach((image, i) => image && upload(image, i));

    // The gradient gets its own slot, so logo uploads never disturb it.
    gl.uniform1i(uniforms.logos, 0);
    gl.uniform1i(uniforms.gradient, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.activeTexture(gl.TEXTURE0);
    applyColor();
  }

  let glowing = [0, 0, 0];
  let single = [0, 0, 0];
  function applyColor() {
    glowing = hexToRgb(color.glowColor);
    single = hexToRgb(color.color);
    if (!gl) return;
    gl.activeTexture(gl.TEXTURE1);
    const row = bakeGradient(color.stops);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, row.length / 4, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, row);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(uniforms.mode, MODES[color.mode]);
    for (const key of ["amount", "strength", "spread", "saturation", "bands", "swirl", "shift", "variation", "contrast"] as const) {
      gl.uniform1f(uniforms[key], color[key]);
    }
    gl.uniform1f(uniforms.middle, color.center);
    const angle = (color.angle * Math.PI) / 180;
    gl.uniform2f(uniforms.direction, Math.sin(angle), Math.cos(angle));
  }

  function upload(image: HTMLImageElement, layer: number) {
    if (!gl) return;
    const tile = document.createElement("canvas");
    tile.width = tile.height = LOGO_PX;
    const ctx = tile.getContext("2d")!;
    // Keep the logo's own proportions, with a clear margin so its edges never smear.
    const room = LOGO_PX * 0.94;
    const w = image.naturalWidth || 1;
    const h = image.naturalHeight || 1;
    const k = room / Math.max(w, h);
    ctx.drawImage(image, (LOGO_PX - w * k) / 2, (LOGO_PX - h * k) / 2, w * k, h * k);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, LOGO_PX, LOGO_PX, 1, gl.RGBA, gl.UNSIGNED_BYTE, tile);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }

  /** Without WebGL, the buttons themselves are drawn as simple CSS bubbles. */
  function flat(on: boolean) {
    canvas.hidden = on;
    canvas.style.display = on ? "none" : "block";
    if (on) root.style.background = background;
    bodies.forEach((b, i) => {
      b.button.style.background = on
        ? `url("${items[i].logo.replace(/"/g, "%22")}") center/42% no-repeat, radial-gradient(circle at 32% 24%, #fff9 0 4%, #fff2 12%, transparent 32%), radial-gradient(circle, transparent 55%, ${items[i].tint}66 100%)`
        : "none";
    });
  }

  function draw() {
    bodies.forEach((b, i) => {
      const light = color.glow === "off" ? 0 : color.glowAmount;
      const glow = (color.glow === "custom" ? glowing : b.tint).map((v) => v * light);
      const paint = color.mode === "logo" ? b.tint : single;
      data.set([b.x, b.y, b.r, i, b.qx, b.qy, b.hover, b.seed, ...glow, ...paint], i * STRIDE);
      b.button.style.width = b.button.style.height = `${b.r * 2}px`;
      b.button.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px)`;
    });
    if (!gl) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.uniform2f(uniforms.view, width, height);
    gl.uniform1f(uniforms.flow, flow);
    gl.uniform2f(uniforms.light, light.x, light.y);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bodies.length);
  }

  let owed = 0;
  function tick(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    for (owed += dt; owed >= STEP; owed -= STEP) step(STEP);
    if (!still.matches) {
      clock += dt;
      flow += dt * color.speed;
      light.x += (light.tx - light.x) * Math.min(1, dt * 4);
      light.y += (light.ty - light.y) * Math.min(1, dt * 4);
    }
    draw();
    // With reduced motion, only keep going while something is responding to the person.
    const busy = !still.matches || held || bodies.some((b) =>
      Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vr) > 1 ||
      Math.abs(b.wx) + Math.abs(b.wy) > 0.01 ||
      Math.abs((b.over ? 1 : 0) - b.hover) > 0.01);
    if (busy && onScreen) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (raf || !onScreen || signal.aborted) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // ---- Wiring ------------------------------------------------------------

  root.addEventListener("pointermove", (event) => {
    const box = root.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (held) held.moved += Math.hypot(x - pointer.x, y - pointer.y);
    Object.assign(pointer, { x, y, inside: true });
    light.tx = (x / width) * 2 - 1;
    light.ty = 1 - (y / height) * 2;
    wake();
  }, { signal });
  root.addEventListener("pointerleave", () => { light.tx = light.ty = 0; }, { signal });
  root.addEventListener("focusin", wake, { signal });
  root.addEventListener("focusout", wake, { signal });
  still.addEventListener("change", wake, { signal });

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault(); // lets the browser restore it
    gl = null;
    flat(true);
  }, { signal });
  canvas.addEventListener("webglcontextrestored", () => { setup(); wake(); }, { signal });

  setup();
  items.forEach((item, i) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (signal.aborted) return;
      images[i] = image;
      upload(image, i);
      wake();
    };
    image.src = item.logo;
  });

  const resize = new ResizeObserver(() => {
    const w = root.clientWidth;
    const h = root.clientHeight;
    if (!w || !h) return;
    for (const b of bodies) {
      if (placed) { b.x *= w / width; b.y *= h / height; }
    }
    width = w;
    height = h;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    size();
    if (!placed) { scatter(); placed = true; }
    if (still.matches) settle();
    draw();
    wake();
  });
  resize.observe(root);

  const visible = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    wake();
  });
  visible.observe(root);

  return {
    shuffle() {
      const next = randomWeights(bodies.length);
      bodies.forEach((b, i) => (b.weight = next[i]));
      size();
      if (still.matches) settle();
      wake();
    },
    setColor(next) {
      color = { ...defaultColor, ...next };
      applyColor();
      wake();
    },
    dispose() {
      abort.abort();
      cancelAnimationFrame(raf);
      resize.disconnect();
      visible.disconnect();
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      for (const b of bodies) b.button.remove();
    },
  };
}
