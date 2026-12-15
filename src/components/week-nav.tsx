import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { weekLabel } from "@/lib/labels";
import { addWeeks, currentWeekId } from "@/lib/week";
import { Button } from "@/components/ui/button";

export function WeekNav({ weekId, basePath }: { weekId: string; basePath: string }) {
  const { week, range } = weekLabel(weekId);
  const isCurrent = weekId === currentWeekId();
  return (
    <div className="flex items-center justify-between">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Semaine précédente"
        nativeButton={false}
        render={<Link href={`${basePath}?w=${addWeeks(weekId, -1)}`} />}
      >
        <ChevronLeft />
      </Button>
      <Link
        href={basePath}
        title={isCurrent ? undefined : "Revenir à aujourd'hui"}
        className="rounded-lg text-center hover:bg-muted"
      >
        <h1 className="text-lg leading-tight font-semibold">{range}</h1>
        <div className="text-xs text-muted-foreground">
          {week}
          {!isCurrent && <span className="ml-1 text-primary">↩</span>}
        </div>
      </Link>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Semaine suivante"
        nativeButton={false}
        render={<Link href={`${basePath}?w=${addWeeks(weekId, 1)}`} />}
      >
        <ChevronRight />
      </Button>
    </div>
  );
}
