"use client";

import { useState } from "react";
import { MoreButton } from "@/components/more-button";
import type { WeekBucket } from "@/lib/env/selectors";
import { weekLabel } from "@/lib/labels";

// Flat history structured by week: a light header per week (label plus a
// summary the parent computes), the first `step` weeks shown, then a button
// loading `step` more on demand.
export function WeekGroupedList<T>({
  buckets,
  step = 4,
  summary,
  actions,
  children,
}: {
  buckets: WeekBucket<T>[];
  step?: number;
  summary: (bucket: WeekBucket<T>) => React.ReactNode;
  // Trailing controls of the week header (copy button, for one).
  actions?: (bucket: WeekBucket<T>) => React.ReactNode;
  children: (bucket: WeekBucket<T>) => React.ReactNode;
}) {
  const [visible, setVisible] = useState(step);
  const shown = buckets.slice(0, visible);
  const remaining = buckets.length - shown.length;
  return (
    <div className="flex flex-col gap-3">
      {shown.map((bucket) => {
        const { week, range } = weekLabel(bucket.weekId);
        return (
          <section key={bucket.weekId} className="flex flex-col gap-1">
            <div className="flex items-center gap-2 px-1 text-xs text-muted-foreground">
              <span className="font-semibold">{week}</span>
              <span>{range}</span>
              <span className="ml-auto font-mono">{summary(bucket)}</span>
              {actions?.(bucket)}
            </div>
            {children(bucket)}
          </section>
        );
      })}
      <MoreButton
        label="Plus anciennes"
        remaining={remaining}
        onClick={() => setVisible((v) => v + step)}
      />
    </div>
  );
}
