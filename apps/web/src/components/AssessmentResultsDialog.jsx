import React, { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import { loadAssessmentResults, saveAssessmentResults } from '@/lib/students';
import { PASS_PERCENT, scorePercent } from '@/lib/studentStats';
import { toast } from 'sonner';

const AssessmentResultsDialog = ({ open, onClose, assessment, students, onSaved }) => {
  const { schoolId } = useAuth();
  const [rows, setRows] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !assessment?.id || !schoolId) return;

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const results = await loadAssessmentResults({
          schoolId,
          assessmentIds: [assessment.id],
        });
        if (cancelled) return;
        const nextRows = {};
        students.forEach((student) => {
          const result = results.find((entry) => entry.student_id === student.id);
          nextRows[student.id] = {
            score: result?.score ?? '',
            remarks: result?.remarks || '',
          };
        });
        setRows(nextRows);
      } catch (error) {
        console.error('Failed to load learner results:', error);
        toast.error('Failed to load learner results');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [open, assessment?.id, schoolId, students]);

  const maxScore = Number(assessment?.max_score) || 0;

  const stats = useMemo(() => {
    const entered = Object.values(rows)
      .map((row) => (row.score === '' ? null : Number(row.score)))
      .filter((value) => value !== null && Number.isFinite(value));

    if (entered.length === 0) {
      return { entered: 0, average: null, passed: 0, failed: 0 };
    }

    const percents = entered.map((score) => scorePercent(score, maxScore) ?? 0);
    const passed = percents.filter((percent) => percent >= PASS_PERCENT).length;
    return {
      entered: entered.length,
      average: Math.round((entered.reduce((sum, value) => sum + value, 0) / entered.length) * 10) / 10,
      passed,
      failed: entered.length - passed,
    };
  }, [rows, maxScore]);

  const updateRow = (studentId, patch) => {
    setRows((current) => ({
      ...current,
      [studentId]: { ...(current[studentId] || { score: '', remarks: '' }), ...patch },
    }));
  };

  const save = async () => {
    if (!assessment?.id || !schoolId) return;

    const invalid = Object.values(rows).find(
      (row) =>
        row.score !== '' &&
        (!Number.isFinite(Number(row.score)) || Number(row.score) < 0 || Number(row.score) > maxScore)
    );
    if (invalid) {
      toast.error(`Scores must be between 0 and ${maxScore}`);
      return;
    }

    setSaving(true);
    try {
      await saveAssessmentResults({
        schoolId,
        assessmentId: assessment.id,
        rows: students.map((student) => ({
          student_id: student.id,
          score: rows[student.id]?.score ?? '',
          remarks: rows[student.id]?.remarks || '',
        })),
      });

      if (stats.entered > 0) {
        await pb.collection('st_assessments').update(
          assessment.id,
          {
            avg_score: stats.average,
            pass_count: stats.passed,
            fail_count: stats.failed,
            total_learners: stats.entered,
          },
          { $autoCancel: false }
        );
      }

      toast.success('Learner results saved');
      onSaved?.();
      onClose();
    } catch (error) {
      console.error('Failed to save learner results:', error);
      toast.error('Failed to save learner results');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="bg-card border-border sm:max-w-[640px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Learner results</DialogTitle>
          <DialogDescription>
            {assessment?.topic_name || 'Assessment'} · {assessment?.class} {assessment?.subject} · out of{' '}
            {maxScore}
          </DialogDescription>
        </DialogHeader>

        {students.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <Users className="w-10 h-10 text-muted-foreground mx-auto" />
            <p className="text-sm text-muted-foreground">
              Add students to {assessment?.class} first, then record their scores here.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pb-2">
              <Badge variant="outline">{students.length} learners</Badge>
              <span>{stats.entered} entered</span>
              {stats.average !== null && <span>Average {stats.average}</span>}
              <span className="text-success">{stats.passed} passing</span>
              <span className="text-critical">{stats.failed} below 50%</span>
            </div>

            <div className="flex-1 overflow-y-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/30 text-left text-xs uppercase tracking-wider text-muted-foreground sticky top-0">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Learner</th>
                    <th className="px-3 py-2 font-semibold w-28">Score</th>
                    <th className="px-3 py-2 font-semibold w-20 text-right">%</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => {
                    const row = rows[student.id] || { score: '', remarks: '' };
                    const percent =
                      row.score === '' ? null : scorePercent(Number(row.score), maxScore);
                    return (
                      <tr key={student.id} className="border-t border-border">
                        <td className="px-3 py-1.5">
                          <p className="font-medium text-foreground">{student.name}</p>
                          {student.admission_no && (
                            <p className="text-[11px] text-muted-foreground">{student.admission_no}</p>
                          )}
                        </td>
                        <td className="px-3 py-1.5">
                          <Input
                            type="number"
                            min="0"
                            max={maxScore}
                            step="0.5"
                            value={row.score}
                            onChange={(event) =>
                              updateRow(student.id, { score: event.target.value })
                            }
                            className="h-8 bg-background"
                            placeholder="—"
                          />
                        </td>
                        <td className="px-3 py-1.5 text-right tabular-nums">
                          {percent !== null ? (
                            <span className={percent < 50 ? 'text-critical' : 'text-success'}>
                              {percent}%
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving || loading || students.length === 0}>
            {saving ? 'Saving...' : 'Save results'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AssessmentResultsDialog;
