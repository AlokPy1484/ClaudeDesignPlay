/**
 * Lets a panel at the bottom of the screen slide away and back. The layout itself is in
 * playground.css, which only turns it into a drawer on narrow screens.
 *
 * `root` gets data-drawer="open" or "closed". `sheet` is what moves, `handle` is the button
 * that stays in view, and `content` is the scrolling part.
 */
export function createDrawer(root: HTMLElement, sheet: HTMLElement, handle: HTMLButtonElement, content: HTMLElement) {
  const narrow = matchMedia("(max-width: 760px)");
  const abort = new AbortController();
  const { signal } = abort;
  let open = true;
  let drag: { from: number; start: number; y: number; time: number; speed: number; moved: boolean } | null = null;
  let justDragged = false;

  const travel = () => sheet.offsetHeight - handle.offsetHeight;

  function set(next: boolean) {
    open = next;
    root.dataset.drawer = open ? "open" : "closed";
    handle.setAttribute("aria-expanded", String(open));
    // Keeps the hidden controls out of reach of the Tab key and screen readers.
    content.inert = narrow.matches && !open;
    sheet.style.transform = "";
    sheet.style.transition = "";
  }

  // Times come from the events themselves, so a busy page can't distort the speed.
  function begin(y: number, time: number) {
    drag = { from: open ? 0 : travel(), start: y, y, time, speed: 0, moved: false };
  }
  function move(y: number, now: number) {
    if (!drag) return;
    // px per ms, smoothed so that one jittery event doesn't decide the outcome.
    drag.speed = drag.speed * 0.6 + ((y - drag.y) / Math.max(1, now - drag.time)) * 0.4;
    drag.y = y;
    drag.time = now;
    if (Math.abs(y - drag.start) > 5) drag.moved = true;
    if (!drag.moved) return;
    const offset = Math.min(travel(), Math.max(0, drag.from + y - drag.start));
    sheet.style.transition = "none";
    sheet.style.transform = `translateY(${offset}px)`;
  }
  function end(now: number) {
    if (!drag) return;
    const { from, start, y, speed, time, moved } = drag;
    drag = null;
    if (!moved) return;
    justDragged = true;
    setTimeout(() => (justDragged = false)); // the click that follows a drag isn't a tap
    // A flick wins. Otherwise it goes to whichever end is nearer.
    const flick = now - time < 80 && Math.abs(speed) > 0.35;
    const next = flick ? speed < 0 : from + y - start < travel() / 2;
    sheet.style.transition = "";
    sheet.getBoundingClientRect(); // so that the slide starts from where the finger let go
    set(next);
  }

  handle.addEventListener("pointerdown", (event) => {
    if (!narrow.matches || event.button !== 0) return;
    handle.setPointerCapture(event.pointerId);
    begin(event.clientY, event.timeStamp);
  }, { signal });
  handle.addEventListener("pointermove", (event) => move(event.clientY, event.timeStamp), { signal });
  handle.addEventListener("pointerup", (event) => end(event.timeStamp), { signal });
  handle.addEventListener("pointercancel", (event) => end(event.timeStamp), { signal });
  handle.addEventListener("click", () => {
    if (!justDragged) set(!open);
  }, { signal });

  // Pulling down on the controls closes it too, but only from the top of the list, so that
  // scrolling still works, and never from a slider.
  let touch: { x: number; y: number } | null = null;
  content.addEventListener("touchstart", (event) => {
    const slider = (event.target as Element).closest("input[type=range]");
    const ready = narrow.matches && event.touches.length === 1 && content.scrollTop <= 0 && !slider;
    touch = ready ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  }, { signal, passive: true });
  content.addEventListener("touchmove", (event) => {
    if (!touch) return;
    const { clientX: x, clientY: y } = event.touches[0];
    if (!drag) {
      if (y - touch.y <= Math.abs(x - touch.x)) {
        touch = null; // scrolling the list, or moving sideways
        return;
      }
      begin(touch.y, event.timeStamp);
    }
    event.preventDefault();
    move(y, event.timeStamp);
  }, { signal, passive: false });
  const lift = (event: TouchEvent) => {
    if (touch) end(event.timeStamp);
    touch = null;
  };
  content.addEventListener("touchend", lift, { signal });
  content.addEventListener("touchcancel", lift, { signal });

  narrow.addEventListener("change", () => set(open), { signal });
  set(open);
  return () => abort.abort();
}
