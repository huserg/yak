import { describe, expect, it } from "vitest";
import { PRIORITY_CYCLE, priorityBands } from "./priority";

describe("PRIORITY_CYCLE", () => {
  it("cycles none → high → low", () => {
    expect(PRIORITY_CYCLE).toEqual([undefined, "high", "low"]);
  });
});

const t = (id: string, priority?: "high" | "low", carriedOverWeeks = 0) => ({
  id,
  priority,
  carriedOverWeeks,
});
const g = (name: string, tasks: ReturnType<typeof t>[]) => ({ name, tasks });

describe("priorityBands", () => {
  it("orders bands high, none, low and keeps project grouping inside", () => {
    const bands = priorityBands(
      [
        g("B", [t("b1", "high"), t("b2")]),
        g("A", [t("a1", "low"), t("a2"), t("a3", "high")]),
      ],
      (x) => x.name,
    );
    expect(bands.map((b) => b.priority)).toEqual(["high", null, "low"]);
    expect(bands[0].groups.map((x) => x.name)).toEqual(["A", "B"]);
    expect(bands[0].groups[0].tasks.map((x) => x.id)).toEqual(["a3"]);
    expect(bands[1].groups.map((x) => x.name)).toEqual(["A", "B"]);
    expect(bands[2].groups[0].tasks.map((x) => x.id)).toEqual(["a1"]);
  });
  it("drops empty bands and empty groups", () => {
    const bands = priorityBands([g("A", [t("a1", "high")]), g("B", [t("b1")])], (x) => x.name);
    expect(bands.map((b) => b.priority)).toEqual(["high", null]);
    expect(bands[0].groups.map((x) => x.name)).toEqual(["A"]);
    expect(bands[1].groups.map((x) => x.name)).toEqual(["B"]);
  });
  it("sorts by carry-over descending within a band group, stable on ties", () => {
    const bands = priorityBands(
      [
        g("A", [
          t("a1", "high", 1),
          t("a2", "high", 3),
          t("a3", "high", 1),
          t("a4"),
        ]),
      ],
      (x) => x.name,
    );
    expect(bands[0].groups[0].tasks.map((x) => x.id)).toEqual([
      "a2",
      "a1",
      "a3",
    ]);
  });
});
