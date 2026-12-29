/** Everything the panel can change: mostly colour, then the hover and the mascot. The reflections' shape and brightness live elsewhere. */
export type BubbleColor = {
  /**
   * rainbow: real soap film colours, worked out from the wall's thickness.
   * gradient: the same swirling bands, painted with your own colours.
   * single: one colour for every bubble.
   * logo: each bubble takes its item's `tint`.
   */
  mode: "rainbow" | "gradient" | "single" | "logo";
  /** For "single". 6-digit hex. */
  color: string;
  /** For "gradient". `at` runs 0 to 1, and the last colour blends back into the first. */
  stops: { color: string; at: number }[];

  /** 0 = clear glass, 1 = fully coloured. */
  amount: number;
  /** Brightness of the coloured rim. */
  strength: number;
  /** How far the rim colour reaches inwards, 0 to 1. */
  spread: number;
  /** Colour in the middle, behind the logo. */
  center: number;
  /** 0 = black and white, 1 = as picked, 2 = vivid. Applies to the whole bubble, not the logo. */
  saturation: number;

  /** How many times the colours repeat across a bubble. */
  bands: number;
  /** Direction the colours run in, in degrees. 0 is top to bottom. */
  angle: number;
  /** How wavy the bands are. */
  swirl: number;
  /** How fast they flow. 0 freezes them. */
  speed: number;
  /** Slides the colours along, 0 to 1. One full turn comes back to the start. */
  shift: number;
  /** How differently each bubble is coloured, 0 to 1. */
  variation: number;
  /** Dark gaps between bands. The rainbow always has its own. */
  contrast: number;

  /** The second colour source: a soft light at the bottom of each bubble. */
  glow: "logo" | "custom" | "off";
  glowColor: string;
  glowAmount: number;

  /** How far the other bubbles fade while one is hovered. 0 = not at all, 1 = gone. */
  dim: number;
  /** Size of the mascot's bubble. 1 is its normal size. */
  mascotSize: number;
  /** How fast the mascot shoots down. 1 is its normal speed, 2 is twice as fast. */
  mascotSpeed: number;
  /** Grey of the edit button's circle, 0 black to 1 white. The icon flips to stay readable. */
  editShade: number;
  /** Seconds the edit button rides on the diving mascot before it fades. */
  editStay: number;
};

export const defaultColor: BubbleColor = {
  mode: "rainbow",
  color: "#4d8dff",
  stops: [
    { color: "#ff4d8d", at: 0 },
    { color: "#ffb03a", at: 0.33 },
    { color: "#7a5cff", at: 0.67 },
  ],
  amount: 0.85, strength: 1, spread: 0.38, center: 0.15, saturation: 1,
  bands: 1, angle: 0, swirl: 0.4, speed: 0.22, shift: 0, variation: 0, contrast: 0.5,
  glow: "logo", glowColor: "#4d8dff", glowAmount: 1,
  dim: 0.5, mascotSize: 1, mascotSpeed: 1, editShade: 0.13, editStay: 0.14,
};

const evenly = (...colors: string[]) => colors.map((color, i) => ({ color, at: +(i / colors.length).toFixed(2) }));

/** Each one is only what differs from the defaults. */
export const presets: Record<string, Partial<BubbleColor>> = {
  "Soap rainbow": {},
  "Pastel": { mode: "gradient", stops: evenly("#ffb3d1", "#ffe0a8", "#b0f0d0", "#a9ccff", "#d3b8ff"), amount: 1, strength: 1.5, contrast: 0.15, glow: "off" },
  "Silver": { mode: "single", color: "#ffffff", saturation: 0, amount: 1, glow: "off" },
  "Blue": { mode: "single", color: "#2f7bff", amount: 1, strength: 1.5, glow: "custom", glowColor: "#2f7bff" },
  "Sunset": { mode: "gradient", stops: evenly("#ff3d77", "#ff9a3d", "#ffd84d", "#a03dff"), amount: 1, strength: 1.4, contrast: 0.3, glow: "custom", glowColor: "#ff4d6d" },
  "Ocean": { mode: "gradient", stops: evenly("#00e0c6", "#1f8bff", "#2a3dff"), amount: 1, strength: 1.4, contrast: 0.35, glow: "custom", glowColor: "#0a7cff" },
  "Logo colors": { mode: "logo", amount: 1, strength: 1.5, saturation: 1.3 },
};

export const hexToRgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

// OKLab, so that blends between distant colours stay clean instead of going grey.
function toLab(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromLab([L, a, b]: number[]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => {
    const c = Math.min(1, Math.max(0, v));
    return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
  });
}

/** The gradient as one row of RGBA pixels that wraps around. */
export function bakeGradient(stops: BubbleColor["stops"], size = 256) {
  const row = new Uint8Array(size * 4);
  const list = stops
    .map((s) => ({ at: Math.min(1, Math.max(0, s.at)), lab: toLab(s.color) }))
    .sort((a, b) => a.at - b.at);
  if (!list.length) return row.fill(255);
  for (let i = 0; i < size; i++) {
    const t = i / size;
    const after = list.findIndex((s) => s.at > t);
    const b = list[after === -1 ? 0 : after];
    const a = list[(after === -1 ? list.length : after || list.length) - 1];
    const span = (b.at - a.at + 1) % 1 || 1;
    const k = ((t - a.at + 1) % 1) / span;
    row.set([...fromLab(a.lab.map((v, c) => v + (b.lab[c] - v) * k)), 255], i * 4);
  }
  return row;
}
