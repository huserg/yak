// Quick project entry from the task title field: typing a project name (or
// an unambiguous prefix of one) at the start of the title offers to select
// that project and strip its name from the title on Tab.

export type ProjectSuggestion = {
  project: string;
  // Title with the matched project name (and separators) removed.
  rest: string;
};

const SEPARATORS = /^[\s:·-]+/;

export function projectSuggestion(
  title: string,
  projects: string[],
): ProjectSuggestion | null {
  const typed = title.trimStart();
  const lower = typed.toLowerCase();
  if (!lower) return null;

  // Full project name at the start of the title, longest name first so
  // "Acme v2" wins over "Acme". The name must end at a word boundary.
  const full = projects
    .filter((p) => {
      const name = p.toLowerCase();
      if (!lower.startsWith(name)) return false;
      const after = typed.slice(name.length);
      return after === "" || SEPARATORS.test(after);
    })
    .sort((a, b) => b.length - a.length)[0];
  if (full) {
    return { project: full, rest: typed.slice(full.length).replace(SEPARATORS, "") };
  }

  // Unambiguous prefix, only while the first word is still being typed.
  if (lower.length < 2 || /\s/.test(lower)) return null;
  const matches = projects.filter((p) => p.toLowerCase().startsWith(lower));
  if (matches.length !== 1) return null;
  return { project: matches[0], rest: "" };
}
