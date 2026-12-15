import { describe, expect, it } from "vitest";
import { projectSuggestion } from "./project-suggestion";

const PROJECTS = ["Acme", "GLOBEX", "Perso"];

describe("projectSuggestion", () => {
  it("suggests the unique project matching the typed prefix", () => {
    expect(projectSuggestion("ac", PROJECTS)).toEqual({
      project: "Acme",
      rest: "",
    });
  });
  it("is case-insensitive", () => {
    expect(projectSuggestion("ACM", PROJECTS)).toEqual({
      project: "Acme",
      rest: "",
    });
  });
  it("returns null when the prefix matches several projects", () => {
    expect(projectSuggestion("p", PROJECTS)).toBeNull();
  });
  it("requires at least two characters for a prefix match", () => {
    expect(projectSuggestion("w", PROJECTS)).toBeNull();
  });
  it("returns null when nothing matches", () => {
    expect(projectSuggestion("zz", PROJECTS)).toBeNull();
  });
  it("returns null for an empty title", () => {
    expect(projectSuggestion("", PROJECTS)).toBeNull();
    expect(projectSuggestion("   ", PROJECTS)).toBeNull();
  });
  it("matches a full project name at the start of the title", () => {
    expect(projectSuggestion("acme corriger le drag", PROJECTS)).toEqual({
      project: "Acme",
      rest: "corriger le drag",
    });
  });
  it("strips separators between the project name and the title", () => {
    expect(projectSuggestion("globex : relancer client", PROJECTS)).toEqual({
      project: "GLOBEX",
      rest: "relancer client",
    });
    expect(projectSuggestion("globex - relancer", PROJECTS)).toEqual({
      project: "GLOBEX",
      rest: "relancer",
    });
  });
  it("does not match a project name inside a longer word", () => {
    expect(projectSuggestion("globexx relancer", PROJECTS)).toBeNull();
  });
  it("prefers the longest full-name match", () => {
    const projects = ["Acme", "Acme v2"];
    expect(projectSuggestion("acme v2 fix", projects)).toEqual({
      project: "Acme v2",
      rest: "fix",
    });
  });
  it("stops suggesting on a multi-word title with no full match", () => {
    expect(projectSuggestion("we fix drag", PROJECTS)).toBeNull();
  });
});
