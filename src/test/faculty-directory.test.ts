import { describe, expect, it } from 'vitest';
import { degreeYear, degreeDateForSave, directoryFtPtOptions, ftPtFormValue, newFacultyValidation } from '@/lib/facultyDirectory';
import { campuses, disciplines, ftPtStatuses, highestDegrees } from '@/lib/constants';
import { normalizeDiscipline } from '@/lib/normalize';
import { CANONICAL_DISCIPLINES } from '@/lib/disciplines';

describe('Faculty Directory adjustments', () => {
  it('requires both names for a new faculty profile', () => {
    expect(newFacultyValidation({ first_name: ' ', last_name: 'Abboud' })).not.toBeNull();
    expect(newFacultyValidation({ first_name: 'Elsa', last_name: '' })).not.toBeNull();
    expect(newFacultyValidation({ first_name: 'Elsa', last_name: 'Abboud' })).toBeNull();
  });
  it('validates optional email and four-digit degree year on creation', () => {
    const names = { first_name: 'Elsa', last_name: 'Abboud' };
    expect(newFacultyValidation({ ...names, email: 'invalid' })).not.toBeNull();
    expect(newFacultyValidation({ ...names, highest_degree_date: '20' })).not.toBeNull();
    expect(newFacultyValidation({ ...names, email: 'elsa@example.com', highest_degree_date: '2007' })).toBeNull();
  });
  it('offers SUP as a standalone AACSB discipline', () => {
    expect(disciplines).toContain('SUP');
    expect(CANONICAL_DISCIPLINES).toContain('SUP');
    expect(normalizeDiscipline('SUP')).toBe('SUP');
  });

  it('offers every requested highest degree option once', () => {
    expect(highestDegrees).toEqual(expect.arrayContaining([
      'BT', 'EMA', 'EMBA', 'JID', 'LLM', 'MD', 'MSA', 'MMB', 'MPA', 'PDBP', 'SJD', 'MSE', 'BE', 'MSc',
    ]));
    expect(highestDegrees.filter(degree => degree === 'MD')).toHaveLength(1);
  });

  it('removes Other from the highest degree options', () => {
    expect(highestDegrees).not.toContain('Other');
  });

  it('shows highest degree dates as YYYY', () => {
    expect(degreeYear('2007-06-15')).toBe('2007');
    expect(degreeYear('06/15/2007')).toBe('2007');
    expect(degreeYear('2007')).toBe('2007');
    expect(degreeYear(null)).toBe('');
  });

  it('saves changed years without inventing dates and preserves unchanged dates', () => {
    expect(degreeDateForSave('2008', '2007-06-15')).toBe('2008');
    expect(degreeDateForSave('2007', '2007-06-15')).toBe('2007-06-15');
    expect(degreeDateForSave('', '2007-06-15')).toBeNull();
  });

  it('removes Part Timer from filters but retains Part-Time', () => {
    expect(directoryFtPtOptions(['Adjunct', 'Full-Time', 'Part timer', 'Part Timer', 'Part-Time']))
      .toEqual(['Adjunct', 'Full-Time', 'Part-Time']);
  });

  it('uses HOM and recognizes existing HTM discipline values', () => {
    expect(disciplines).toContain('HOM');
    expect(disciplines).not.toContain('HTM');
    expect(normalizeDiscipline('HTM')).toBe('HOM');
  });

  it('offers all eight requested discipline combinations', () => {
    expect(disciplines).toEqual(expect.arrayContaining([
      'FIN & MGT', 'ITM & SUP', 'MGT & SUP', 'MGT & MKT & SUP',
      'MGT & MKT', 'ACC & SUP', 'ECO & FIN', 'ITM & MGT & SUP',
    ]));
  });

  it('offers MGT & HOM as one discipline option', () => {
    expect(disciplines).toContain('MGT & HOM');
    expect(normalizeDiscipline('MGT & HOM')).toBe('MGT & HOM');
  });

  it('offers HOM & MKT and ACC & MGT as single discipline options', () => {
    expect(disciplines).toEqual(expect.arrayContaining(['HOM & MKT', 'ACC & MGT']));
    expect(CANONICAL_DISCIPLINES).toEqual(expect.arrayContaining(['HOM & MKT', 'ACC & MGT']));
    expect(normalizeDiscipline('HOM & MKT')).toBe('HOM & MKT');
    expect(normalizeDiscipline('ACC & MGT')).toBe('ACC & MGT');
  });

  it('offers all four requested campus combinations', () => {
    expect(campuses).toEqual(expect.arrayContaining([
      'Beirut & Byblos', 'Beirut & Online', 'Byblos & Online', 'Beirut & Byblos & Online',
    ]));
  });

  it('shows a saved FT, PT or Adjunct status again when the record is reopened', () => {
    // The database stores FT as Full-Time and PT as Part-Time.
    expect(ftPtFormValue('Full-Time')).toBe('Full-Time');
    expect(ftPtFormValue('FT')).toBe('Full-Time');
    expect(ftPtFormValue('Part-Time')).toBe('Part-Time');
    expect(ftPtFormValue('PT')).toBe('Part-Time');
    expect(ftPtFormValue('Adjunct')).toBe('Adjunct');
    const values = ftPtStatuses.map((s) => s.value);
    for (const stored of ['Full-Time', 'Part-Time', 'Adjunct']) expect(values).toContain(ftPtFormValue(stored));
    expect(ftPtStatuses.map((s) => s.label)).toEqual(['FT', 'PT', 'Adjunct']);
  });
});
