import {
  closestCenter,
  pointerWithin,
  type CollisionDetection,
} from "@dnd-kit/core";

// Project cards, task rows and zone-* droppables share one DndContext.
// When a project card is dragged, only other project cards are valid
// targets; without this filter closestCenter usually resolves to a task
// row, so the sort preview never engages and the drop is ignored.
export function projectAwareCollision(
  isProjectId: (id: string) => boolean,
): CollisionDetection {
  return (args) => {
    if (!isProjectId(String(args.active.id))) return closestCenter(args);
    const cards = {
      ...args,
      droppableContainers: args.droppableContainers.filter((container) =>
        isProjectId(String(container.id)),
      ),
    };
    // A card is tall, so its centre often hangs over a different card than the
    // pointer does — and the pointer is what the user aims with. Fall back to
    // the centre when the pointer is outside every card (or absent, as with
    // the keyboard sensor).
    const pointed = args.pointerCoordinates ? pointerWithin(cards) : [];
    return pointed.length > 0 ? pointed : closestCenter(cards);
  };
}
