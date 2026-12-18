import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';
import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { SECTIONS, SHEETS, matchSheet, planSheetImport, sheetAoa, type SectionKey, type SheetImportPlan } from '@/lib/facultySectionSheets';
import { applySheetImport, fetchFacultySectionRows } from '@/lib/facultySectionData';

type Picked = Record<SectionKey, boolean>;
const pick = (on: (k: SectionKey) => boolean) => Object.fromEntries(SECTIONS.map((s) => [s.key, on(s.key)])) as Picked;
const sheetsOf = (k: SectionKey) => SHEETS.filter((d) => d.section === k);

/** Export / Import of one faculty member's dashboard sections, with a checkbox per section. */
export default function FacultyDataTransfer({ profile }: { profile: any }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const fid = profile.faculty_id as string;
  const canImportIcs = user?.role === 'admin'; // publications are created through the admin/owner-only submission check
  const fileRef = useRef<HTMLInputElement>(null);

  const [exportOpen, setExportOpen] = useState(false);
  const [exportPick, setExportPick] = useState<Picked>(pick(() => true));
  const [importOpen, setImportOpen] = useState(false);
  const [importPick, setImportPick] = useState<Picked>(pick(() => false));
  const [plans, setPlans] = useState<SheetImportPlan[] | null>(null);
  const [fileName, setFileName] = useState('');
  const [unknownSheets, setUnknownSheets] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const saved = useQuery({ queryKey: ['faculty-section-rows', fid], queryFn: () => fetchFacultySectionRows(fid), enabled: exportOpen });
  const count = (k: SectionKey) => sheetsOf(k).reduce((n, d) => n + (saved.data?.[d.id]?.length ?? 0), 0);

  const doExport = () => {
    if (!saved.data) return;
    const wb = XLSX.utils.book_new();
    for (const d of SHEETS) if (exportPick[d.section]) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sheetAoa(d, saved.data[d.id] || [])), d.sheet);
    const name = [profile.first_name, profile.last_name, profile.employee_id].filter(Boolean).join('_').replace(/[^A-Za-z0-9_-]+/g, '_');
    XLSX.writeFile(wb, `${name || 'Faculty'}_Data_${new Date().toISOString().slice(0, 10)}.xlsx`);
    setExportOpen(false);
  };

  const resetImport = () => { setPlans(null); setFileName(''); setUnknownSheets([]); if (fileRef.current) fileRef.current.value = ''; };

  const onFile = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });
      const existing = await fetchFacultySectionRows(fid);
      const next: SheetImportPlan[] = []; const unknown: string[] = [];
      for (const sheetName of wb.SheetNames) {
        const def = matchSheet(sheetName);
        if (!def || next.some((p) => p.def.id === def.id)) { unknown.push(sheetName); continue; }
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName], { defval: '' });
        next.push(planSheetImport(def, rows, existing[def.id] || []));
      }
      setPlans(next); setUnknownSheets(unknown); setFileName(file.name);
      setImportPick(pick((k) => (k !== 'ic' || canImportIcs) && next.some((p) => p.def.section === k && p.add.length > 0)));
    } catch (e: any) {
      toast.error('Could not read this file: ' + (e?.message || 'unknown error'));
      resetImport();
    } finally { setBusy(false); }
  };

  const chosen = (plans || []).filter((p) => importPick[p.def.section] && p.add.length > 0);
  const toAdd = chosen.reduce((n, p) => n + p.add.length, 0);

  const doImport = async () => {
    setBusy(true);
    try {
      const results = [];
      for (const p of chosen) results.push(await applySheetImport(p, fid));
      const added = results.reduce((n, r) => n + r.added, 0);
      const linked = results.reduce((n, r) => n + r.linked, 0);
      const failed = results.filter((r) => r.failed > 0);
      const notAdded = results.reduce((n, r) => n + r.notAdded, 0);
      if (added || linked) {
        await supabase.from('audit_log').insert({
          user_id: user!.id, action: 'faculty_sections_imported', target_table: 'faculty_profiles', target_record: fid,
          details: { file: fileName, results },
        });
      }
      await qc.invalidateQueries();
      const parts = [`${added} added`];
      if (linked) parts.push(`${linked} linked to a publication already in the school records (awaiting confirmation)`);
      if (notAdded) parts.push(`${notAdded} not added because the publication is archived or was already linked to this faculty member`);
      if (failed.length) toast.error(`${parts.join(', ')}. Not saved: ${failed.map((r) => `${r.failed} in ${r.sheet} (${r.error})`).join('; ')}`);
      else toast.success(`Import finished: ${parts.join(', ')}.`);
      setImportOpen(false); resetImport();
    } finally { setBusy(false); }
  };

  const sectionBox = (id: string, k: SectionKey, label: string, checked: boolean, onChange: (v: boolean) => void, disabled: boolean, detail: React.ReactNode) => (
    <div key={k} className="flex items-start gap-3 rounded-md border p-3">
      <Checkbox id={id} checked={checked} disabled={disabled} onCheckedChange={(v) => onChange(v === true)} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="text-sm font-medium cursor-pointer">{label}</label>
        <div className="text-xs text-muted-foreground">{detail}</div>
      </div>
    </div>
  );

  const allExport = SECTIONS.every((s) => exportPick[s.key]);

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setExportOpen(true)}><Download className="h-4 w-4 mr-2" /> Export Data</Button>
      <Button size="sm" variant="outline" onClick={() => { resetImport(); setImportOpen(true); }}><Upload className="h-4 w-4 mr-2" /> Import Data</Button>

      <Dialog open={exportOpen} onOpenChange={setExportOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">Export data</DialogTitle>
            <DialogDescription>Choose the sections to download for {profile.first_name} {profile.last_name}. Each section becomes its own sheet in one Excel file.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div className="flex items-center gap-3 px-3">
              <Checkbox id="export-all" checked={allExport} onCheckedChange={(v) => setExportPick(pick(() => v === true))} />
              <label htmlFor="export-all" className="text-sm cursor-pointer">Select all</label>
            </div>
            {SECTIONS.map((s) => sectionBox(`export-${s.key}`, s.key, s.label, exportPick[s.key], (v) => setExportPick({ ...exportPick, [s.key]: v }), false,
              saved.isLoading ? 'Loading…' : saved.isError ? '' : `${count(s.key)} ${count(s.key) === 1 ? 'entry' : 'entries'}`))}
            {saved.isError && <p className="text-sm text-destructive">The saved entries could not be loaded. Close this window and try again.</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExportOpen(false)}>Cancel</Button>
            <Button onClick={doExport} disabled={!saved.data || !SECTIONS.some((s) => exportPick[s.key])}><Download className="h-4 w-4 mr-2" /> Download Excel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={(o) => { if (!busy) setImportOpen(o); }}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">Import data</DialogTitle>
            <DialogDescription>
              Upload an Excel file with one sheet per section — the file from Export Data is the template. Only new entries are added for {profile.first_name} {profile.last_name}; entries already saved are never changed.
            </DialogDescription>
          </DialogHeader>
          <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" data-testid="faculty-sections-file" onChange={(e) => onFile(e.target.files?.[0])} />
          {!plans ? (
            <Button variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4 mr-2" /> {busy ? 'Reading file…' : 'Choose Excel file'}</Button>
          ) : (
            <div className="space-y-2">
              <p className="text-sm">File: <span className="font-medium">{fileName}</span></p>
              {plans.length === 0 && <p className="text-sm text-destructive">No section sheets were found. Sheet names must match the exported file (IC, AE, PE, Services, Education - Degrees, Other Evidence).</p>}
              {SECTIONS.map((s) => {
                const mine = plans.filter((p) => p.def.section === s.key);
                if (!mine.length) return null;
                const adds = mine.reduce((n, p) => n + p.add.length, 0);
                const blocked = s.key === 'ic' && !canImportIcs;
                return sectionBox(`import-${s.key}`, s.key, s.label, importPick[s.key], (v) => setImportPick({ ...importPick, [s.key]: v }), busy || blocked || adds === 0, (
                  <>
                    {mine.map((p) => (
                      <p key={p.def.id}>
                        {mine.length > 1 ? `${p.def.sheet}: ` : ''}{p.add.length} new · {p.alreadySaved} already saved{p.skipped.length ? ` · ${p.skipped.length} skipped` : ''}
                        {p.skipped.length > 0 && <span className="block">Skipped: {p.skipped.slice(0, 5).map((k) => `row ${k.row} (${k.reason})`).join(', ')}{p.skipped.length > 5 ? '…' : ''}</span>}
                      </p>
                    ))}
                    {blocked && <p>Only an administrator can import publications.</p>}
                    {s.key === 'ic' && !blocked && adds > 0 && <p>New publications are saved as Under Review.</p>}
                  </>
                ));
              })}
              {unknownSheets.length > 0 && <p className="text-xs text-muted-foreground">Ignored sheets: {unknownSheets.join(', ')}</p>}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setImportOpen(false)}>Cancel</Button>
            {plans && <Button variant="outline" disabled={busy} onClick={resetImport}>Choose another file</Button>}
            <Button onClick={doImport} disabled={busy || toAdd === 0}>{busy && plans ? 'Importing…' : `Import ${toAdd} ${toAdd === 1 ? 'entry' : 'entries'}`}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
