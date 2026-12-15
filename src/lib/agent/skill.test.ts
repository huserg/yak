import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { TOOL_DEFS } from "@/mcp/tool-defs";
import { llmsText, publicOrigin, skillIndex, skillMarkdown } from "./skill";

const ORIGIN = "https://yak.huser.network";

describe("agent skill", () => {
  it("skill frontmatter has name yak", () => {
    expect(skillMarkdown(ORIGIN)).toMatch(/^---\nname: yak\ndescription: .+\n---\n/);
  });

  it("skill lists every tool", () => {
    const md = skillMarkdown(ORIGIN);
    for (const def of TOOL_DEFS) expect(md).toContain(`### ${def.name}`);
    expect(md).toContain(`curl -fsSL ${ORIGIN}/yak.mjs -o yak.mjs`);
    expect(md).toContain(`export YAK_URL=${ORIGIN}`);
  });

  it("index digest matches the skill bytes", () => {
    const index = skillIndex(ORIGIN);
    const hex = createHash("sha256").update(skillMarkdown(ORIGIN), "utf8").digest("hex");
    expect(index).toEqual({
      $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
      skills: [
        {
          name: "yak",
          type: "skill-md",
          description: expect.any(String),
          url: "/.well-known/agent-skills/yak/SKILL.md",
          digest: `sha256:${hex}`,
        },
      ],
    });
  });

  it("llms.txt links the skill and the CLI", () => {
    const text = llmsText(ORIGIN);
    expect(text).toMatch(/^# Yak\n/);
    expect(text).toContain(`${ORIGIN}/.well-known/agent-skills/yak/SKILL.md`);
    expect(text).toContain(`${ORIGIN}/yak.mjs`);
  });

  it("publicOrigin is the canonical origin outside local dev", () => {
    const h = (o: Record<string, string>) => new Headers(o);
    expect(publicOrigin(h({ host: "yak.huser.network" }))).toBe(ORIGIN);
    expect(publicOrigin(h({ host: "yak.huser.network", "x-forwarded-host": "evil.test" }))).toBe(ORIGIN);
    expect(publicOrigin(h({ host: "evil.test", "x-forwarded-proto": "http" }))).toBe(ORIGIN);
    expect(publicOrigin(h({ host: "localhost:3000" }))).toBe("http://localhost:3000");
    expect(publicOrigin(h({ host: "127.0.0.1:3017" }))).toBe("http://127.0.0.1:3017");
  });
});
