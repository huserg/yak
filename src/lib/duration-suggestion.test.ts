import { describe, expect, test } from "vitest";
import { durationSuggestion } from "./duration-suggestion";

describe("durationSuggestion", () => {
  test("recognizes a bare duration", () => {
    expect(durationSuggestion("1h")).toEqual({ minutes: 60, rest: "" });
    expect(durationSuggestion("45m")).toEqual({ minutes: 45, rest: "" });
    expect(durationSuggestion("1h25")).toEqual({ minutes: 85, rest: "" });
  });

  test("keeps the text after the duration as rest", () => {
    expect(durationSuggestion("1h25 réunion hebdo")).toEqual({
      minutes: 85,
      rest: "réunion hebdo",
    });
    expect(durationSuggestion("45m call")).toEqual({
      minutes: 45,
      rest: "call",
    });
  });

  test("accepts decimal hours with comma or dot", () => {
    expect(durationSuggestion("2,5h retro")).toEqual({
      minutes: 150,
      rest: "retro",
    });
    expect(durationSuggestion("2.5h")).toEqual({ minutes: 150, rest: "" });
  });

  test("ignores leading whitespace and letter case", () => {
    expect(durationSuggestion("  1H30 ")).toEqual({ minutes: 90, rest: "" });
  });

  test("rejects text without a leading duration token", () => {
    expect(durationSuggestion("")).toBeNull();
    expect(durationSuggestion("réunion 1h")).toBeNull();
    expect(durationSuggestion("125")).toBeNull();
    expect(durationSuggestion("1h256")).toBeNull();
    expect(durationSuggestion("1h25réunion")).toBeNull();
  });

  test("rejects a zero duration", () => {
    expect(durationSuggestion("0m")).toBeNull();
    expect(durationSuggestion("0h")).toBeNull();
  });
});
