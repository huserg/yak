"use client";

import { useEffect, useState } from "react";

function columnCount(max: number): number {
  if (typeof window === "undefined") return 1;
  if (max >= 3 && window.matchMedia("(min-width: 1280px)").matches) return 3;
  if (window.matchMedia("(min-width: 768px)").matches) return Math.min(2, max);
  return 1;
}

// Card layout for the boards. Each card goes to the column that is shortest so
// far, using a weight derived from the card's own content (its row count), so:
// no pixel measuring and no reflow pass; columns stay balanced even when one
// card is far taller than the others; and a card's column depends only on the
// cards before it, so adding one never moves those already placed — which is
// exactly what the CSS multi-column flow used to do.
export function CardColumns<T>({
  items,
  maxColumns = 2,
  weight = () => 1,
  children,
}: {
  items: T[];
  maxColumns?: number;
  weight?: (item: T) => number;
  children: (item: T) => React.ReactNode;
}) {
  const [count, setCount] = useState(() => columnCount(maxColumns));

  useEffect(() => {
    const queries = [
      window.matchMedia("(min-width: 768px)"),
      window.matchMedia("(min-width: 1280px)"),
    ];
    const onChange = () => setCount(columnCount(maxColumns));
    for (const q of queries) q.addEventListener("change", onChange);
    return () => {
      for (const q of queries) q.removeEventListener("change", onChange);
    };
  }, [maxColumns]);

  const columns: T[][] = Array.from({ length: count }, () => []);
  const loads = new Array<number>(count).fill(0);
  for (const item of items) {
    // Ties go to the leftmost column, so the first cards still read left to
    // right before any height difference comes into play.
    let target = 0;
    for (let i = 1; i < count; i++) {
      if (loads[i] < loads[target]) target = i;
    }
    columns[target].push(item);
    loads[target] += Math.max(1, weight(item));
  }

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start">
      {columns.map((column, index) => (
        <div key={index} className="flex min-w-0 flex-1 flex-col gap-4">
          {column.map((item) => children(item))}
        </div>
      ))}
    </div>
  );
}
