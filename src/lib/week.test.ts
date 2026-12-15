import { describe, expect, it } from "vitest";
import {
  isValidWeekId,
  addDays,
  addWeeks,
  effectiveCarryOver,
  isoWeekId,
  weekDates,
  weeksBetween,
  weekStart,
} from "./week";

describe("isoWeekId", () => {
  it("computes week for a mid-year date", () => {
    expect(isoWeekId(new Date(2026, 7, 12))).toBe("2026-W33");
  });
  it("handles year starting on Thursday (2026-W01)", () => {
    expect(isoWeekId(new Date(2026, 0, 1))).toBe("2026-W01");
  });
  it("assigns end-of-december to next ISO year", () => {
    expect(isoWeekId(new Date(2025, 11, 30))).toBe("2026-W01");
  });
});

describe("addDays", () => {
  it("shifts an ISO date by n days, across month and year bounds", () => {
    expect(addDays("2026-09-02", 1)).toBe("2026-09-03");
    expect(addDays("2026-09-02", -2)).toBe("2026-08-31");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("weekStart / weekDates", () => {
  it("returns the Monday of the week", () => {
    expect(weekStart("2026-W33").toISOString().slice(0, 10)).toBe("2026-08-10");
  });
  it("returns 7 dates starting Monday", () => {
    const dates = weekDates("2026-W33");
    expect(dates).toHaveLength(7);
    expect(dates[0]).toBe("2026-08-10");
    expect(dates[6]).toBe("2026-08-16");
  });
});

describe("effectiveCarryOver", () => {
  it("counts weeks since creation", () => {
    expect(effectiveCarryOver("2026-W30", "2026-W33", [])).toBe(3);
  });
  it("skips off weeks in between", () => {
    expect(
      effectiveCarryOver("2026-W30", "2026-W33", ["2026-W31", "2026-W32"]),
    ).toBe(1);
  });
  it("ignores off weeks outside the interval", () => {
    expect(
      effectiveCarryOver("2026-W30", "2026-W33", ["2026-W29", "2026-W30"]),
    ).toBe(3);
  });
  it("counts the viewed week itself when off", () => {
    expect(effectiveCarryOver("2026-W32", "2026-W33", ["2026-W33"])).toBe(0);
  });
  it("never goes negative", () => {
    expect(effectiveCarryOver("2026-W33", "2026-W33", ["2026-W33"])).toBe(0);
  });
});

describe("addWeeks / weeksBetween", () => {
  it("adds weeks within a year", () => {
    expect(addWeeks("2026-W33", 1)).toBe("2026-W34");
  });
  it("crosses year boundary backwards", () => {
    expect(addWeeks("2026-W01", -1)).toBe("2025-W52");
  });
  it("counts weeks between ids", () => {
    expect(weeksBetween("2026-W30", "2026-W33")).toBe(3);
    expect(weeksBetween("2026-W33", "2026-W33")).toBe(0);
  });
});

describe("isValidWeekId", () => {
  it("accepts existing ISO weeks", () => {
    expect(isValidWeekId("2026-W01")).toBe(true);
    expect(isValidWeekId("2026-W53")).toBe(true);
  });

  it("rejects weeks that do not exist", () => {
    expect(isValidWeekId("2026-W00")).toBe(false);
    expect(isValidWeekId("2025-W53")).toBe(false);
    expect(isValidWeekId("2026-W54")).toBe(false);
    expect(isValidWeekId("2026-51")).toBe(false);
  });
});
