import { describe, expect, it } from "vitest";
import {
  calendarRange,
  groupByDate,
  mondayOf,
  monthWeeks,
  periodLabel,
  shiftAnchor,
  weekDays,
  withOverdueToday,
  yearMonths,
} from "./calendar";

describe("weeks", () => {
  it("starts on Monday", () => {
    expect(mondayOf("2026-10-19")).toBe("2026-10-19");
    expect(mondayOf("2026-10-25")).toBe("2026-10-19");
    expect(weekDays("2026-10-22")[6]).toBe("2026-10-25");
  });
});

describe("monthWeeks", () => {
  it("covers the month with full Monday-first weeks", () => {
    const weeks = monthWeeks("2026-10-19");
    expect(weeks[0][0]).toBe("2026-09-28");
    expect(weeks.at(-1)![6]).toBe("2026-11-01");
    expect(weeks).toHaveLength(5);
  });
});

describe("yearMonths", () => {
  it("lists the first of each month", () => {
    const months = yearMonths("2026-10-19");
    expect(months[0]).toBe("2026-01-01");
    expect(months[11]).toBe("2026-12-01");
  });
});

describe("shiftAnchor", () => {
  it("moves by a week, a month or a year", () => {
    expect(shiftAnchor("2026-10-19", "week", 1)).toBe("2026-10-26");
    expect(shiftAnchor("2026-01-31", "month", 1)).toBe("2026-02-01");
    expect(shiftAnchor("2026-01-15", "month", -1)).toBe("2025-12-01");
    expect(shiftAnchor("2026-10-19", "year", -1)).toBe("2025-01-01");
  });
});

describe("calendarRange", () => {
  it("bounds each format", () => {
    expect(calendarRange("2026-10-21", "week")).toEqual({
      start: "2026-10-19",
      end: "2026-10-25",
    });
    expect(calendarRange("2026-02-10", "month")).toEqual({
      start: "2026-02-01",
      end: "2026-02-28",
    });
    expect(calendarRange("2026-02-10", "year").end).toBe("2026-12-31");
  });
});

describe("periodLabel", () => {
  it("labels the month and the year", () => {
    expect(periodLabel("2026-10-19", "month")).toBe("octobre 2026");
    expect(periodLabel("2026-10-19", "year")).toBe("2026");
  });
});

describe("groupByDate", () => {
  it("indexes dated tasks by deadline", () => {
    const map = groupByDate([
      { id: "a", deadline: "2026-10-19" },
      { id: "b" },
      { id: "c", deadline: "2026-10-19" },
    ]);
    expect(map.get("2026-10-19")!.map((t) => t.id)).toEqual(["a", "c"]);
    expect(map.size).toBe(1);
  });
});

describe("withOverdueToday", () => {
  it("leads today with the open overdue tasks, oldest first", () => {
    const byDate = groupByDate([
      { id: "today", deadline: "2026-10-26", status: "todo" as const },
      { id: "late2", deadline: "2026-10-20", status: "todo" as const },
      { id: "done", deadline: "2026-10-12", status: "done" as const },
      { id: "late1", deadline: "2026-10-12", status: "todo" as const },
      { id: "next", deadline: "2026-10-27", status: "todo" as const },
    ]);
    const map = withOverdueToday(byDate, "2026-10-26");
    expect(map.get("2026-10-26")!.map((t) => t.id)).toEqual([
      "late1",
      "late2",
      "today",
    ]);
    expect(map.get("2026-10-12")!.map((t) => t.id)).toEqual(["done", "late1"]);
    expect(byDate.get("2026-10-26")!.map((t) => t.id)).toEqual(["today"]);
  });
});
