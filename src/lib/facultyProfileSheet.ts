import { normalizeDepartment, normalizeDiscipline } from '@/lib/normalize';
import { degreeYear, degreeDateForSave, ftPtFormValue } from '@/lib/facultyDirectory';

/** Spreadsheet columns, in the order of the Edit Faculty Profile form. */
export const PROFILE_SHEET_COLUMNS: { key: string; label: string }[] = [
  { key: 'title', label: 'Title' },
  { key: 'first_name', label: 'First Name' },
  { key: 'last_name', label: 'Last Name' },
  { key: 'middle_names', label: 'Middle Names' },
  { key: 'employee_id', label: 'Employee ID' },
  { key: 'email', label: 'Email' },
  { key: 'department', label: 'Department' },
  { key: 'discipline', label: 'Discipline (AACSB)' },
  { key: 'discipline_program', label: 'Discipline / Program' },
  { key: 'campus', label: 'Campus' },
  { key: 'academic_rank', label: 'Academic Rank' },
  { key: 'admin_title', label: 'Admin Title' },
  { key: 'faculty_qualification', label: 'AACSB Classification' },
  { key: 'faculty_sufficiency', label: 'Participation Status' },
  { key: 'tenure_status', label: 'Tenure Status' },
  { key: 'ft_pt_status', label: 'FT/PT Status' },
  { key: 'highest_degree', label: 'Highest Degree' },
  { key: 'highest_degree_date', label: 'Date of Highest Degree' },
  { key: 'date_joining_aksob', label: 'Date Joining AKSOB' },
  { key: 'degree_major', label: 'Degree Major' },
  { key: 'degree_institution', label: 'Degree Institution' },
  { key: 'degree_country', label: 'Degree Country' },
];

const headerKey = (h: string) => h.toLowerCase().replace(/\(free text\)/g, '').replace(/[^a-z0-9]/g, '');
const HEADER_TO_FIELD = new Map<string, string>();
for (const c of PROFILE_SHEET_COLUMNS) {
  HEADER_TO_FIELD.set(headerKey(c.label), c.key);
  HEADER_TO_FIELD.set(headerKey(c.key), c.key);
}

const FT_PT_LABEL: Record<string, string> = { 'Full-Time': 'FT', 'Part-Time': 'PT' };

/** One spreadsheet row per faculty member, shown the way the Edit Profile form shows it. */
export function facultyToSheetRow(f: Record<string, any>): Record<string, string> {
  const row: Record<string, string> = {};
  for (const { key, label } of PROFILE_SHEET_COLUMNS) {
    let v = String(f[key] ?? '').trim();
    if (v) {
      if (key === 'department') { const d = normalizeDepartment(v); v = d === 'N/A' ? v : d; }
      if (key === 'discipline') v = normalizeDiscipline(v);
      if (key === 'highest_degree_date') v = degreeYear(v) || v;
      if (key === 'ft_pt_status') { const s = ftPtFormValue(v); v = FT_PT_LABEL[s] ?? s; }
    }
    row[label] = v;
  }
  return row;
}

const cellText = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : v.toISOString().slice(0, 10);
  return String(v).trim();
};

/** Read a spreadsheet row into profile fields; blank cells and unknown columns are left out. */
export function sheetRowToProfile(row: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [header, raw] of Object.entries(row)) {
    const key = HEADER_TO_FIELD.get(headerKey(header));
    if (!key) continue;
    let v = cellText(raw);
    if (!v) continue;
    if (key === 'department') { const d = normalizeDepartment(v); if (d !== 'N/A') v = d; }
    if (key === 'discipline') { const d = normalizeDiscipline(v); if (d !== 'N/A') v = d; }
    if (key === 'ft_pt_status') v = ftPtFormValue(v);
    if (key === 'highest_degree_date') v = degreeYear(v) || v;
    if (key === 'email') v = v.toLowerCase();
    out[key] = v;
  }
  return out;
}

export interface FacultyImportPlan {
  updates: { faculty_id: string; name: string; changes: Record<string, string> }[];
  inserts: Record<string, string>[];
  unchanged: number;
  skipped: { row: number; reason: string }[];
}

const idKey = (v: unknown) => String(v ?? '').trim().toLowerCase();

/**
 * Decide what an uploaded sheet would do, without writing anything.
 * Rows match existing faculty by Employee ID, then email. Blank cells never erase saved values.
 */
export function planFacultyImport(rows: Record<string, unknown>[], existing: Record<string, any>[]): FacultyImportPlan {
  const byEmp = new Map<string, Record<string, any>>();
  const byEmail = new Map<string, Record<string, any>>();
  for (const f of existing) {
    if (idKey(f.employee_id) && !byEmp.has(idKey(f.employee_id))) byEmp.set(idKey(f.employee_id), f);
    if (idKey(f.email) && !byEmail.has(idKey(f.email))) byEmail.set(idKey(f.email), f);
  }
  const plan: FacultyImportPlan = { updates: [], inserts: [], unchanged: 0, skipped: [] };
  const seen = new Set<string>();
  rows.forEach((raw, i) => {
    const rowNo = i + 2; // header is row 1
    const p = sheetRowToProfile(raw);
    if (Object.keys(p).length === 0) return;
    const ident = idKey(p.employee_id) || idKey(p.email);
    if (ident && seen.has(ident)) { plan.skipped.push({ row: rowNo, reason: 'Repeats an earlier row in this file' }); return; }
    if (ident) seen.add(ident);
    const match = (p.employee_id && byEmp.get(idKey(p.employee_id))) || (p.email && byEmail.get(idKey(p.email))) || null;
    if (match) {
      const changes: Record<string, string> = {};
      for (const [key, value] of Object.entries(p)) {
        const next = key === 'highest_degree_date' ? degreeDateForSave(value, match.highest_degree_date) ?? '' : value;
        if (next !== String(match[key] ?? '').trim()) changes[key] = next;
      }
      if (Object.keys(changes).length === 0) plan.unchanged++;
      else plan.updates.push({ faculty_id: match.faculty_id, name: `${match.first_name ?? ''} ${match.last_name ?? ''}`.trim(), changes });
      return;
    }
    if (!p.first_name || !p.last_name) { plan.skipped.push({ row: rowNo, reason: 'No matching faculty, and first or last name is missing' }); return; }
    if (!ident) { plan.skipped.push({ row: rowNo, reason: 'New faculty need an Employee ID or email' }); return; }
    plan.inserts.push(p);
  });
  return plan;
}
