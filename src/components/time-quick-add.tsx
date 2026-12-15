"use client";

import { useRef, useState } from "react";
import { mutations, useEnv } from "@/lib/env/store";
import { MicButton } from "@/components/mic-button";

// Free-text fallback: "1h acme pos" — supports multi-line paste.
export function TimeQuickAdd({ date }: { date: string }) {
  const [errors, setErrors] = useState<string[]>([]);
  const { mutateWithResult } = useEnv();
  const pending = false;
  const ref = useRef<HTMLTextAreaElement>(null);

  function submit() {
    const value = ref.current?.value.trim();
    if (!value) return;
    const result = mutateWithResult((doc) =>
      mutations.addTimeEntries(doc, date, value),
    );
    setErrors(result.errors);
    if (result.errors.length === 0 && ref.current) ref.current.value = "";
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 border-t border-border pt-2">
        <textarea
          ref={ref}
          rows={1}
          placeholder="1h todo libellé"
          disabled={pending}
          className="w-full flex-1 resize-none bg-transparent font-mono text-[13px] outline-none placeholder:text-muted-foreground/70"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <MicButton
          className="size-8 rounded-lg"
          onText={(text) => {
            if (ref.current) {
              ref.current.value = ref.current.value
                ? `${ref.current.value} ${text}`
                : text;
              ref.current.focus();
            }
          }}
        />
      </div>
      {errors.map((error) => (
        <p key={error} className="text-sm text-destructive">
          {error}
        </p>
      ))}
    </div>
  );
}
