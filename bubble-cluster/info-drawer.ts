export type Info = {
  title: string;
  subtitle?: string;
  /** Minutes spent on it. */
  minutes?: number;
  /** Tokens spent on it. */
  tokens?: number;
  tint: string;
};

/** The figures of one item, ready to show: "3h 25m" and "412K". */
export function spent({ minutes, tokens }: Pick<Info, "minutes" | "tokens">) {
  const out: { label: string; value: string }[] = [];
  if (minutes !== undefined) {
    const hours = Math.floor(minutes / 60);
    const rest = Math.round(minutes % 60);
    out.push({ label: "Time spent", value: [hours && `${hours}h`, (rest || !hours) && `${rest}m`].filter(Boolean).join(" ") });
  }
  if (tokens !== undefined) {
    out.push({ label: "Tokens spent", value: new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(tokens) });
  }
  return out;
}

/**
 * The drawer that drops from the top of the scene. It has one height, tall enough for the
 * longest entry, so it never jumps while you move between bubbles.
 */
export function createInfoDrawer(root: HTMLElement, items: Info[], textColor: string) {
  const make = (css: string, parent: HTMLElement) => {
    const node = document.createElement("div");
    node.style.cssText = css;
    parent.append(node);
    return node;
  };
  const drawer = make(
    "position:absolute;z-index:1;inset:0 0 auto;box-sizing:border-box;display:flex;align-items:center;overflow:hidden;" +
      "border-radius:0 0 24px 24px;box-shadow:0 12px 32px #0008;pointer-events:none;visibility:hidden;transition:background-color .25s",
    root,
  );
  drawer.className = "bubble-info";
  // The title keeps clear of the close and menu buttons, which stay on top of the drawer.
  // Screen readers get the same words from the bubble's own button.
  drawer.setAttribute("aria-hidden", "true");
  drawer.style.color = textColor;
  const text = make("width:100%;box-sizing:border-box;text-align:center", drawer);
  const title = make("font-weight:650;line-height:1.2;letter-spacing:-.01em;text-wrap:balance;padding:0 38px", text);
  const subtitle = make("max-width:68ch;margin-inline:auto;text-wrap:pretty;line-height:1.45;opacity:.78", text);
  const figures = make("display:flex;flex-wrap:wrap;justify-content:center;gap:2px 24px;line-height:1.4;font-variant-numeric:tabular-nums", text);

  function fill(item: Info) {
    title.textContent = item.title;
    subtitle.textContent = item.subtitle ?? "";
    subtitle.style.display = item.subtitle ? "-webkit-box" : "none";
    figures.replaceChildren(...spent(item).map(({ label, value }) => {
      const figure = document.createElement("div");
      const name = document.createElement("span");
      const amount = document.createElement("span");
      name.textContent = `${label} `;
      name.style.opacity = ".78";
      amount.textContent = value;
      amount.style.fontWeight = "650";
      figure.append(name, amount);
      return figure;
    }));
  }

  let shown = -1;
  let height = 0;
  return {
    /** Sizes the type for this width and returns the drawer's height, between `least` and `limit`. */
    measure(width: number, least: number, limit: number) {
      const size = Math.min(34, Math.max(19, width * 0.036));
      title.style.fontSize = `${size}px`;
      subtitle.style.cssText += `;font-size:${Math.max(14, size * 0.52)}px;margin-top:${size * 0.3}px`;
      figures.style.cssText += `;font-size:${Math.max(14, size * 0.52)}px;margin-top:${size * 0.4}px`;
      text.style.padding = `${Math.max(14, size * 0.8)}px ${Math.max(20, size)}px`;
      // Where there's no room for the whole subtitle it is cut short, so the figures always fit.
      for (const lines of ["none", "2", "1"]) {
        subtitle.style.cssText += `;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;-webkit-line-clamp:${lines}`;
        height = 0;
        for (const item of items) {
          fill(item);
          height = Math.max(height, text.offsetHeight);
        }
        if (height <= limit) break;
      }
      height = Math.min(Math.ceil(Math.max(height, least)), limit);
      drawer.style.height = `${height}px`;
      if (shown >= 0) fill(items[shown]);
      return height;
    },
    show(index: number, animate: boolean) {
      if (index === shown) return;
      shown = index;
      fill(items[index]);
      // Lit in the bubble's own colour, which ties the words to it.
      drawer.style.backgroundColor = `color-mix(in oklab, ${items[index].tint} 26%, #1a1a1e)`;
      if (animate) {
        text.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "ease-out" });
      }
    },
    /** `edge` is how far down the drawer's lower edge is, 0 to its height. */
    place(edge: number) {
      drawer.style.visibility = edge > 0.5 ? "visible" : "hidden";
      drawer.style.transform = `translateY(${edge - height}px)`;
    },
    remove: () => drawer.remove(),
  };
}
