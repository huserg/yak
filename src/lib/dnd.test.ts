import { describe, expect, it } from "vitest";
import type { ClientRect, CollisionDetection } from "@dnd-kit/core";
import { projectAwareCollision } from "./dnd";

function rect(left: number, top: number, width: number, height: number): ClientRect {
  return { left, top, width, height, right: left + width, bottom: top + height };
}

// Layout mirrors the week board: project card p2 with a task row t1 and a
// drop zone inside it. The dragged rect's center is closest to the task row.
function args(activeId: string): Parameters<CollisionDetection>[0] {
  const droppableRects = new Map<string, ClientRect>([
    ["p2", rect(0, 0, 300, 400)],
    ["t1", rect(10, 60, 280, 40)],
    ["zone-p2", rect(10, 50, 280, 340)],
  ]);
  return {
    active: { id: activeId } as Parameters<CollisionDetection>[0]["active"],
    collisionRect: rect(20, 40, 300, 60),
    droppableRects,
    droppableContainers: [...droppableRects.keys()].map(
      (id) => ({ id }) as Parameters<CollisionDetection>[0]["droppableContainers"][number],
    ),
    pointerCoordinates: { x: 30, y: 70 },
  };
}

const isProjectId = (id: string) => id === "p1" || id === "p2";

describe("projectAwareCollision", () => {
  it("only considers project cards when a project is dragged", () => {
    const collisions = projectAwareCollision(isProjectId)(args("p1"));
    expect(collisions[0]?.id).toBe("p2");
    expect(collisions.every((c) => isProjectId(String(c.id)))).toBe(true);
  });

  it("follows the pointer rather than the dragged card's centre", () => {
    // A tall card dragged upwards: its centre still overlaps the card at the
    // bottom while the pointer is already over the one at the top.
    const droppableRects = new Map<string, ClientRect>([
      ["p1", rect(0, 0, 300, 100)],
      ["p2", rect(0, 400, 300, 100)],
    ]);
    const args = {
      active: { id: "p3" } as Parameters<CollisionDetection>[0]["active"],
      collisionRect: rect(0, 380, 300, 140),
      droppableRects,
      droppableContainers: [...droppableRects.keys()].map(
        (id) => ({ id }) as Parameters<CollisionDetection>[0]["droppableContainers"][number],
      ),
      pointerCoordinates: { x: 150, y: 50 },
    };
    const isCard = (id: string) => id.startsWith("p");
    expect(projectAwareCollision(isCard)(args)[0]?.id).toBe("p1");
  });

  it("keeps every droppable when a task is dragged", () => {
    const collisions = projectAwareCollision(isProjectId)(args("t9"));
    expect(collisions[0]?.id).toBe("t1");
    expect(collisions).toHaveLength(3);
  });
});
