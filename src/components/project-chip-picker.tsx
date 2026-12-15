"use client";

import { FolderPlus } from "lucide-react";
import { useRef, useState } from "react";
import { Chip, handleChipNav } from "@/components/chip";

// Shared project selector of the structured forms: chips as a radiogroup
// with arrow-key navigation, plus an inline "new project" field. Selecting
// never deselects — the forms all require a project.
export function ProjectChipPicker({
  projects,
  selected,
  onSelect,
  canCreate,
  onCreate,
}: {
  projects: string[];
  selected: string | null;
  onSelect: (project: string) => void;
  canCreate: boolean;
  // Called with a trimmed, unknown name; the parent adds and selects it.
  onCreate: (name: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const groupRef = useRef<HTMLDivElement>(null);

  function confirm() {
    const trimmed = name.trim();
    setAdding(false);
    setName("");
    if (!trimmed) return;
    const existing = projects.find(
      (p) => p.toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) onSelect(existing);
    else onCreate(trimmed);
  }

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label="Projet"
      className="flex flex-wrap items-center gap-1.5"
      onKeyDown={(e) => {
        const idx = handleChipNav(e, groupRef.current);
        if (idx >= 0 && idx < projects.length) onSelect(projects[idx]);
      }}
    >
      {projects.map((project, i) => (
        <Chip
          key={project}
          selected={selected === project}
          onClick={() => onSelect(project)}
          className="px-3 py-1.5 text-xs"
          tabIndex={
            selected === project || (selected === null && i === 0) ? 0 : -1
          }
        >
          {project}
        </Chip>
      ))}
      {canCreate &&
        (adding ? (
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={confirm}
            onKeyDown={(e) => {
              if (e.key === "Enter") confirm();
              if (e.key === "Escape") {
                setAdding(false);
                setName("");
              }
            }}
            placeholder="nouveau projet"
            className="h-8 w-36 rounded-full border border-primary bg-transparent px-3 text-xs outline-none"
          />
        ) : (
          <Chip
            onClick={() => setAdding(true)}
            className="px-2.5 py-1.5"
            aria-label="Nouveau projet"
            tabIndex={-1}
          >
            <FolderPlus className="size-3.5" />
          </Chip>
        ))}
    </div>
  );
}
