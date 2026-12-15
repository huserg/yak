import { describe, expect, it } from "vitest";
import { emptyDoc } from "./types";
import {
  decryptDoc,
  deriveKeys,
  encryptDoc,
  formatKey,
  generateKey,
  parseKey,
} from "./crypto";

describe("access key", () => {
  it("generates, formats and parses back", () => {
    const key = generateKey();
    const formatted = formatKey(key);
    expect(formatted).toMatch(/^([A-Z2-7]{4}-){7}[A-Z2-7]{4}$/);
    expect(parseKey(formatted)).toEqual(key);
    expect(parseKey(formatted.toLowerCase().replaceAll("-", " "))).toEqual(key);
  });
  it("rejects malformed keys", () => {
    expect(parseKey("pas-une-cle")).toBeNull();
  });
});

describe("derivation + encryption", () => {
  it("roundtrips a document", async () => {
    const key = generateKey();
    const { encKey } = await deriveKeys(key);
    const doc = emptyDoc();
    doc.projects.push({
      id: "p1",
      name: "Secret SA",
      archived: false,
      sortOrder: 0,
      updatedAt: 1,
    });
    const blob = await encryptDoc(doc, encKey);
    expect(blob).not.toContain("Secret");
    const back = await decryptDoc(blob, encKey);
    expect(back.projects[0].name).toBe("Secret SA");
  });
  it("fails with the wrong key and derives distinct auth keys", async () => {
    const a = await deriveKeys(generateKey());
    const b = await deriveKeys(generateKey());
    expect(a.authKey).not.toEqual(b.authKey);
    const blob = await encryptDoc(emptyDoc(), a.encKey);
    await expect(decryptDoc(blob, b.encKey)).rejects.toThrow();
  });
});
