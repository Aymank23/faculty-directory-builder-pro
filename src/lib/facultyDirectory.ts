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
/** Map any stored FT/PT spelling to the dropdown value the database keeps, so saved choices reappear. */
export function ftPtFormValue(value?: string | null): string {
  const raw = String(value ?? '').trim();
  const key = raw.toLowerCase().replace(/[\s_-]+/g, '');
  if (!key) return '';
  if (key === 'ft' || key === 'fulltime' || key === 'fulltimer') return 'Full-Time';
  if (key === 'pt' || key === 'parttime' || key === 'parttimer') return 'Part-Time';
  if (key === 'adjunct') return 'Adjunct';
  return raw;
}

/** Names are required for manual creation; all other profile details can be completed later. */
export function newFacultyValidation(form: Record<string, string>): string | null {
  if (!form.first_name?.trim() || !form.last_name?.trim()) return 'First name and last name are required';
  if (form.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'Enter a valid email address';
  if (form.highest_degree_date && !/^\d{4}$/.test(form.highest_degree_date)) return 'Enter the highest degree year as YYYY';
  return null;
}
