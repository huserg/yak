// Keeps the grabbing cursor for the whole drag: once dnd-kit takes over, the
// pointer is no longer over the handle, so the handle's active:cursor-grabbing
// no longer applies. The matching rule lives in globals.css.
export function setDragging(active: boolean): void {
  if (typeof document === "undefined") return;
  document.body.classList.toggle("dragging", active);
}
