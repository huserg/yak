// CalVer release stamp (0Y0Wa: year, ISO week, release letter of that week),
// injected at build time from package.json by next.config.ts.
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? "dev";
