"use client";

import { useEffect, useRef } from "react";

/** Horizontal scroller for the graph on narrow screens; starts centred on the input node. */
export function GraphScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);
  return (
    <div className="graph-scroll" ref={ref}>
      {children}
    </div>
  );
}
