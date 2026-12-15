"use client";

import type { WeekGroup } from "@/components/sortable-week";
import { TaskItem } from "@/components/task-item";
import { Card, CardContent } from "@/components/ui/card";
import { PRIORITY_EMOJI, PRIORITY_LABEL, priorityBands } from "@/lib/priority";

// Merged cross-project listing shown while priority sort is active: one band
// per priority, tasks grouped by project inside each band.
export function PriorityList({ groups }: { groups: WeekGroup[] }) {
  const bands = priorityBands(
    groups.map((g) => ({ ...g, tasks: g.tasks.filter((t) => !t.done) })),
    (g) => g.projectName,
  );
  if (bands.length === 0) return null;
  return (
    <Card className="gap-2 py-4">
      <CardContent className="flex flex-col gap-2 px-4">
        {bands.map((band) => (
          <div key={band.priority ?? "none"}>
            <div className="mb-0.5 text-xs font-medium text-muted-foreground">
              {band.priority
                ? `${PRIORITY_EMOJI[band.priority]} ${PRIORITY_LABEL[band.priority]}`
                : "Sans priorité"}
            </div>
            {band.groups.map((group) => (
              <div key={group.projectId}>
                {group.tasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    id={task.id}
                    title={task.title}
                    done={task.done}
                    recurring={task.recurring}
                    priority={task.priority}
                    deadline={task.deadline}
                    carriedOverWeeks={task.carriedOverWeeks}
                    projectTag={group.projectName}
                    projectId={group.projectId}
                    projectName={group.projectName}
                  />
                ))}
              </div>
            ))}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
