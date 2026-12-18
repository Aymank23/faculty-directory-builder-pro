# Architecture rules

- Canonical ICs (`canonical_ics` + `ic_authors`) are the only reporting source; every dashboard, Table 8.1 and export reads them via `src/lib/canonicalData.ts` and `src/lib/table81.ts`. Why: one calculation everywhere.
- Faculty create ICs only through the `submit_canonical_contribution` RPC; direct canonical inserts are admin-only. Why: duplicate checks, Under Review and audit are enforced server-side.
- Legacy `intellectual_contributions` writes sync to canonical via DB triggers (insert creates/links; update applies only safe, unreviewed, single-author changes and turns everything else into change requests). Why: no second source of truth and no silent overwrite of reviewed data.
- AE vs IC routing for CV items lives in `routeIcOrAe` in the parse-cv parser and follows the `classification_policies` crosswalk; ambiguous items go to review. Why: activities must not inflate IC totals.
- Evidence attachment is validated server-side in `attach_canonical_evidence` (path, type, size, existence). Why: client checks alone are bypassable.
- Faculty Directory year presentation and filter choices use `src/lib/facultyDirectory.ts`; unchanged degree dates retain their stored precision. Why: year-only editing must not silently erase original dates.
- Keep auth context identity and its hook in `src/contexts/authState.ts`, separate from the refreshable provider. Why: preview updates must not disconnect consumers from their provider.
- FT/PT dropdowns use `ftPtStatuses` (stored values Full-Time/Part-Time/Adjunct, short labels) and read stored values through `ftPtFormValue`. Why: the database trigger rewrites FT/PT, so mismatched option values make saved statuses look empty.
- Per-instructor IC counts come from `instructorIcCounts` in `src/lib/instructorIcs.ts` (confirmed author links only; points use Table 8.1 eligibility). Why: instructor totals must reconcile with Table 8.1.
- Admin/HoD CV imports reuse the Upload CV page with `?faculty=<faculty_id>`; non-faculty users never claim or create a profile there. Why: one CV pipeline, and imports land on the chosen faculty member.
- Manual faculty creation reuses the Directory profile dialog and existing database insert policies, without creating a login; invalidate reporting queries after saving. Why: one set of fields and newly added faculty appear in all views.
- Discipline labels in reports and dashboard filters go through `normalizeDiscipline` (`disciplineLabel` in `src/lib/table81.ts` for Table 8.1). Why: legacy stored codes must not appear as separate disciplines.
- Faculty Directory Excel export/import of profile fields goes through `src/lib/facultyProfileSheet.ts` (`planFacultyImport` previews before any write; match by Employee ID then email; blank cells never overwrite). Why: one column map for both directions and no silent data loss.
- Per-faculty section export/import goes through `src/lib/facultySectionSheets.ts` (plan, pure) and `src/lib/facultySectionData.ts` (reads/writes); imported ICs are created only via `submit_canonical_contribution`, and imports never update saved rows. Why: one column map per section and no bypass of duplicate checks or review.
