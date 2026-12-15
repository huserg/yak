import { describe, expect, it } from "vitest";
import { linkCode, parseLinkParams } from "./link-params";

const STATE = "0f".repeat(32);
const parse = (query: string) => parseLinkParams(new URLSearchParams(query));

describe("parseLinkParams", () => {
  it("parses a valid link", () => {
    expect(parse(`port=47823&state=${STATE}`)).toEqual({ port: 47823, state: STATE });
  });

  it("rejects bad ports", () => {
    expect(parse(`port=80&state=${STATE}`)).toBeNull();
    expect(parse(`port=70000&state=${STATE}`)).toBeNull();
    expect(parse(`port=4782.5&state=${STATE}`)).toBeNull();
    expect(parse(`state=${STATE}`)).toBeNull();
  });

  it("rejects bad states", () => {
    expect(parse("port=47823&state=abc")).toBeNull();
    expect(parse(`port=47823&state=${"zz".repeat(32)}`)).toBeNull();
  });
});

describe("linkCode", () => {
  it("shows the first 6 state characters in two groups", () => {
    expect(linkCode("abc123" + "0".repeat(58))).toBe("ABC-123");
  });
});
