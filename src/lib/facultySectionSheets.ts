// Per-faculty Excel export / import of the Individual Faculty Dashboard sections.
// Pure planning code: nothing here reads or writes the database.
import { cleanCvValue } from '@/lib/cvNoise';
import { HISTORICAL_TYPES, normalizePortfolio } from '@/lib/table81';

export type SectionKey = 'ic' | 'ae' | 'pe' | 'svc' | 'edu' | 'other';

export const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: 'ic', label: 'IC' },
  { key: 'ae', label: 'AE' },
  { key: 'pe', label: 'PE' },
  { key: 'svc', label: 'Services' },
  { key: 'edu', label: 'Education / Degrees' },
  { key: 'other', label: 'Other Evidence' },
];

interface Column {
  label: string;
  field: string;
  type?: 'year';
  /** How the dashboard shows the value when it differs from the stored column. */
  read?: (row: Record<string, any>) => unknown;
  exportOnly?: boolean;
}

export interface SheetDef {
  id: string;
  section: SectionKey;
  /** Excel sheet name (no slashes allowed by Excel). */
  sheet: string;
  aliases: string[];
  columns: Column[];
  required: string;
  keyFields: string[];
  defaults?: Record<string, string>;
}

const VERIFICATION_LABEL: Record<string, string> = { verified: 'Verified', under_review: 'Under Review', excluded: 'Excluded' };

export const SHEETS: SheetDef[] = [
  {
    id: 'ic', section: 'ic', sheet: 'IC', aliases: ['Intellectual Contributions', 'ICs'],
    required: 'title', keyFields: ['title', 'year'],
    columns: [
      { label: 'Title', field: 'title' },
      { label: 'Authors', field: 'authors' },
      { label: 'Year', field: 'year', type: 'year' },
      { label: 'Journal / Outlet', field: 'journal_outlet' },
      { label: 'DOI', field: 'doi' },
      { label: 'AKSOB Reporting Type', field: 'historical_reporting_type' },
      { label: 'Scholarship Portfolio', field: 'scholarship_portfolio', read: (r) => normalizePortfolio(r.scholarship_portfolio) || '' },
      { label: 'Quartile', field: 'quartile' },
      { label: 'ABDC Rank', field: 'abdc_rank' },
      { label: 'Indexing Database', field: 'indexing_database' },
      { label: 'Impact Factor', field: 'impact_factor' },
      { label: 'APA Citation', field: 'apa_citation' },
      { label: 'Verification Status', field: 'verification_status', exportOnly: true, read: (r) => VERIFICATION_LABEL[r.verification_status] || r.verification_status || '' },
    ],
  },
  {
    id: 'ae', section: 'ae', sheet: 'AE', aliases: ['Academic Engagement'],
    required: 'title', keyFields: ['title', 'year'],
    defaults: { record_class: 'academic_engagement', ic_reporting_type: 'Not Applicable', verification_status: 'under_review' },
    columns: [
      { label: 'Activity', field: 'title' },
      { label: 'Year', field: 'year', type: 'year' },
      { label: 'Type / Role', field: 'activity_type', read: (r) => r.activity_type || r.original_cv_item_type },
      { label: 'Description', field: 'apa_citation', read: (r) => r.journal_outlet || r.apa_citation },
    ],
  },
  {
    id: 'pe', section: 'pe', sheet: 'PE', aliases: ['Professional Engagement', 'Professional Engagements'],
    required: 'activity', keyFields: ['activity', 'from_to'],
    columns: [
      { label: 'Activity', field: 'activity' },
      { label: 'Year / Period', field: 'from_to', read: (r) => r.from_to || r.year },
      { label: 'Type / Role', field: 'engagement_type', read: (r) => r.activity_type || r.engagement_type },
      { label: 'Description / Organization', field: 'details', read: (r) => r.details || r.description },
    ],
  },
  {
    id: 'px', section: 'pe', sheet: 'Professional Experience', aliases: [],
    required: 'position_title', keyFields: ['position_title', 'organization', 'period'],
    columns: [
      { label: 'Period', field: 'period' },
      { label: 'Position Title', field: 'position_title' },
      { label: 'Organization', field: 'organization' },
      { label: 'Key Responsibilities', field: 'key_responsibilities' },
    ],
  },
  {
    id: 'svc', section: 'svc', sheet: 'Services', aliases: ['Service', 'Service Contributions'],
    required: 'committee_role', keyFields: ['committee_role', 'from_to'],
    columns: [
      { label: 'Committee / Role', field: 'committee_role' },
      { label: 'Level', field: 'level' },
      { label: 'Year / Period', field: 'from_to', read: (r) => r.from_to || r.year },
      { label: 'Description', field: 'description' },
    ],
  },
  {
    id: 'edu', section: 'edu', sheet: 'Education - Degrees', aliases: ['Education', 'Degrees', 'Education / Degrees'],
    required: 'degree_certification', keyFields: ['degree_certification', 'institution', 'year'],
    columns: [
      { label: 'Degree', field: 'degree_certification' },
      { label: 'Field', field: 'field_area' },
      { label: 'Institution', field: 'institution' },
      { label: 'Year', field: 'year', type: 'year' },
    ],
  },
  {
    id: 'other', section: 'other', sheet: 'Other Evidence', aliases: ['Awards', 'Other'],
    required: 'award', keyFields: ['award', 'year'],
    columns: [
      { label: 'Type', field: 'evidence_category', read: (r) => r.evidence_category || 'Award / Recognition' },
      { label: 'Year', field: 'year', type: 'year' },
      { label: 'Description', field: 'award', read: (r) => r.award || r.award_name },
      { label: 'Organization', field: 'institution_organization' },
    ],
  },
];

const norm = (v: unknown) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const normDoi = (v: unknown) => String(v ?? '').trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, '').replace(/^doi:\s*/, '');

const cellText = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : v.toISOString().slice(0, 10);
  return String(v).trim();
};
const yearOf = (v: string): number | null => { const m = v.match(/(19|20)\d{2}/); return m ? Number(m[0]) : null; };

/** Which section sheet an Excel sheet name refers to, if any. */
export function matchSheet(name: string): SheetDef | null {
  const n = norm(name);
  return SHEETS.find((d) => [d.sheet, ...d.aliases].some((a) => norm(a) === n)) || null;
}

/** The values a saved row shows on the dashboard, keyed by sheet field. */
function shown(def: SheetDef, row: Record<string, any>): Record<string, string> {
  return Object.fromEntries(def.columns.map((c) => [c.field, cellText(c.read ? c.read(row) : row[c.field])]));
}

/** Header row plus one row per saved entry; an empty section still gets its headers, so it works as a template. */
export function sheetAoa(def: SheetDef, rows: Record<string, any>[]): (string | number)[][] {
  return [
    def.columns.map((c) => c.label),
    ...rows.map((r) => { const s = shown(def, r); return def.columns.map((c) => (c.type === 'year' && s[c.field] ? Number(s[c.field]) || s[c.field] : s[c.field])); }),
  ];
}

const rowKey = (def: SheetDef, values: Record<string, unknown>) => def.keyFields.map((f) => norm(values[f])).join('|');

export interface SheetImportPlan {
  def: SheetDef;
  /** New entries, ready to save (without the faculty id). */
  add: Record<string, any>[];
  /** Rows that match an entry the faculty member already has — never changed. */
  alreadySaved: number;
  skipped: { row: number; reason: string }[];
}

/** Decide what a sheet would add, without writing anything. Saved entries are never updated. */
export function planSheetImport(def: SheetDef, rows: Record<string, unknown>[], existing: Record<string, any>[]): SheetImportPlan {
  const byHeader = new Map<string, Column>();
  for (const c of def.columns) { byHeader.set(norm(c.label), c); byHeader.set(norm(c.field), c); }
  const seen = new Set(existing.map((r) => rowKey(def, shown(def, r))));
  const seenDoi = new Set(def.id === 'ic' ? existing.map((r) => normDoi(r.doi)).filter(Boolean) : []);
  const plan: SheetImportPlan = { def, add: [], alreadySaved: 0, skipped: [] };

  rows.forEach((raw, i) => {
    const rowNo = i + 2; // header is row 1
    const p: Record<string, any> = {};
    for (const [header, value] of Object.entries(raw)) {
      const col = byHeader.get(norm(header));
      if (!col || col.exportOnly) continue;
      const text = cleanCvValue(cellText(value));
      if (!text) continue;
      if (col.type === 'year') { const y = yearOf(text); if (y) p[col.field] = y; }
      else p[col.field] = text;
    }
    if (Object.keys(p).length === 0) return; // blank row
    const requiredLabel = def.columns.find((c) => c.field === def.required)!.label;
    if (!p[def.required]) { plan.skipped.push({ row: rowNo, reason: `${requiredLabel} is missing` }); return; }
    if (def.id === 'svc' && !p.from_to && !p.description) { plan.skipped.push({ row: rowNo, reason: 'Needs a Year / Period or a Description' }); return; }
    if (def.id === 'ic') {
      const type = HISTORICAL_TYPES.find((t) => norm(t) === norm(p.historical_reporting_type));
      if (type) p.historical_reporting_type = type; else delete p.historical_reporting_type;
      const portfolio = normalizePortfolio(p.scholarship_portfolio);
      if (portfolio) p.scholarship_portfolio = portfolio; else delete p.scholarship_portfolio;
    }
    const key = rowKey(def, p);
    const doi = def.id === 'ic' ? normDoi(p.doi) : '';
    if (seen.has(key) || (doi && seenDoi.has(doi))) { plan.alreadySaved++; return; }
    seen.add(key); if (doi) seenDoi.add(doi);
    plan.add.push({ ...p, ...(def.defaults || {}) });
  });
  return plan;
}
