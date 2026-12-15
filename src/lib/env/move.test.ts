import { describe, expect, it } from "vitest";
import { LEGACY_ORIGIN } from "@/lib/hosts";
import { mergeRegistry, parseMoveMessage } from "./move";
import type { EnvEntry } from "./registry";

const manual: EnvEntry = { id: "a", label: "Perso", kind: "manual", keyString: "AAAA-BBBB" };
const passkey: EnvEntry = {
  id: "b",
  label: "Boulot",
  kind: "passkey",
  secretB64: "c2VjcmV0",
  credentialId: "cred",
};
const move = { type: "yak-move", envs: [manual, passkey], activeId: "b" };

describe("parseMoveMessage", () => {
  it("accepts a valid move from todo", () => {
    expect(parseMoveMessage(LEGACY_ORIGIN, move)).toEqual(move);
  });

  it("rejects foreign origins", () => {
    expect(parseMoveMessage("https://evil.test", move)).toBeNull();
  });

  it("rejects malformed entries", () => {
    expect(parseMoveMessage(LEGACY_ORIGIN, { ...move, type: "other" })).toBeNull();
    expect(parseMoveMessage(LEGACY_ORIGIN, { ...move, envs: [{ id: "x", label: "y" }] })).toBeNull();
    expect(parseMoveMessage(LEGACY_ORIGIN, { ...move, envs: "nope" })).toBeNull();
    expect(parseMoveMessage(LEGACY_ORIGIN, null)).toBeNull();
  });
});

describe("mergeRegistry", () => {
  it("adds new entries", () => {
    expect(mergeRegistry([], [manual, passkey])).toEqual({
      added: [manual, passkey],
      idMap: { a: "a", b: "b" },
    });
  });

  it("skips entries already present", () => {
    const existing: EnvEntry[] = [
      { ...manual, id: "x" },
      { ...passkey, id: "y" },
    ];
    expect(mergeRegistry(existing, [manual, passkey])).toEqual({
      added: [],
      idMap: { a: "x", b: "y" },
    });
  });
});
