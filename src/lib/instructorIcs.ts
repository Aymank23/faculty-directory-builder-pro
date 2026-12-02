// Per-instructor IC counts for the Master Dashboard. Reads the same canonical ICs and
// author links as Table 8.1, so an instructor's points always add up to the school total.
import { confirmedAuthors, isTable81Eligible, type CanonicalIc, type IcAuthor } from '@/lib/table81';

export type InstructorIcCount = {
  /** Publications where the instructor is a confirmed AKSOB author (any review status). */
  total: number;
  verified: number;
  underReview: number;
  /** Publications in Table 8.1 (verified and eligible). */
  qualifying: number;
  /** School points: each qualifying publication splits 1.00 between its confirmed AKSOB authors. */
  points: number;
  /** Publications where the instructor is only a suggested co-author, awaiting confirmation. */
  suggested: number;
};

export const emptyInstructorCount = (): InstructorIcCount => ({ total: 0, verified: 0, underReview: 0, qualifying: 0, points: 0, suggested: 0 });

export function instructorIcCounts(ics: CanonicalIc[], authors: IcAuthor[]): Map<string, InstructorIcCount> {
  const out = new Map<string, InstructorIcCount>();
  const get = (id: string) => { let c = out.get(id); if (!c) { c = emptyInstructorCount(); out.set(id, c); } return c; };
  const byIc = new Map<string, IcAuthor[]>();
  authors.forEach((a) => { const l = byIc.get(a.canonical_ic_id); if (l) l.push(a); else byIc.set(a.canonical_ic_id, [a]); });
  for (const ic of ics) {
    if (ic.archived_at) continue;
    const links = byIc.get(ic.id) || [];
    const conf = confirmedAuthors(links, ic.id);
    const qualifies = isTable81Eligible(ic);
    for (const a of conf) {
      const c = get(a.faculty_id);
      c.total++;
      if (ic.verification_status === 'verified') c.verified++;
      else if (ic.verification_status !== 'excluded') c.underReview++;
      if (qualifies) { c.qualifying++; c.points += 1 / conf.length; }
    }
    links.filter((a) => a.link_status === 'proposed').forEach((a) => { get(a.faculty_id).suggested++; });
  }
  return out;
}
