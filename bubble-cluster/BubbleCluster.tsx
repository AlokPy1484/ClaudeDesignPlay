"use client"; // needed in Next.js, harmless elsewhere

import { useEffect, useRef, type CSSProperties, type Ref, useImperativeHandle } from "react";
import { createBubbles, type BubbleItem, type BubbleOptions, type Bubbles } from "./bubbles";

type Props = BubbleOptions & {
  /** Keep this and `mascot` stable (constants or useMemo): new ones restart the scene. */
  items: BubbleItem[];
  /** Gives you shuffle(), to roll new random sizes. */
  ref?: Ref<Pick<Bubbles, "shuffle">>;
  className?: string;
  style?: CSSProperties;
};

export function BubbleCluster({
  items, mascot, ref, className, style, onSelect,
  color, background, textColor, fill, logoSize, shine,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const bubbles = useRef<Bubbles | null>(null);
  const select = useRef(onSelect);
  const latestColor = useRef(color);
  useEffect(() => {
    select.current = onSelect;
  });

  useEffect(() => {
    const scene = createBubbles(root.current!, items, {
      mascot, background, textColor, fill, logoSize, shine,
      color: latestColor.current,
      onSelect: (id) => select.current?.(id),
    });
    bubbles.current = scene;
    return () => {
      bubbles.current = null;
      scene.dispose();
    };
  }, [items, mascot, background, textColor, fill, logoSize, shine]);

  // Colour changes apply live, so the bubbles keep their sizes and places.
  useEffect(() => {
    latestColor.current = color;
    bubbles.current?.setColor(color ?? {});
  }, [color]);

  useImperativeHandle(ref, () => ({ shuffle: () => bubbles.current?.shuffle() }), []);

  return (
    <div
      ref={root}
      className={className}
      style={{ position: "relative", overflow: "hidden", width: "100%", height: "100vh", ...style }}
    />
  );
}
