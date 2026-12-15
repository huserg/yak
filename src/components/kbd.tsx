// A key cap, for spelling out shortcuts in prose.
export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] leading-none text-foreground">
      {children}
    </kbd>
  );
}
