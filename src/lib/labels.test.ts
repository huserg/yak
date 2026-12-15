import { describe, expect, it } from "vitest";
import { dayTitle, roundTimerMinutes, weekLabel } from "./labels";

describe("weekLabel", () => {
  it("shows week number and monday-sunday range in the same month", () => {
    expect(weekLabel("2026-W33")).toEqual({
      week: "S33",
      range: "10 – 16 août",
    });
  });
  it("spans two months", () => {
    // 2026-W40: Monday 28.09 to Sunday 04.10
    expect(weekLabel("2026-W40")).toEqual({
      week: "S40",
      range: "28 sept. – 4 oct.",
    });
  });
});

describe("dayTitle", () => {
  it("formats a full french day title, capitalized", () => {
    expect(dayTitle("2026-08-13")).toBe("Jeudi 13 août");
  });
  it("handles another month", () => {
    expect(dayTitle("2026-01-05")).toBe("Lundi 5 janvier");
  });
  it("writes the first of the month as 1er", () => {
    expect(dayTitle("2026-09-01")).toBe("Mardi 1er septembre");
  });
});

describe("roundTimerMinutes", () => {
  it("rounds to the nearest 5 minutes", () => {
    expect(roundTimerMinutes(23 * 60 + 41)).toBe(25);
    expect(roundTimerMinutes(62 * 60)).toBe(60);
  });
  it("never goes below 5 minutes", () => {
    expect(roundTimerMinutes(30)).toBe(5);
    expect(roundTimerMinutes(0)).toBe(5);
  });
});
