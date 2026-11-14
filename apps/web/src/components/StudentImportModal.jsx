import React, { useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Download, Upload, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { importStudentsCsv } from '@/lib/students';
import { parseCsv } from '@/lib/csv';
import {
  STUDENT_CSV_TEMPLATE,
  validateStudentRows,
} from '@/lib/studentImport';
import { toast } from 'sonner';

const SAMPLE = `Name,Admission No,LIN,Sex,Date of Birth,Admission Date,Guardian,Guardian Email,Phone,Enrollment Status
Aisha Nakato,P4-021,LIN-0001,Female,2016-05-12,2025-01-15,Mary Nakato,mary@example.com,0700 111 222,active
Brian Okello,P4-022,LIN-0002,Male,2015-11-03,2025-01-15,Peter Okello,peter@example.com,0777 333 444,active`;

const downloadTemplate = () => {
  const blob = new Blob([STUDENT_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'syllaTrack-student-import-template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const StudentImportModal = ({ open, onClose, onImported, classLevel }) => {
  const { schoolId } = useAuth();
  const [csv, setCsv] = useState('');
  const [saving, setSaving] = useState(false);

  const validation = useMemo(() => {
    if (!csv.trim()) return { rows: [], valid: [], invalid: [] };
    return validateStudentRows(parseCsv(csv));
  }, [csv]);

  const readFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('CSV is too large (maximum 2 MB).');
      return;
    }
    setCsv(await file.text());
  };

  const submit = async () => {
    if (validation.valid.length === 0) {
      toast.error('There are no valid rows to import.');
      return;
    }

    setSaving(true);
    try {
      const result = await importStudentsCsv({
        schoolId,
        classLevel,
        rows: validation.valid.map((entry) => entry.row),
      });
      toast.success(
        `Imported ${result.created} student${result.created === 1 ? '' : 's'}` +
          (result.skipped
            ? `, skipped ${result.skipped} existing duplicate${result.skipped === 1 ? '' : 's'}`
            : '') +
          (result.failed ? `, ${result.failed} failed` : '') +
          (validation.invalid.length
            ? `, ${validation.invalid.length} invalid row${validation.invalid.length === 1 ? '' : 's'} not imported`
            : '')
      );
      setCsv('');
      onImported?.();
      onClose();
    } catch (error) {
      console.error('Failed to import students:', error);
      toast.error('Failed to import students');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="bg-card border-border sm:max-w-[820px] max-h-[92vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Bulk upload learners into {classLevel}</DialogTitle>
          <DialogDescription>
            Upload a CSV with one learner per row. Required: <strong>Name</strong>. Optional:
            admission number, LIN, sex, date of birth, admission date, guardian, guardian
            email, phone and enrollment status. Duplicate admission numbers are skipped.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>
              <Download className="w-3.5 h-3.5 mr-1.5" /> Download template
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setCsv(SAMPLE)}>
              Use sample rows
            </Button>
            <label className="inline-flex">
              <input type="file" accept=".csv,text/csv" className="hidden" onChange={readFile} />
              <span className="inline-flex items-center h-8 px-3 rounded-md border border-border bg-background text-xs font-medium cursor-pointer hover:bg-muted">
                <Upload className="w-3.5 h-3.5 mr-1.5" /> Upload CSV
              </span>
            </label>
            {validation.rows.length > 0 && (
              <span className="text-xs text-muted-foreground">
                {validation.rows.length} row{validation.rows.length === 1 ? '' : 's'} ·{' '}
                <span className="text-success">{validation.valid.length} valid</span>
                {validation.invalid.length > 0 && (
                  <span className="text-critical"> · {validation.invalid.length} with errors</span>
                )}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="student-csv">CSV data</Label>
            <Textarea
              id="student-csv"
              value={csv}
              onChange={(event) => setCsv(event.target.value)}
              rows={7}
              className="bg-background font-mono text-xs"
              placeholder={SAMPLE}
            />
          </div>

          {validation.rows.length > 0 && (
            <div className="max-h-64 overflow-y-auto rounded-lg border border-border bg-background">
              <table className="w-full text-xs">
                <thead className="bg-muted/30 text-left text-muted-foreground sticky top-0">
                  <tr>
                    <th className="px-3 py-2 font-medium">#</th>
                    <th className="px-3 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">Admission</th>
                    <th className="px-3 py-2 font-medium">Sex</th>
                    <th className="px-3 py-2 font-medium">DOB</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Check</th>
                  </tr>
                </thead>
                <tbody>
                  {validation.rows.map((entry) => (
                    <tr key={entry.index} className="border-t border-border">
                      <td className="px-3 py-1.5 text-muted-foreground">{entry.index + 1}</td>
                      <td className="px-3 py-1.5">{entry.row.name || '—'}</td>
                      <td className="px-3 py-1.5 text-muted-foreground">{entry.row.admission_no || '—'}</td>
                      <td className="px-3 py-1.5 text-muted-foreground">{entry.row.sex || '—'}</td>
                      <td className="px-3 py-1.5 text-muted-foreground">{entry.row.date_of_birth || '—'}</td>
                      <td className="px-3 py-1.5 text-muted-foreground">{entry.row.enrollment_status}</td>
                      <td className="px-3 py-1.5">
                        {entry.valid ? (
                          <Badge className="bg-success/15 text-success border-success/25">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Valid
                          </Badge>
                        ) : (
                          <span className="inline-flex items-start gap-1 text-critical">
                            <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
                            {entry.errors.join('; ')}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {validation.invalid.length > 0 && (
            <p className="text-xs text-muted-foreground">
              Invalid rows are not imported. Fix the CSV and upload again, or import the valid
              rows now.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving || validation.valid.length === 0}>
            {saving
              ? 'Importing...'
              : `Import ${validation.valid.length || ''} valid row${validation.valid.length === 1 ? '' : 's'}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StudentImportModal;
