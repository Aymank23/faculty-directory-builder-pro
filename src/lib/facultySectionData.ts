// Reads and writes for the per-faculty section export / import (planning lives in facultySectionSheets.ts).
import { supabase } from '@/lib/supabase';
import { repairQualification } from '@/lib/qualifications';
import { repairService } from '@/lib/services';
import { repairEngagement } from '@/lib/engagements';
import { cleanCvValue } from '@/lib/cvNoise';
import { fetchFacultyCanonical } from '@/lib/canonicalData';
import { submitCanonicalContribution, friendlyWriteError } from '@/lib/canonicalWrite';
import type { SheetImportPlan } from '@/lib/facultySectionSheets';

const TABLE: Record<string, string> = {
  ae: 'intellectual_contributions', pe: 'professional_engagements', px: 'professional_experience',
  svc: 'service_contributions', edu: 'academic_qualifications', other: 'awards_recognition',
};

async function all(table: string, facultyId: string, filter?: [string, string]) {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    let q = supabase.from(table as any).select('*').eq('faculty_id', facultyId);
    if (filter) q = q.eq(filter[0], filter[1]);
    const { data, error } = await q.order('created_at', { ascending: false }).range(from, from + 999);
    if (error) throw error;
    out.push(...(data || []));
    if ((data || []).length < 1000) break;
  }
  return out;
}

const clean = (row: any, fields: string[]) => ({ ...row, ...Object.fromEntries(fields.map((f) => [f, cleanCvValue(row[f])])) });

/** Saved entries of one faculty member, keyed by sheet id, as the dashboard tabs show them. */
export async function fetchFacultySectionRows(facultyId: string): Promise<Record<string, any[]>> {
  const [canonical, ae, pe, px, svc, edu, other] = await Promise.all([
    fetchFacultyCanonical(facultyId),
    all(TABLE.ae, facultyId, ['record_class', 'academic_engagement']),
    all(TABLE.pe, facultyId), all(TABLE.px, facultyId), all(TABLE.svc, facultyId), all(TABLE.edu, facultyId), all(TABLE.other, facultyId),
  ]);
  const byYear = (a: any, b: any) => (b.year || 0) - (a.year || 0);
  return {
    ic: canonical.ics,
    ae: ae.sort(byYear),
    pe: pe.map((r) => ({ ...r, ...repairEngagement(r) })),
    px: px.map((r) => clean(r, ['position_title', 'organization', 'period', 'key_responsibilities'])),
    svc: svc.map((r) => ({ ...r, ...repairService(r) })),
    edu: edu.map((r) => ({ ...r, ...repairQualification(r) })).sort(byYear),
    other: other.map((r) => clean(r, ['award', 'award_name', 'institution_organization'])).sort(byYear),
  };
}

export interface SheetImportResult { id: string; sheet: string; added: number; linked: number; notAdded: number; failed: number; error?: string }

/** Save the new entries of one planned sheet. ICs go one by one through the shared submission check. */
export async function applySheetImport(plan: SheetImportPlan, facultyId: string): Promise<SheetImportResult> {
  const res: SheetImportResult = { id: plan.def.id, sheet: plan.def.sheet, added: 0, linked: 0, notAdded: 0, failed: 0 };
  if (!plan.add.length) return res;

  if (plan.def.id !== 'ic') {
    for (let i = 0; i < plan.add.length; i += 200) {
      const chunk = plan.add.slice(i, i + 200).map((r) => ({ ...r, faculty_id: facultyId }));
      const { error } = await supabase.from(TABLE[plan.def.id] as any).insert(chunk as any);
      if (error) { res.failed += plan.add.length - i; res.error = error.message; break; }
      res.added += chunk.length;
    }
    return res;
  }

  for (const row of plan.add) {
    const payload = { ...row, year: row.year ? String(row.year) : '', original_cv_item_type: 'Spreadsheet import', source: 'faculty_section_import' };
    try {
      await submitCanonicalContribution({ facultyId, payload });
      res.added++;
    } catch (e: any) {
      // The school already holds this publication (e.g. entered by a co-author): link this
      // faculty member to it instead of creating a second copy. The link awaits confirmation.
      const dup = String(e?.message || '').match(/(?:DUPLICATE_DOI|POSSIBLE_DUPLICATE)[^(]*\(([0-9a-f-]{36})\)/i);
      if (!dup) { res.failed++; res.error = friendlyWriteError(e); continue; }
      // An archived publication, or one this member is already linked to (e.g. a declined link),
      // would gain nothing visible from a new link: leave it alone and say so.
      const [{ data: pub }, { data: link }] = await Promise.all([
        supabase.from('canonical_ics').select('archived_at').eq('id', dup[1]).maybeSingle(),
        supabase.from('ic_authors').select('id').eq('canonical_ic_id', dup[1]).eq('faculty_id', facultyId).limit(1),
      ]);
      if (!pub || pub.archived_at || (link || []).length) { res.notAdded++; continue; }
      try { await submitCanonicalContribution({ facultyId, payload, linkTo: dup[1] }); res.linked++; }
      catch (e2) { res.failed++; res.error = friendlyWriteError(e2); }
    }
  }
  return res;
}
