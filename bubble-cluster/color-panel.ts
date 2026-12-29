import { bakeGradient, defaultColor, presets, type BubbleColor } from "./color";

type SliderKey = { [K in keyof BubbleColor]: BubbleColor[K] extends number ? K : never }[keyof BubbleColor];
type Slider = { key: SliderKey; label: string; hint: string; min?: number; max: number; step?: number; unit?: string; modes?: BubbleColor["mode"][] };

const MODES: [BubbleColor["mode"], string][] = [
  ["rainbow", "Rainbow"], ["gradient", "Gradient"], ["single", "One color"], ["logo", "Logo color"],
];
const GLOWS: [BubbleColor["glow"], string][] = [["logo", "Logo color"], ["custom", "Custom"], ["off", "Off"]];

const AMOUNT: Slider[] = [
  { key: "amount", label: "Color amount", hint: "0 is clear glass.", max: 1 },
  { key: "strength", label: "Rim brightness", hint: "How bright the colored edge is.", max: 3 },
  { key: "spread", label: "Rim width", hint: "How far the color reaches towards the middle.", max: 1 },
  { key: "center", label: "Center color", hint: "Color behind the logo.", max: 2 },
  { key: "saturation", label: "Saturation", hint: "0 is black and white, above 1 is vivid.", max: 2 },
];
const PATTERN: Slider[] = [
  { key: "shift", label: "Shift colors", hint: "Slides the colors around the bubble.", max: 1, modes: ["rainbow", "gradient"] },
  { key: "variation", label: "Difference between bubbles", hint: "0 colors them all alike.", max: 1, modes: ["rainbow", "gradient"] },
  { key: "bands", label: "Color bands", hint: "How often the colors repeat.", max: 5, step: 0.05 },
  { key: "contrast", label: "Dark gaps", hint: "0 is even color, 1 fades to dark between bands.", max: 1, modes: ["gradient", "single", "logo"] },
  { key: "angle", label: "Direction", hint: "0 runs top to bottom, 90 runs right to left.", max: 360, step: 1, unit: "°" },
  { key: "swirl", label: "Swirl", hint: "How wavy the bands are.", max: 1.5 },
  { key: "speed", label: "Flow speed", hint: "0 freezes the colors.", max: 1.5 },
];

const DOT: Slider[] = [
  { key: "mascotSize", label: "Size", hint: "1 is the normal size.", min: 0.5, max: 2, step: 0.05, unit: "×" },
  { key: "mascotSpeed", label: "Dive speed", hint: "How fast Dot shoots down when you hover a bubble.", min: 0.2, max: 3, step: 0.05, unit: "×" },
  { key: "editShade", label: "Pencil shade", hint: "The pencil button's circle. 0 is black, 1 is white.", max: 1 },
  { key: "editStay", label: "Pencil stays for", hint: "How long it rides down with Dot before it fades.", max: 2, unit: " s" },
];
const HOVER: Slider = {
  key: "dim", label: "Fade other bubbles", hint: "While you hover one. 0 leaves them as they are, 1 hides them.", max: 1,
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...kids);
  return node;
}

/** Builds the colour form inside `root` and calls `onChange` with every edit. */
export function createColorPanel(root: HTMLElement, start: Partial<BubbleColor>, onChange: (color: BubbleColor) => void) {
  let color: BubbleColor = structuredClone({ ...defaultColor, ...start });
  const syncs: (() => void)[] = [];
  // Presets are palettes, so they leave these alone.
  const kept = () => ({ dim: color.dim, mascotSize: color.mascotSize, mascotSpeed: color.mascotSpeed, editShade: color.editShade, editStay: color.editStay });
  const sync = () => syncs.forEach((run) => run());
  const set = (patch: Partial<BubbleColor>) => {
    color = { ...color, ...patch };
    sync();
    onChange(color);
  };

  function slider({ key, label, hint, min = 0, max, step = 0.01, unit = "", modes }: Slider) {
    const id = `bubble-${key}`;
    const range = el("input", { type: "range", id, min: String(min), max: String(max), step: String(step) });
    const value = el("output", { htmlFor: id });
    range.setAttribute("aria-describedby", `${id}-hint`);
    range.addEventListener("input", () => set({ [key]: Number(range.value) }));
    const row = el("div", { className: "row" }, el("label", { htmlFor: id }, label), value, range, el("p", { id: `${id}-hint` }, hint));
    syncs.push(() => {
      range.value = String(color[key]);
      value.textContent = `${+color[key].toFixed(2)}${unit}`;
      row.hidden = !!modes && !modes.includes(color.mode);
    });
    return row;
  }

  /** A swatch and a hex field that stay in step. */
  function picker(name: string, get: () => string, put: (hex: string) => void) {
    const swatch = el("input", { type: "color", ariaLabel: name });
    const hex = el("input", { type: "text", ariaLabel: `${name}, hex code`, maxLength: 7, spellcheck: false, autocomplete: "off" });
    swatch.addEventListener("input", () => put(swatch.value));
    hex.addEventListener("input", () => {
      const match = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex.value.trim());
      hex.setAttribute("aria-invalid", String(!match));
      // Three digits may be the start of six, so those wait until the field is left.
      if (match?.[1].length === 6) put(`#${match[1].toLowerCase()}`);
    });
    hex.addEventListener("change", () => {
      const short = /^#?([0-9a-f]{3})$/i.exec(hex.value.trim());
      if (short) put(`#${[...short[1].toLowerCase()].map((c) => c + c).join("")}`);
      hex.value = get();
      hex.removeAttribute("aria-invalid");
    });
    const show = () => {
      swatch.value = get();
      if (document.activeElement !== hex) {
        hex.value = get();
        hex.removeAttribute("aria-invalid");
      }
    };
    return { nodes: [swatch, hex], show };
  }

  function choice<T extends string>(name: string, options: [T, string][], get: () => T, put: (value: T) => void) {
    const group = el("div", { className: "choice", role: "radiogroup", ariaLabel: name });
    for (const [value, label] of options) {
      const input = el("input", { type: "radio", name: `bubble-${name}`, value });
      input.addEventListener("change", () => put(value));
      syncs.push(() => (input.checked = get() === value));
      group.append(el("label", {}, input, el("span", {}, label)));
    }
    return group;
  }

  // Presets
  const presetRow = el("div", { className: "presets" });
  for (const [name, preset] of Object.entries(presets)) {
    const button = el("button", { type: "button" }, name);
    button.addEventListener("click", () => set(structuredClone({ ...defaultColor, ...preset, ...kept() })));
    syncs.push(() => {
      const target = { ...defaultColor, ...preset, ...kept() };
      const same = (Object.keys(target) as (keyof BubbleColor)[]).every((k) => JSON.stringify(target[k]) === JSON.stringify(color[k]));
      button.setAttribute("aria-pressed", String(same));
    });
    presetRow.append(button);
  }

  // One colour
  const one = picker("Bubble color", () => color.color, (hex) => set({ color: hex }));
  const oneRow = el("div", { className: "color" }, ...one.nodes);
  syncs.push(() => {
    one.show();
    oneRow.hidden = color.mode !== "single";
  });

  // Gradient
  const bar = el("div", { className: "bar", role: "img", ariaLabel: "Preview of the gradient" });
  const list = el("div");
  const add = el("button", { type: "button" }, "Add color");
  const reverse = el("button", { type: "button" }, "Reverse");
  const spread = el("button", { type: "button" }, "Space evenly");
  const gradient = el("div", { className: "gradient" }, bar, list, el("div", { className: "actions" }, add, reverse, spread));
  const setStop = (i: number, patch: Partial<BubbleColor["stops"][number]>) =>
    set({ stops: color.stops.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  let rows: { node: HTMLElement; show(): void }[] = [];

  function stopRow(i: number) {
    const name = `Color ${i + 1}`;
    const pick = picker(name, () => color.stops[i].color, (hex) => setStop(i, { color: hex }));
    const at = el("input", { type: "range", min: "0", max: "1", step: "0.01", ariaLabel: `${name}, position` });
    at.addEventListener("input", () => setStop(i, { at: Number(at.value) }));
    const remove = el("button", { type: "button", className: "remove", ariaLabel: `Remove ${name.toLowerCase()}` }, "×");
    remove.addEventListener("click", () => {
      set({ stops: color.stops.filter((_, j) => j !== i) });
      add.focus();
    });
    return {
      node: el("div", { className: "color" }, ...pick.nodes, at, remove),
      show() {
        pick.show();
        at.value = String(color.stops[i].at);
        remove.disabled = color.stops.length < 2;
      },
    };
  }

  add.addEventListener("click", () => {
    // Goes into the widest gap, starting from the colour that is already there.
    const sorted = [...color.stops].sort((a, b) => a.at - b.at);
    let best = { size: -1, at: 0 };
    sorted.forEach((s, i) => {
      const next = i + 1 < sorted.length ? sorted[i + 1].at : sorted[0].at + 1;
      if (next - s.at > best.size) best = { size: next - s.at, at: (s.at + (next - s.at) / 2) % 1 };
    });
    const row = bakeGradient(color.stops);
    const px = Math.floor(best.at * 256) * 4;
    const hex = "#" + [0, 1, 2].map((c) => row[px + c].toString(16).padStart(2, "0")).join("");
    set({ stops: [...color.stops, { color: hex, at: +best.at.toFixed(2) }] });
  });
  reverse.addEventListener("click", () =>
    set({ stops: color.stops.map((s) => ({ ...s, at: +((1 - s.at) % 1).toFixed(2) })) }));
  spread.addEventListener("click", () => {
    const order = color.stops.map((_, i) => i).sort((a, b) => color.stops[a].at - color.stops[b].at);
    set({ stops: color.stops.map((s, i) => ({ ...s, at: +(order.indexOf(i) / order.length).toFixed(2) })) });
  });
  syncs.push(() => {
    gradient.hidden = color.mode !== "gradient";
    if (rows.length !== color.stops.length) {
      rows = color.stops.map((_, i) => stopRow(i));
      list.replaceChildren(...rows.map((r) => r.node));
    }
    rows.forEach((r) => r.show());
    add.disabled = color.stops.length >= 8;
    const row = bakeGradient(color.stops, 48);
    const css = Array.from({ length: 48 }, (_, i) => `rgb(${row[i * 4]} ${row[i * 4 + 1]} ${row[i * 4 + 2]})`);
    bar.style.background = `linear-gradient(90deg, ${css.join()})`;
  });

  // Glow
  const glow = picker("Inner glow color", () => color.glowColor, (hex) => set({ glowColor: hex }));
  const glowRow = el("div", { className: "color" }, ...glow.nodes);
  const glowAmount = slider({ key: "glowAmount", label: "Glow brightness", hint: "Strength of the light at the bottom of the bubble.", max: 3 });
  syncs.push(() => {
    glow.show();
    glowRow.hidden = color.glow !== "custom";
    glowAmount.hidden = color.glow === "off";
  });

  // Copy and reset
  const copy = el("button", { type: "button" }, "Copy settings");
  const code = el("textarea", { readOnly: true, rows: 5, ariaLabel: "Color settings", hidden: true });
  copy.addEventListener("click", async () => {
    const text = JSON.stringify(color, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = "Copied";
    } catch {
      code.hidden = false;
      code.value = text;
      code.select();
      copy.textContent = "Select and copy below";
    }
    setTimeout(() => (copy.textContent = "Copy settings"), 2000);
  });
  const reset = el("button", { type: "button" }, "Reset");
  reset.addEventListener("click", () => set(structuredClone(defaultColor)));

  root.replaceChildren(
    el("h1", {}, "Bubble color"),
    presetRow,
    el("h2", {}, "Color source"),
    choice("Color source", MODES, () => color.mode, (mode) => set({ mode })),
    oneRow,
    gradient,
    el("h2", {}, "Amount"),
    ...AMOUNT.map(slider),
    el("h2", {}, "Pattern"),
    ...PATTERN.map(slider),
    el("h2", {}, "Inner glow"),
    choice("Inner glow", GLOWS, () => color.glow, (value) => set({ glow: value })),
    glowRow,
    glowAmount,
    el("h2", {}, "Hover"),
    slider(HOVER),
    el("h2", {}, "Dot bubble"),
    ...DOT.map(slider),
    el("div", { className: "actions" }, copy, reset),
    code,
  );
  sync();
}
