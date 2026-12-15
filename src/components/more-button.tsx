"use client";

// Load-more control shared by the paged lists of the project and search pages.
export function MoreButton({
  label,
  remaining,
  onClick,
}: {
  label: string;
  remaining: number;
  onClick: () => void;
}) {
  if (remaining <= 0) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="self-start rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {label} ({remaining})
    </button>
  );
}
