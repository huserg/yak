"use client";

import { weeklyTrend } from "@/lib/env/selectors";
import { useEnv } from "@/lib/env/store";
import { formatMinutes } from "@/lib/format";
import { weekLabel } from "@/lib/labels";
import { currentWeekId } from "@/lib/week";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Eight-week bar trend with the optional weekly goal as a reference line.
export function WeekTrend() {
  const { doc } = useEnv();
  if (!doc) return null;
  const trend = weeklyTrend(doc, currentWeekId(), 8);
  const goal = doc.settings.weeklyGoalMinutes ?? null;
  const max = Math.max(1, goal ?? 0, ...trend.map((t) => t.minutes));
  const W = 320;
  const H = 96;
  const gap = 6;
  const barW = (W - gap * (trend.length - 1)) / trend.length;

  return (
    <Card className="gap-2 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-base">
          Tendance 8 semaines
          {goal ? (
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              objectif {formatMinutes(goal)}
            </span>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4">
        <svg
          viewBox={`0 0 ${W} ${H + 18}`}
          className="w-full"
          role="img"
          aria-label="Heures par semaine sur 8 semaines"
        >
          {goal !== null && goal > 0 && (
            <line
              x1={0}
              x2={W}
              y1={H - (goal / max) * H}
              y2={H - (goal / max) * H}
              stroke="currentColor"
              className="text-warn-fg"
              strokeDasharray="4 3"
              strokeWidth="1"
            />
          )}
          {trend.map((t, i) => {
            const h = Math.max(2, (t.minutes / max) * H);
            const isCurrent = i === trend.length - 1;
            return (
              <g key={t.weekId}>
                <rect
                  x={i * (barW + gap)}
                  y={H - h}
                  width={barW}
                  height={h}
                  rx="3"
                  className={
                    isCurrent ? "fill-primary" : "fill-primary/40"
                  }
                >
                  <title>{`${weekLabel(t.weekId).week} : ${formatMinutes(t.minutes)}`}</title>
                </rect>
                <text
                  x={i * (barW + gap) + barW / 2}
                  y={H + 13}
                  textAnchor="middle"
                  className="fill-muted-foreground text-[9px]"
                >
                  {weekLabel(t.weekId).week}
                </text>
              </g>
            );
          })}
        </svg>
      </CardContent>
    </Card>
  );
}
