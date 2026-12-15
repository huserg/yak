import { describe, expect, it } from "vitest";
import { isParseError, parseTaskLine, parseTimeLine, parseTimeText } from "./parser";

describe("parseTimeLine", () => {
  it("parses whole hours with label", () => {
    expect(parseTimeLine("1h acme pos")).toEqual({
      minutes: 60, project: "acme", label: "pos", raw: "1h acme pos",
    });
  });
  it("parses decimal hours with comma", () => {
    expect(parseTimeLine("2,5h globex stats")).toEqual({
      minutes: 150, project: "globex", label: "stats", raw: "2,5h globex stats",
    });
  });
  it("parses decimal hours with dot and no label", () => {
    expect(parseTimeLine("2.5h globex")).toEqual({
      minutes: 150, project: "globex", label: null, raw: "2.5h globex",
    });
  });
  it("parses hours+minutes compact form", () => {
    expect(parseTimeLine("1h30 initech séance")).toEqual({
      minutes: 90, project: "initech", label: "séance", raw: "1h30 initech séance",
    });
  });
  it("parses bare minutes", () => {
    expect(parseTimeLine("45m umbrella")).toEqual({
      minutes: 45, project: "umbrella", label: null, raw: "45m umbrella",
    });
  });
  it("keeps the project casing as typed", () => {
    expect(parseTimeLine("1h GLOBEX séance")).toMatchObject({ project: "GLOBEX" });
  });
  it("rejects a line without duration", () => {
    expect(isParseError(parseTimeLine("acme pos"))).toBe(true);
  });
  it("rejects zero duration", () => {
    expect(isParseError(parseTimeLine("0h globex x"))).toBe(true);
  });
  it("rejects duration without project", () => {
    expect(isParseError(parseTimeLine("1h"))).toBe(true);
  });
});

describe("parseTimeText", () => {
  it("parses multiple lines, skipping blanks", () => {
    const results = parseTimeText("1h acme pos\n\n2,5h globex stats\n");
    expect(results).toHaveLength(2);
    expect(results.every((r) => !isParseError(r))).toBe(true);
  });
  it("keeps errors alongside valid lines", () => {
    const results = parseTimeText("1h acme pos\nnimporte quoi");
    expect(isParseError(results[0])).toBe(false);
    expect(isParseError(results[1])).toBe(true);
  });
});

describe("parseTaskLine", () => {
  it("splits project and title", () => {
    expect(parseTaskLine("globex fix images sponsor")).toEqual({
      project: "globex", title: "fix images sponsor",
    });
  });
  it("rejects a lone word", () => {
    expect(isParseError(parseTaskLine("globex"))).toBe(true);
  });
});
