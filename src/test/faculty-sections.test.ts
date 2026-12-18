import { describe, expect, it } from 'vitest';
import { SHEETS, SECTIONS, matchSheet, planSheetImport, sheetAoa } from '@/lib/facultySectionSheets';

const sheet = (id: string) => SHEETS.find((d) => d.id === id)!;
const toRows = (aoa: (string | number)[][]) => aoa.slice(1).map((r) => Object.fromEntries(aoa[0].map((h, i) => [h, r[i]])));

describe('per-faculty section export / import', () => {
  it('offers the six requested sections', () => {
    expect(SECTIONS.map((s) => s.label)).toEqual(['IC', 'AE', 'PE', 'Services', 'Education / Degrees', 'Other Evidence']);
    for (const s of SECTIONS) expect(SHEETS.some((d) => d.section === s.key)).toBe(true);
  });

  it('recognises exported sheet names and common spellings', () => {
    for (const d of SHEETS) expect(matchSheet(d.sheet)?.id).toBe(d.id);
    expect(matchSheet('Education / Degrees')?.id).toBe('edu');
    expect(matchSheet('academic engagement')?.id).toBe('ae');
    expect(matchSheet('Sheet1')).toBeNull();
  });

  it('exports an empty section as a header-only template', () => {
    expect(sheetAoa(sheet('edu'), [])).toEqual([['Degree', 'Field', 'Institution', 'Year']]);
  });

  it('skips every row of a re-imported export (saved entries are never changed)', () => {
    const saved = [
      { committee_role: 'Curriculum Committee', level: 'School', from_to: null, year: 2021, description: 'Member' },
      { committee_role: 'Senate', level: 'University', from_to: '2019-2022', year: 2019, description: null },
    ];
    const plan = planSheetImport(sheet('svc'), toRows(sheetAoa(sheet('svc'), saved)), saved);
    expect(plan.add).toEqual([]);
    expect(plan.alreadySaved).toBe(2);
  });

  it('adds only new rows and never the same row twice', () => {
    const saved = [{ degree_certification: 'PhD', field_area: 'Finance', institution: 'LAU', year: 2010 }];
    const plan = planSheetImport(sheet('edu'), [
      { Degree: 'phd', Field: 'Changed field', Institution: 'LAU', Year: 2010 },
      { Degree: 'MBA', Institution: 'AUB', Year: '2004' },
      { Degree: 'MBA', Institution: 'AUB', Year: 2004 },
      { Field: 'No degree' },
      { Degree: '', Institution: '' },
    ], saved);
    expect(plan.alreadySaved).toBe(2);
    expect(plan.add).toEqual([{ degree_certification: 'MBA', institution: 'AUB', year: 2004 }]);
    expect(plan.skipped).toEqual([{ row: 5, reason: 'Degree is missing' }]);
  });

  it('files imported AE rows as academic engagement, never as ICs', () => {
    const plan = planSheetImport(sheet('ae'), [{ Activity: 'Reviewer, Journal of Finance', Year: 2023 }], []);
    expect(plan.add[0]).toMatchObject({ title: 'Reviewer, Journal of Finance', year: 2023, record_class: 'academic_engagement', ic_reporting_type: 'Not Applicable' });
  });

  it('treats an IC with the same DOI or the same title and year as already saved', () => {
    const saved = [{ title: 'Bank Risk in Lebanon', year: 2020, doi: '10.1000/abc' }];
    const plan = planSheetImport(sheet('ic'), [
      { Title: 'A different title', Year: 2020, DOI: 'https://doi.org/10.1000/ABC' },
      { Title: 'Bank risk in Lebanon.', Year: 2020 },
      { Title: 'Bank Risk in Lebanon', Year: 2021 },
    ], saved);
    expect(plan.alreadySaved).toBe(2);
    expect(plan.add.map((r) => r.year)).toEqual([2021]);
  });

  it('keeps only approved IC reporting types and ignores the status column', () => {
    const plan = planSheetImport(sheet('ic'), [
      { Title: 'Paper one about markets', 'AKSOB Reporting Type': 'peer-reviewed journals', 'Scholarship Portfolio': 'Basic', 'Verification Status': 'Verified' },
      { Title: 'Paper two about markets', 'AKSOB Reporting Type': 'Made up type' },
    ], []);
    expect(plan.add[0]).toEqual({ title: 'Paper one about markets', historical_reporting_type: 'Peer-Reviewed Journals', scholarship_portfolio: 'Basic / Discovery' });
    expect(plan.add[1]).toEqual({ title: 'Paper two about markets' });
  });

  it('skips a service row with nothing but a role', () => {
    const plan = planSheetImport(sheet('svc'), [{ 'Committee / Role': 'Chair' }], []);
    expect(plan.add).toEqual([]);
    expect(plan.skipped[0].row).toBe(2);
  });
});
