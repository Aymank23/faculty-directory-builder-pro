import { describe, it, expect } from 'vitest';
import { instructorIcCounts } from '@/lib/instructorIcs';

const verified = { verification_status: 'verified', eligibility: 'include', historical_reporting_type: 'Peer-Reviewed Journals', scholarship_portfolio: 'Basic / Discovery' };

describe('IC counts per instructor', () => {
  const ics = [
    { id: 'a', ...verified },
    { id: 'b', verification_status: 'under_review', eligibility: 'conditional', historical_reporting_type: 'Needs Review' },
    { id: 'c', ...verified, archived_at: '2026-11-20' },
  ] as any;
  const authors = [
    { canonical_ic_id: 'a', faculty_id: 'f1', link_status: 'confirmed' },
    { canonical_ic_id: 'a', faculty_id: 'f2', link_status: 'confirmed' },
    { canonical_ic_id: 'b', faculty_id: 'f1', link_status: 'confirmed' },
    { canonical_ic_id: 'b', faculty_id: 'f3', link_status: 'proposed' },
    { canonical_ic_id: 'c', faculty_id: 'f1', link_status: 'confirmed' },
  ] as any;
  const m = instructorIcCounts(ics, authors);

  it('counts every publication an instructor is a confirmed author on, but not archived ones', () => {
    expect(m.get('f1')).toMatchObject({ total: 2, verified: 1, underReview: 1, qualifying: 1 });
  });
  it('splits a shared verified publication between its confirmed AKSOB authors', () => {
    expect(m.get('f1')!.points).toBe(0.5);
    expect(m.get('f2')!.points).toBe(0.5);
  });
  it('a suggested co-author is shown separately and gets no count or points', () => {
    expect(m.get('f3')).toMatchObject({ total: 0, suggested: 1, points: 0 });
  });
});
