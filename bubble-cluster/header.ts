export type HeaderActions = {
  onClose?: () => void;
  onMenu?: () => void;
  onEdit?: () => void;
};

/** Sizes in css px, measured from the original screenshot. */
export const HEADER = {
  /** Middle of the mascot, from the top. */
  mascotY: 36,
  /** Bubble radius at which the bare mascot is 60px wide. */
  mascotRadius: 48,
  /** Everything above this belongs to the header. */
  height: 116,
};

const icon = (size: number, body: string) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="display:block">${body}</svg>`;

/** Close, menu, and the mascot's name and edit button, laid out like the original app. */
export function createHeader(root: HTMLElement, name: string, actions: HeaderActions) {
  const button = (label: string, css: string, art: string, run?: () => void) => {
    const node = document.createElement("button");
    node.type = "button";
    node.className = "bubble-header";
    node.setAttribute("aria-label", label);
    node.style.cssText =
      `position:absolute;display:grid;place-items:center;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;${css}`;
    node.innerHTML = art;
    node.addEventListener("click", () => run?.());
    root.append(node);
    return node;
  };

  // The targets are 44px, larger than the icons. They stay above the info drawer.
  const close = button(
    "Close",
    "z-index:2;left:10px;top:3px;width:44px;height:44px",
    icon(20, `<circle cx="10" cy="10" r="10" fill="#afafaf"/><path d="M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4" stroke="#0b0b0c" stroke-width="2" stroke-linecap="round"/>`),
    actions.onClose,
  );
  const menu = button(
    "More options",
    "z-index:2;right:20px;top:3px;width:44px;height:44px",
    icon(20, `<g fill="#fff"><circle cx="3" cy="10" r="2.15"/><circle cx="10" cy="10" r="2.15"/><circle cx="17" cy="10" r="2.15"/></g>`),
    actions.onMenu,
  );
  const edit = button(
    `Edit ${name}`,
    `left:0;top:0;width:28px;height:28px;border-radius:50%`,
    icon(28, `<g transform="rotate(45 14 14)" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M10.9 8.1a3.1 3.1 0 0 1 6.2 0v9.7c0 1.6-1.5 3.4-3.1 5.6-1.6-2.2-3.1-4-3.1-5.6zM10.9 9.6h6.2"/></g>`),
    actions.onEdit,
  );
  const title = document.createElement("div");
  title.textContent = name;
  title.setAttribute("aria-hidden", "true"); // the mascot's own button already says it
  title.style.cssText = `transition:opacity .16s,scale .16s;position:absolute;left:0;right:0;text-align:center;font-size:20px;font-weight:600;line-height:24px;color:#fff;pointer-events:none`;
  root.append(title);

  let visible = true;
  let grey = -1;
  return {
    /** The edit button's circle, 0 black to 1 white. */
    shade(value: number) {
      if (value === grey) return;
      grey = value;
      const level = Math.round(value * 255);
      edit.style.background = `rgb(${level},${level},${level})`;
      edit.style.color = value < 0.46 ? "#fff" : "#0b0b0c";
    },
    /**
     * The edit button stays on the mascot wherever it goes; `scale` is the logo's current size
     * and `ride` the button's opacity. The name belongs to the perch, sized by `perch`.
     */
    place(x: number, y: number, scale: number, ride: number, perch: number, show: boolean) {
      edit.style.transform = `translate(${x + 28 * scale - 14}px, ${y + 26 * scale - 14}px)`;
      title.style.top = `${(HEADER.mascotY + 30) * perch + 15.5}px`;
      edit.style.opacity = String(ride);
      if (show === visible) return;
      visible = show;
      title.style.opacity = show ? "1" : "0";
      title.style.scale = show ? "1" : ".7";
      edit.disabled = !show;
      edit.style.pointerEvents = show ? "auto" : "none";
    },
    remove() {
      for (const node of [close, menu, edit, title]) node.remove();
    },
  };
}
