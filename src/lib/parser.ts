export type ParsedTimeEntry = {
  minutes: number;
  project: string;
  label: string | null;
  raw: string;
};

export type ParseError = { raw: string; error: string };

// Accepted duration heads: 1h | 2,5h | 2.5h | 1h30 | 45m
const DURATION_RE = /^(?:(\d+(?:[.,]\d+)?)h(\d{1,2})?|(\d+)m)\s+(.+)$/i;

export function isParseError(r: unknown): r is ParseError {
  return typeof r === "object" && r !== null && "error" in r;
}

export function parseTimeLine(line: string): ParsedTimeEntry | ParseError {
  const raw = line.trim();
  const m = raw.match(DURATION_RE);
  if (!m) {
    return { raw, error: 'format attendu : "1h30 projet libellé"' };
  }
  let minutes: number;
  if (m[3] !== undefined) {
    minutes = parseInt(m[3], 10);
  } else {
    const hours = parseFloat(m[1].replace(",", "."));
    const extra = m[2] ? parseInt(m[2], 10) : 0;
    minutes = Math.round(hours * 60) + extra;
  }
  if (minutes <= 0) {
    return { raw, error: "durée invalide" };
  }
  const [project, ...labelWords] = m[4].trim().split(/\s+/);
  return {
    minutes,
    project,
    label: labelWords.length > 0 ? labelWords.join(" ") : null,
    raw,
  };
}

export function parseTimeText(text: string): (ParsedTimeEntry | ParseError)[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .map(parseTimeLine);
}

export function parseTaskLine(
  line: string,
): { project: string; title: string } | ParseError {
  const raw = line.trim();
  const [project, ...titleWords] = raw.split(/\s+/);
  if (!project || titleWords.length === 0) {
    return { raw, error: 'format attendu : "projet titre de la tâche"' };
  }
  return { project, title: titleWords.join(" ") };
}
