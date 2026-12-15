import { describe, expect, it } from "vitest";
import {
  dayTone,
  deadlineLabel,
  deadlineRows,
  deadlineState,
  taskTone,
} from "./deadline";

describe("deadlineState", () => {
  it("is upcoming before the day, today on it, late after", () => {
    expect(deadlineState("2026-10-20", "2026-10-19")).toBe("upcoming");
    expect(deadlineState("2026-10-19", "2026-10-19")).toBe("today");
    expect(deadlineState("2026-10-18", "2026-10-19")).toBe("late");
  });
});

describe("deadlineLabel", () => {
  it("drops the year when it is the current one", () => {
    expect(deadlineLabel("2026-10-21", "2026-10-19")).toBe("21.10");
    expect(deadlineLabel("2027-01-05", "2026-10-19")).toBe("05.01.27");
  });
});

describe("deadlineRows", () => {
  it("sorts by deadline across projects, undated tasks last in order", () => {
    const rows = deadlineRows([
      { name: "A", tasks: [{ id: "a1" }, { id: "a2", deadline: "2026-10-25" }] },
      {
        name: "B",
        tasks: [{ id: "b1", deadline: "2026-10-12" }, { id: "b2" }],
      },
    ]);
    expect(rows.map((r) => r.task.id)).toEqual(["b1", "a2", "a1", "b2"]);
    expect(rows[0].group.name).toBe("B");
  });
});

describe("tones", () => {
  it("uses the deadline state while open, done after", () => {
    const today = "2026-10-19";
    expect(taskTone({ deadline: "2026-10-18", status: "todo" }, today)).toBe("late");
    expect(taskTone({ deadline: "2026-10-18", status: "done" }, today)).toBe("done");
    expect(
      dayTone(
        [
          { deadline: "2026-10-19", status: "done" },
          { deadline: "2026-10-19", status: "todo" },
        ],
        today,
      ),
    ).toBe("today");
    expect(dayTone([{ deadline: "2026-10-19", status: "done" }], today)).toBe("done");
  });
});
