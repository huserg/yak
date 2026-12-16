"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

// Every coloured project name in the app is one of these: a plain link to the
// project page. Pointer handling is left to the parents (swipe, drag), a click
// stays a click; a double-click must not start the parent's rename.
export function ProjectLink({
  projectId,
  name,
  className,
}: {
  projectId: string;
  name: string;
  className?: string;
}) {
  return (
    <Link
      href={`/project?p=${projectId}`}
      draggable={false}
      onDoubleClick={(e) => e.stopPropagation()}
      className={cn("truncate hover:underline", className)}
    >
      {name}
    </Link>
  );
}
