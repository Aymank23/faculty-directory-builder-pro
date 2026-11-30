/** Display imported dates as a year without inventing a month or day. */
export function degreeYear(value?: string | null): string {
  return String(value ?? '').match(/\b\d{4}\b/)?.[0] ?? '';
}

/** Preserve the original full date when the displayed year hasn't changed. */
export function degreeDateForSave(year: string, original?: string | null): string | null {
  if (!year) return null;
  return year === degreeYear(original) ? original ?? year : year;
}

/** Hide the obsolete filter choice, not the faculty records using it. */
export function directoryFtPtOptions(options: string[]): string[] {
  return options.filter((option) => !/^part[\s-]*timer$/i.test(option.trim()));
}