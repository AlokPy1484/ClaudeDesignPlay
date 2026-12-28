"use client";

import { useEffect, useRef, useState } from "react";
import { BubbleCluster } from "./BubbleCluster";
import type { Bubbles } from "./bubbles";
import { defaultColor, type BubbleColor } from "./color";
import { createColorPanel } from "./color-panel";
import { createDrawer } from "./drawer";
import { items } from "./items";
import "./playground.css";

/** The bubbles next to a form for every colour setting. "Copy settings" gives you the `color` prop. */
export function Playground({ initial = defaultColor }: { initial?: Partial<BubbleColor> }) {
  const [color, setColor] = useState<Partial<BubbleColor>>(initial);
  const root = useRef<HTMLElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const bubbles = useRef<Pick<Bubbles, "shuffle">>(null);
  const start = useRef(initial);

  useEffect(() => createColorPanel(panel.current!, start.current, setColor), []);
  useEffect(() => createDrawer(root.current!, drawer.current!, handle.current!, panel.current!), []);

  return (
    <main ref={root} className="playground">
      <div className="stage">
        <BubbleCluster ref={bubbles} className="bubbles" style={{ position: "absolute", height: "100%" }} items={items} color={color} />
        <button className="shuffle" type="button" onClick={() => bubbles.current?.shuffle()}>Shuffle sizes</button>
      </div>
      <aside ref={drawer} className="drawer" aria-label="Color controls">
        <button ref={handle} className="handle" type="button">Bubble color</button>
        <div ref={panel} className="panel" />
      </aside>
    </main>
  );
}
