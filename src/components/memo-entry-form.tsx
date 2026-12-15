"use client";

import { NotebookPen, Plus } from "lucide-react";
import { useState } from "react";
import { Kbd } from "@/components/kbd";
import { MicButton } from "@/components/mic-button";
import { Input } from "@/components/ui/input";
import { mutations, useEnv } from "@/lib/env/store";
import { projectSuggestion } from "@/lib/project-suggestion";
import { cn } from "@/lib/utils";

// Adds a memo entry. With a fixed project the field is a plain title input;
// without one, "project + Tab" (or Enter) picks the project first, like the
// structured forms, and the parent is told which project got focused.
export function MemoEntryForm({
  projectId,
  projects,
  onFocusProject,
}: {
  projectId: string | null;
  projects: { id: string; name: string }[];
  onFocusProject?: (id: string) => void;
}) {
  const { mutateWithResult } = useEnv();
  const [value, setValue] = useState("");
  const focused = projects.find((p) => p.id === projectId) ?? null;
  const suggestion = focused
    ? null
    : projectSuggestion(
        value,
        projects.map((p) => p.name),
      );

  function applySuggestion() {
    if (!suggestion) return;
    const target = projects.find((p) => p.name === suggestion.project);
    if (!target) return;
    onFocusProject?.(target.id);
    setValue(suggestion.rest);
  }

  function submit() {
    const title = value.trim();
    if (!title || !focused) return;
    mutateWithResult((doc) => mutations.addMemoEntry(doc, focused.id, title));
    setValue("");
  }

  return (
    <form
      className="flex items-center gap-2 md:max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        if (!focused) applySuggestion();
        else submit();
      }}
    >
      <NotebookPen className="size-4 shrink-0 text-muted-foreground" />
      <div className="relative min-w-0 flex-1">
        <Input
          value={value}
          enterKeyHint="go"
          placeholder={
            focused ? "nouvelle séance ou liste" : "projet + Tab, puis titre"
          }
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Tab" && !e.shiftKey && suggestion) {
              e.preventDefault();
              applySuggestion();
            }
          }}
          className="h-10 w-full"
        />
        {suggestion && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Kbd>Tab</Kbd>
            {suggestion.project}
          </span>
        )}
      </div>
      <MicButton
        onText={(text) =>
          setValue((prev) => (prev ? `${prev} ${text}` : text))
        }
      />
      <button
        type="submit"
        aria-label="Ajouter l'entrée"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full transition-colors",
          focused && value.trim()
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
        )}
      >
        <Plus className="size-4" />
      </button>
    </form>
  );
}
