// Free duration entry from the time label field: typing a duration at the
// start of the label ("1h25", "45m", "2,5h") offers to set it on Tab, the
// same gesture as the project suggestion. Grammar matches parser.ts.

export type DurationSuggestion = {
  minutes: number;
  // Label with the matched duration (and following spaces) removed.
  rest: string;
};

const DURATION_RE = /^(?:(\d+(?:[.,]\d+)?)h(\d{1,2})?|(\d+)m)(?:\s+(.*))?$/i;

export function durationSuggestion(text: string): DurationSuggestion | null {
  const m = text.trim().match(DURATION_RE);
  if (!m) return null;
  let minutes: number;
  if (m[3] !== undefined) {
    minutes = parseInt(m[3], 10);
  } else {
    const hours = parseFloat(m[1].replace(",", "."));
    const extra = m[2] ? parseInt(m[2], 10) : 0;
    minutes = Math.round(hours * 60) + extra;
  }
  if (minutes <= 0) return null;
  return { minutes, rest: m[4] ?? "" };
}
