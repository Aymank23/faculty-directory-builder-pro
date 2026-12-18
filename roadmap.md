# Roadmap — AKSOB Dashboard V2 (Rev. 2 baseline, pilot only)

## Dashboard adjustments — 11 Dec 2026
- [x] Add HOM & MKT and ACC & MGT as single AACSB discipline options.

## Dashboard adjustments — 2 Dec 2026
- [x] Add manual faculty creation using the Directory profile form; all 50 regression tests pass.
- [ ] Verify manual creation while signed in as admin — blocked: temporary auth user has no app account; no role-grant tool is available.
- [x] Show IC counts per instructor (total, verified, under review, school points) on the Master Dashboard, with sorting and Excel export.
- [x] Add BE and MSc to the Highest Degree dropdown.
- [x] Let admins and HoDs import a CV for a faculty member from that member's profile.

## Dashboard adjustments — 1 Dec 2026
- [x] Rename AACSB discipline HTM to HOM while continuing to recognize existing HTM values.
- [x] Add the eight requested AACSB discipline combinations.
- [x] Add the four requested multi-campus choices.
- [x] Run focused regression tests and verify the directory editor while signed in.

## Dashboard adjustments — 30 Nov 2026
- [x] Display and edit highest degree dates as YYYY in Faculty Directory.
- [x] Remove Part Timer from Faculty Directory filter choices without deleting records.
- [x] Add Edited Scholarly Book to the historical reporting type dropdown (existing Table 8.1 mappings unchanged).
- [x] Run focused regression tests — 13 passed; preview build OK.
- [ ] Signed-in click-through — blocked: no app account matches the requesting user's session.

## Earlier work
- [x] Backups 2026-09-05, pilot reconciliation v2, CV archive, 8-section remediation

## V2 — authorised 28 Sep 2026 (HARD STOP after Phase 5)
- [x] Decision Register: D-1/D-2 provisional, D-3..D-7 approved
- [x] Phase 1a — Fresh backup + baseline counts (/mnt/documents/db-backup-2026-09-28-pre-v2)
- [x] Phase 1b — Additive schema: canonical_ics, ic_authors, legacy_ic_link, activity_outputs, canonical_ic_change_requests, activity_type, evidence_category, policy table
- [x] Phase 2 — Shared logic: crosswalk, derived Table 8.1 type, eligibility, points, aggregation + unit tests
- [x] Phase 3 — Faculty Dashboard (7 tabs) on faculty, admin and HoD profile pages
- [x] Phase 4a — Master Dashboard (3 tabs), Table 8.1 drill-downs, Table 8.1 Excel
- [x] Phase 4b — Admin review panel for shared-IC change requests + canonical records in Verification Queue
- [x] Phase 4c — Tighten sharing/confirmation access rules (proposed author links, change-request review)
- [x] Phase 5a — Pilot canonicalisation (4 faculty): 69 ICs, 0 conflicts, all Under Review
- [x] Phase 5b — DB permission tests (23), Admin + Faculty click-through, readiness report
- [ ] HoD click-through in the app — blocked: no HoD accounts exist (tested at database level only)
- [ ] Add Contribution / My Repository still write old records — needs your go-ahead (Phase 6 scope)
- [ ] Pilot title/outlet clean-up before genuine verification — needs reviewer
- [x] D-8 — fractional discipline allocation (approved provisional)
- [x] Phase 6 — school-wide canonicalisation (approved 12 Nov 2026): 1,505 legacy ICs linked, all new records Under Review

## Faculty Directory — 15 Dec 2026
- [x] Add three practice ranks to Academic Rank.
- [x] Export / Import of Edit Profile fields (Excel) with preview before saving; tests pass.
- [ ] Signed-in click-through of Export/Import — not done: no admin sign-in available this turn.

## Faculty member page — 18 Dec 2026
- [x] Export Data / Import Data on the faculty member page (Master Dashboard → Faculty & ICs → faculty member), with a checkbox per section: IC, AE, PE, Services, Education / Degrees, Other Evidence.
- [x] Import only adds new entries; entries already saved are skipped (owner's choice, 18 Dec).
- [ ] Signed-in click-through with a real file — see status below.
