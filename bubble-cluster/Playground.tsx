"use client";

import { useEffect, useRef, useState } from "react";
import { BubbleCluster } from "./BubbleCluster";
import type { Bubbles } from "./bubbles";
import { defaultColor, type BubbleColor } from "./color";
import { createColorPanel } from "./color-panel";
import { createDrawer } from "./drawer";
import { items, mascot } from "./items";
import "./playground.css";

const MEASURES = ["Time", "Token"] as const;

/** The bubbles next to a form for every colour setting. "Copy settings" gives you the `color` prop. */
export function Playground({ initial = defaultColor }: { initial?: Partial<BubbleColor> }) {
  const [color, setColor] = useState<Partial<BubbleColor>>(initial);
  const [measure, setMeasure] = useState<(typeof MEASURES)[number]>("Time");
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
        <BubbleCluster ref={bubbles} className="bubbles" style={{ position: "absolute", height: "100%" }} items={items} mascot={mascot} color={color} />
      </div>
      <aside ref={drawer} className="drawer" aria-label="Color controls">
        <button ref={handle} className="handle" type="button">Bubble color</button>
        {/* Placeholder: both roll random sizes until there is real time and token data. */}
        <div className="measure" role="group" aria-label="Size bubbles by">
          {MEASURES.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === measure}
              onClick={() => {
                setMeasure(name);
                bubbles.current?.shuffle();
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div ref={panel} className="panel" />
      </aside>
    </main>
  );
}
