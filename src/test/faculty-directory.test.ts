import { describe, expect, it } from 'vitest';
import { degreeYear, degreeDateForSave, directoryFtPtOptions } from '@/lib/facultyDirectory';

describe('Faculty Directory adjustments', () => {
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
});