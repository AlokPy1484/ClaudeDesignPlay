import { bakeGradient, defaultColor, hexToRgb, type BubbleColor } from "./color";
import { createHeader, HEADER, type HeaderActions } from "./header";
import { createInfoDrawer, spent } from "./info-drawer";
import { FRAGMENT, VERTEX } from "./shader";

export type BubbleItem = {
  id: string;
  /** Shown in the drawer at the top while this one is hovered, focused or tapped. */
  title: string;
  subtitle?: string;
  /** Minutes and tokens spent on it, shown in the drawer. */
  minutes?: number;
  tokens?: number;
  /** Image URL. A square SVG with a transparent background looks best. */
  logo: string;
  /** 6-digit hex, the logo's own colour. Lights the bubble from inside, see `color.glow`. */
  tint: string;
};

/** A bubble that waits at the top and dives into the others when one of them is hovered. */
export type Mascot = { label: string; logo: string; tint: string };

export type BubbleOptions = HeaderActions & {
  /** Also brings the header: its name, and the close, menu and edit buttons. */
  mascot?: Mascot;
  background?: string;
  /** Colour of the title in the drawer. The subtitle is a fainter version of it. */
  textColor?: string;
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
  hover: number; seed: number;
  // The logo's pop, on its own spring, and how far the bubble has stepped back.
  pop: number; wp: number; dim: number;
  tint: [number, number, number];
  button: HTMLButtonElement;
};

const LOGO_PX = 512;
const STEP = 1 / 120;
const STRIDE = 17;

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

const DIVE = 15000; // px/s², how hard the mascot is thrown down
const TOP_SPEED = 1900; // px/s

/** Fills `root` (which needs a size and position: relative) with bubbles. */
export function createBubbles(root: HTMLElement, items: BubbleItem[], options: BubbleOptions = {}): Bubbles {
  const { background = "#0b0b0c", textColor = "#f2f2f2", fill = 0.44, logoSize = 0.42, shine = 1, mascot, onSelect } = options;
  // The mascot is drawn like any other bubble and always comes last.
  const cast: BubbleItem[] = mascot ? [...items, { id: "mascot", title: mascot.label, ...mascot }] : items;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const abort = new AbortController();
  const { signal } = abort;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  root.append(canvas);
  const info = createInfoDrawer(root, items, textColor);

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
  let active: Body | null = null; // the bubble being hovered, focused or tapped
  // Where the mouse was when it last touched the active bubble, see hover().
  let anchor = { x: 0, y: 0 };
  // The info drawer: its full height, where its lower edge is now, and where it's headed.
  let drawerHeight = 0;
  let ceiling = 0;
  let ceilingSpeed = 0;
  let ceilingGoal = 0;
  let linger = 0;
  // The mascot's radius at its perch and in the cluster, the middle of its perch, the strip
  // the header keeps free at the top, and the dive.
  let perchRadius = 0;
  let dotRadius = 0;
  let perchY = 0;
  let perch = 0;
  let perchWall = 0; // keeps the others out of that strip, and lifts while the mascot is away
  let diving = 0; // seconds of thrust left
  const aim = { x: 0, y: 0 }; // where this dive is headed, somewhere else each time
  let joined = 0; // seconds since it left its perch, 0 while it's there
  let ride = 1; // opacity of the edit button, which travels on the mascot for a while
  let skin = 0; // 0 = just the mascot's logo, 1 = its bubble is fully there
  let onDot = false; // the mouse is on the mascot
  let held: { body: Body; dx: number; dy: number; moved: number } | null = null;

  const weights = randomWeights(items.length);
  const bodies = cast.map((item, i): Body => {
    // A real button over each bubble gives clicks, focus and screen readers for free.
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", item.title);
    const about = [item.subtitle, ...spent(item).map(({ label, value }) => `${label}: ${value}.`)].filter(Boolean).join(" ");
    if (about) button.setAttribute("aria-description", about);
    button.style.cssText =
      "position:absolute;left:0;top:0;padding:0;border:0;border-radius:50%;background:none;cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent";
    root.append(button);

    const body: Body = {
      x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, target: 0, weight: weights[i] ?? 0,
      qx: 0, qy: 0, wx: 0, wy: 0, hover: 0, pop: 0, wp: 0, dim: 0, seed: Math.random(),
      tint: hexToRgb(item.tint), button,
    };
    const poke = () => {
      const angle = Math.random() * Math.PI * 2;
      body.wx += Math.cos(angle) * 2.6;
      body.wy += Math.sin(angle) * 2.6;
    };
    const leave = () => { if (active === body) active = null; wake(); };
    button.addEventListener("focus", () => { if (body !== dot && button.matches(":focus-visible")) active = body; wake(); }, { signal });
    button.addEventListener("blur", leave, { signal });
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      const box = root.getBoundingClientRect();
      button.setPointerCapture(event.pointerId);
      button.style.cursor = "grabbing";
      Object.assign(pointer, { x: event.clientX - box.left, y: event.clientY - box.top });
      if (body !== dot) active = body;
      anchor = { x: pointer.x, y: pointer.y };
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

  const dot = mascot ? bodies[bodies.length - 1] : null;
  const crowd = bodies.filter((b) => b !== dot);
  const header = mascot ? createHeader(root, mascot.label, options) : null;

  // ---- Physics -----------------------------------------------------------

  /** Works out the mascot's spot and the drawer's height, then everything that depends on them. */
  function measure() {
    const short = Math.min(width, height);
    let least = 0;
    if (dot) {
      const normal = Math.max(27, Math.min(48, short * 0.078));
      dotRadius = Math.min(normal * color.mascotSize, height * 0.17);
      perchRadius = HEADER.mascotRadius * color.mascotSize;
      perchY = HEADER.mascotY * color.mascotSize;
      perch = HEADER.height + (HEADER.mascotY + 30) * (color.mascotSize - 1);
      // Reaches lower than the normal header, so that it has bubbles to push.
      least = HEADER.height + short * 0.05;
    }
    drawerHeight = info.measure(width, least, height * 0.55);
    if (ceilingGoal) ceilingGoal = drawerHeight;
    size();
  }

  /** Sizes the bubbles for the room below the drawer. They only shrink if they wouldn't fit. */
  function size() {
    const room = height - (ceilingGoal || perch);
    const taken = ceilingGoal ? Math.PI * dotRadius * dotRadius : 0; // the mascot needs space too
    let area = 0;
    for (const b of crowd) area += Math.PI * b.weight * b.weight;
    const scale = Math.min(
      Math.sqrt((width * height * fill) / area),
      Math.sqrt((width * room * Math.max(fill, 0.56) - taken) / area),
      Math.min(Math.min(width, height) * 0.36, room * 0.42) / Math.max(...crowd.map((b) => b.weight)),
    );
    for (const b of crowd) b.target = b.weight * scale;
  }

  /** Bigger bubbles are heavier. The mascot is small, so it gets extra weight to break in. */
  function mass(b: Body) {
    if (held?.body === b) return 1e9;
    const area = b.r * b.r + 1;
    if (b !== dot) return area;
    return area * (diving ? 14 : joined ? 1 : 5);
  }

  function step(dt: number) {
    const gap = Math.min(width, height) * 0.012;
    // Pull harder along the short side, so the cluster takes the shape of its box.
    const aspect = width / Math.max(1, height);
    const pullX = 5 / Math.max(1, aspect);
    const pullY = 5 * Math.min(1, aspect);

    if (still.matches) ceiling = ceilingGoal;
    else {
      ceilingSpeed += ((ceilingGoal - ceiling) * 190 - ceilingSpeed * 27) * dt;
      ceiling = Math.max(0, ceiling + ceilingSpeed * dt);
    }

    perchWall += ((joined ? 0 : perch) - perchWall) * Math.min(1, dt * 9);
    const floor = Math.max(ceiling, perchWall); // how high the crowd may rise
    const middle = (floor + height) / 2;
    diving = Math.max(0, diving - dt);
    if (joined) joined += dt;
    // The button makes the first part of the trip fully visible. Slow dives stretch that out.
    const pace = Math.min(1, color.mascotSpeed);
    if (!joined && skin < 0.4) ride = Math.min(1, ride + dt * 5);
    else if (!joined || joined > color.editStay / pace) ride = Math.max(0, ride - dt * 4.5 * pace);
    if (dot) {
      dot.target = joined ? dotRadius : perchRadius;
      // The bubble forms the moment the dive starts, and melts away again near the perch.
      const away = joined || Math.hypot(dot.x - width / 2, dot.y - perchY) > perchRadius * 1.2;
      skin += ((away ? 1 : 0) - skin) * Math.min(1, dt * (away ? 11 * Math.max(1, color.mascotSpeed) : 6));
    }

    for (const b of bodies) {
      b.vr += ((b.target - b.r) * 90 - b.vr * 13) * dt;
      b.r = Math.max(0, b.r + b.vr * dt);
      const on = active === b || (b === dot && onDot) ? 1 : 0;
      const faded = active && !on && (b !== dot || (joined > 0.9 && !diving)) ? 1 : 0; // Dot stays lit for its dive
      b.hover += (on - b.hover) * Math.min(1, dt * 9);
      b.dim += (faded - b.dim) * Math.min(1, dt * 9);
      // Loose enough to overshoot, which is what makes it a pop.
      b.wp += ((on - b.pop) * 420 - b.wp * (still.matches ? 41 : 15)) * dt;
      b.pop += b.wp * dt;

      let ax = (width / 2 - b.x) * pullX;
      let ay = (middle - b.y) * pullY;
      if (!still.matches && !on) {
        ax += Math.sin(clock * 0.5 + b.seed * 50) * 26;
        ay += Math.cos(clock * 0.43 + b.seed * 90) * 26;
      }
      if (b === dot && !joined) {
        // Back up to its perch, where it bobs a little.
        const bob = still.matches ? 0 : Math.sin(clock * 1.7) * 60;
        ax = (width / 2 - b.x) * 60 - b.vx * 9;
        ay = (perchY - b.y) * 60 - b.vy * 9 + bob;
      } else if (b === dot && diving) {
        const dx = aim.x - b.x;
        const dy = aim.y - b.y;
        const far = Math.hypot(dx, dy) || 1;
        const thrust = Math.hypot(b.vx, b.vy) < TOP_SPEED * color.mascotSpeed ? DIVE * color.mascotSpeed ** 2 : 0;
        ax = (dx / far) * thrust;
        ay = (dy / far) * thrust;
        if (dy <= 0 || far < b.r * 0.5) {
          // It's in. From here on it's a bubble like any other, with the same pull to the centre.
          diving = 0;
          b.vx *= 0.3;
          b.vy *= 0.3;
        }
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
        const ma = mass(a);
        const mb = mass(b);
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
        const dent = Math.min(b === dot ? 3.2 : 1.6, closing / 260);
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
      const top = b === dot ? (joined ? ceiling : -height) : floor; // the perch may touch the top edge
      const push = top === ceiling ? Math.max(0, ceilingSpeed) : 0;
      if (b.y < top + m) {
        // The drawer's edge is a moving wall: it shoves the bubble down and flattens it.
        const hit = push - b.vy;
        b.y = top + m;
        if (b === dot) b.vy = Math.max(0, b.vy); // keeps its own speed, however fast the drawer is
        else if (hit > 0) {
          b.wx += Math.min(1.2, hit / 400);
          b.vy = Math.max(Math.abs(b.vy) * 0.3, push);
        }
      }
      if (b.y > height - m) { b.y = height - m; b.vy = -Math.abs(b.vy) * 0.3; }
    }
  }

  function scatter() {
    if (dot) { dot.x = width / 2; dot.y = perchY; }
    crowd.forEach((b, i) => {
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
  const images: (HTMLImageElement | null)[] = cast.map(() => null);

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
        "middle", "saturation", "bands", "direction", "swirl", "shift", "variation", "contrast", "dim",
      ].map((n) => [n, gl!.getUniformLocation(program, n)]),
    );
    gl.uniform1f(uniforms.shine, shine);
    gl.uniform1f(uniforms.logoSize, logoSize);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(...hexToRgb(background), 1);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    [[4, 0], [4, 4], [3, 8], [3, 11], [3, 14]].forEach(([count, offset], i) => {
      gl!.enableVertexAttribArray(i);
      gl!.vertexAttribPointer(i, count, gl!.FLOAT, false, STRIDE * 4, offset * 4);
      gl!.vertexAttribDivisor(i, 1);
    });

    gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, LOGO_PX, LOGO_PX, Math.max(1, cast.length));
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
    for (const key of ["amount", "strength", "spread", "saturation", "bands", "swirl", "shift", "variation", "contrast", "dim"] as const) {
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
      const logo = `url("${cast[i].logo.replace(/"/g, "%22")}") center/${b === dot ? 65 : 42}% no-repeat`;
      const glass = `radial-gradient(circle at 32% 24%, #fff9 0 4%, #fff2 12%, transparent 32%), radial-gradient(circle, transparent 55%, ${cast[i].tint}66 100%)`;
      b.button.style.background = !on ? "none" : b === dot ? logo : `${logo}, ${glass}`;
    });
  }

  function draw() {
    // Without its bubble the mascot's logo is drawn larger, so it seems to slip inside as
    // the bubble forms.
    bodies.forEach((b, i) => {
      const light = color.glow === "off" ? 0 : color.glowAmount;
      const glow = (color.glow === "custom" ? glowing : b.tint).map((v) => v * light);
      const paint = color.mode === "logo" ? b.tint : single;
      data.set([b.x, b.y, b.r, i, b.qx, b.qy, b.hover, b.seed, ...glow, ...paint, b.pop + (b === dot ? (1 - skin) * 1.85 : 0), b.dim, b === dot ? skin : 1], i * STRIDE);
      b.button.style.width = b.button.style.height = `${b.r * 2}px`;
      b.button.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px)`;
    });
    info.place(ceiling);
    if (dot && header) {
      // The logo shrinks as the bubble forms around it, and the button keeps to its edge.
      const logo = (1 + 0.34 * 1.85 * (1 - skin)) / (1 + 0.34 * 1.85);
      header.shade(color.editShade);
      header.place(dot.x, dot.y, dot.r / HEADER.mascotRadius * logo, ride, perchRadius / HEADER.mascotRadius, !joined && skin < 0.4);
    }
    if (!gl) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
    gl.uniform2f(uniforms.view, width, height);
    gl.uniform1f(uniforms.flow, flow);
    gl.uniform2f(uniforms.light, light.x, light.y);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bodies.length);
  }

  /** Opens the drawer for the active bubble, and closes it shortly after there is none. */
  function runDrawer(dt: number) {
    // The short wait keeps it open while the mouse crosses a gap between two bubbles.
    linger = active ? 0.18 : Math.max(0, linger - dt);
    if (active) info.show(bodies.indexOf(active), ceiling > 4 && !still.matches);
    const goal = linger > 0 ? drawerHeight : 0;
    if (goal === ceilingGoal) return;
    ceilingGoal = goal;
    joined = goal ? 1e-6 : 0;
    diving = goal && !still.matches ? 0.5 / Math.min(1, color.mascotSpeed) : 0;
    if (dot && diving) {
      // Left or right of the middle, because the pull to the centre brings it in anyway.
      aim.x = width * (0.5 + (Math.random() < 0.5 ? -1 : 1) * (0.14 + Math.random() * 0.22));
      aim.y = goal + (height - goal) * (0.2 + Math.random() * 0.5);
      const far = Math.hypot(aim.x - dot.x, aim.y - dot.y) || 1;
      dot.vx = ((aim.x - dot.x) / far) * 700 * color.mascotSpeed;
      dot.vy = ((aim.y - dot.y) / far) * 700 * color.mascotSpeed; // starts fast, and stretches as it goes
      dot.wx -= 2;
    }
    size();
    if (still.matches) settle();
  }

  /**
   * Picks the bubble under the mouse. The drawer pushes bubbles out from under a resting
   * mouse, so the active one stays active until the mouse itself has really moved off it.
   */
  function hover() {
    if (held) return;
    const hit = pointer.y < ceiling ? null : bodies.find((b) => Math.hypot(pointer.x - b.x, pointer.y - b.y) < b.r) ?? null;
    onDot = hit === dot && !!dot;
    // Dot has no text of its own, so touching it changes nothing about the drawer.
    if (onDot) return;
    if (active && hit !== active && Math.hypot(pointer.x - anchor.x, pointer.y - anchor.y) < 28) return;
    // Resting on the open drawer keeps it open.
    if (active && !hit && pointer.y < ceiling) return;
    active = hit;
    if (hit) anchor = { x: pointer.x, y: pointer.y };
  }

  let owed = 0;
  function tick(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    runDrawer(dt);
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
      Math.abs((active === b || (b === dot && onDot) ? 1 : 0) - b.hover) > 0.01 || Math.abs(b.wp) > 0.01 ||
      (b !== dot && Math.abs((active && active !== b ? 1 : 0) - b.dim) > 0.01)) || (!active && linger > 0);
    if (busy && onScreen) raf = requestAnimationFrame(tick);
  }
  function wake() {
    if (raf || !onScreen || signal.aborted) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // ---- Wiring ------------------------------------------------------------

  root.addEventListener("pointermove", (event) => {
    if (!width || !height) return; // not laid out yet, and dividing by 0 would break the lights for good
    const box = root.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    if (held) held.moved += Math.hypot(x - pointer.x, y - pointer.y);
    Object.assign(pointer, { x, y, inside: true });
    light.tx = (x / width) * 2 - 1;
    light.ty = 1 - (y / height) * 2;
    if (event.pointerType !== "touch") hover();
    wake();
  }, { signal });
  // A finger has no hover, so a tapped bubble stays active until you tap the empty space.
  root.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch" && !(event.target as Element).closest("button")) active = null;
    wake();
  }, { signal });
  root.addEventListener("pointerleave", (event) => {
    light.tx = light.ty = 0;
    if (event.pointerType !== "touch" && !held) active = null;
    onDot = false;
    wake();
  }, { signal });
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
  cast.forEach((item, i) => {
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
    measure();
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
      const next = randomWeights(crowd.length);
      crowd.forEach((b, i) => (b.weight = next[i]));
      size();
      if (still.matches) settle();
      wake();
    },
    setColor(next) {
      const before = color.mascotSize;
      color = { ...defaultColor, ...next };
      applyColor();
      if (color.mascotSize !== before && placed) {
        measure();
        if (still.matches) settle();
      }
      wake();
    },
    dispose() {
      abort.abort();
      cancelAnimationFrame(raf);
      resize.disconnect();
      visible.disconnect();
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      info.remove();
      header?.remove();
      for (const b of bodies) b.button.remove();
    },
  };
}
