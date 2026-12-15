import { describe, expect, it } from "vitest";
import { nextEnvId } from "./cycle";

const envs = [{ id: "a" }, { id: "b" }, { id: "c" }];

describe("nextEnvId", () => {
  it("walks the list and wraps around", () => {
    expect(nextEnvId(envs, "a")).toBe("b");
    expect(nextEnvId(envs, "b")).toBe("c");
    expect(nextEnvId(envs, "c")).toBe("a");
  });
  it("has nowhere to go with fewer than two environments", () => {
    expect(nextEnvId([{ id: "a" }], "a")).toBeNull();
    expect(nextEnvId([], null)).toBeNull();
  });
  it("starts at the first environment when the active one is unknown", () => {
    expect(nextEnvId(envs, null)).toBe("a");
    expect(nextEnvId(envs, "gone")).toBe("a");
  });
});
