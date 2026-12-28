type Words = { title: string; subtitle?: string };
type Place = {
  width: number;
  height: number;
  /** Device px per css px. */
  density: number;
  color: string;
  font: string;
  /** The active bubble. The words go where it covers them least. */
  avoid: { x: number; y: number; r: number };
};
type Block = { lines: { text: string; font: string; top: number; faint: boolean }[]; width: number; height: number };

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(longer).width > max) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  return line ? [...lines, line] : lines;
}

function layout(ctx: CanvasRenderingContext2D, words: Words, font: string, size: number, max: number): Block {
  const small = Math.max(15, size * 0.42);
  const block: Block = { lines: [], width: 0, height: 0 };
  const add = (text: string, face: string, height: number, faint: boolean) => {
    ctx.font = face;
    for (const line of wrap(ctx, text, max)) {
      block.lines.push({ text: line, font: face, top: block.height, faint });
      block.width = Math.max(block.width, ctx.measureText(line).width);
      block.height += height;
    }
  };
  add(words.title, `600 ${size}px ${font}`, size * 1.1, false);
  if (words.subtitle) {
    block.height += size * 0.3;
    add(words.subtitle, `400 ${small}px ${font}`, small * 1.4, true);
  }
  return block;
}

/** Writes the title and subtitle on a canvas the size of the scene, as large as fits beside the bubble. */
export function drawWords(canvas: HTMLCanvasElement, words: Words, place: Place) {
  const { width, height, density, color, font, avoid } = place;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(density, density);
  ctx.textBaseline = "top";

  const edge = Math.max(16, Math.min(width, height) * 0.05);
  const roomX = width - edge * 2;
  const roomY = height - edge * 2;
  const big = Math.min(68, Math.max(28, width * 0.062));

  let best = { score: Infinity, x: 0, y: 0, block: null as Block | null };
  for (const scale of [1, 0.8, 0.64, 0.5]) {
    const size = Math.max(20, big * scale);
    for (const share of [1, 0.7, 0.5, 0.36]) {
      const block = layout(ctx, words, font, size, roomX * share);
      const spill = Math.max(0, block.width - roomX) + Math.max(0, block.height - roomY);
      for (const across of [0, 0.5, 1]) {
        for (let down = 0; down <= 8; down++) {
          const x = edge + (roomX - block.width) * across;
          const y = edge + (roomY - block.height) * (down / 8);
          // How deep the bubble reaches into the block.
          const dx = avoid.x - Math.max(x, Math.min(avoid.x, x + block.width));
          const dy = avoid.y - Math.max(y, Math.min(avoid.y, y + block.height));
          const covered = Math.max(0, avoid.r + 14 - Math.hypot(dx, dy));
          const offCentre = Math.hypot(x + block.width / 2 - width / 2, y + block.height / 2 - height / 2);
          const score = spill * 20 + covered * 4 + (1 - scale) * 260 + offCentre * 0.12;
          if (score < best.score) best = { score, x, y, block };
        }
      }
    }
  }

  ctx.fillStyle = color;
  for (const line of best.block!.lines) {
    ctx.font = line.font;
    ctx.globalAlpha = line.faint ? 0.68 : 1;
    ctx.fillText(line.text, best.x, best.y + line.top);
  }
  ctx.globalAlpha = 1;
}
