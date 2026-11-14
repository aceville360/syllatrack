import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, Plus, Save, Trash2, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAcademic } from '@/contexts/AcademicContext';
import pb from '@/lib/pocketbaseClient';
import { termWeekCount, toDate, weekOfTerm } from '@/lib/pacing';
import { toast } from 'sonner';

const toDraft = (record) => ({
  id: record.id,
  term_number: Number(record.term_number) || 0,
  term_name: record.term_name || '',
  start_date: (record.start_date || '').slice(0, 10),
  end_date: (record.end_date || '').slice(0, 10),
});

const currentYearTermDefaults = () => {
  const year = new Date().getFullYear();
  return [
    { term_name: 'Term 1', start_date: `${year}-02-01`, end_date: `${year}-04-30` },
    { term_name: 'Term 2', start_date: `${year}-05-20`, end_date: `${year}-08-20` },
    { term_name: 'Term 3', start_date: `${year}-09-10`, end_date: `${year}-11-30` },
  ];
};

const CalendarEditor = () => {
  const { schoolId } = useAuth();
  const { refreshCalendar, academicYear } = useAcademic();

  const [drafts, setDrafts] = useState([]);
  const [removedIds, setRemovedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!schoolId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const records = await pb.collection('st_academic_calendar').getFullList({
        filter: academicYear
          ? pb.filter('school_id = {:schoolId} && academic_year_id = {:yearId}', {
              schoolId,
              yearId: academicYear.id,
            })
          : pb.filter('school_id = {:schoolId}', { schoolId }),
        sort: 'term_number',
        $autoCancel: false,
      });
      setDrafts(records.map(toDraft));
      setRemovedIds([]);
    } catch (error) {
      console.error('Failed to load the academic calendar:', error);
      toast.error('Failed to load the academic calendar');
    } finally {
      setLoading(false);
    }
  }, [schoolId, academicYear]);

  useEffect(() => {
    load();
  }, [load]);

  const today = useMemo(() => new Date(), []);

  const updateDraft = (index, patch) => {
    setDrafts((current) =>
      current.map((draft, draftIndex) =>
        draftIndex === index ? { ...draft, ...patch } : draft
      )
    );
  };

  const addTerm = () => {
    const nextNumber = drafts.length + 1;
    setDrafts((current) => [
      ...current,
      {
        id: null,
        term_number: nextNumber,
        term_name: `Term ${nextNumber}`,
        start_date: '',
        end_date: '',
      },
    ]);
  };

  const addDefaultTerms = () => {
    setDrafts(
      currentYearTermDefaults().map((entry, index) => ({
        id: null,
        term_number: index + 1,
        ...entry,
      }))
    );
  };

  const removeTerm = (index) => {
    const draft = drafts[index];
    if (draft.id) {
      setRemovedIds((current) => [...current, draft.id]);
    }
    setDrafts((current) => current.filter((_, draftIndex) => draftIndex !== index));
  };

  const handleSave = async () => {
    if (!schoolId) return;

    const names = new Set();
    for (const [index, draft] of drafts.entries()) {
      if (!draft.term_name.trim()) {
        toast.error(`Term ${index + 1} needs a name`);
        return;
      }
      if (names.has(draft.term_name.trim().toLowerCase())) {
        toast.error(`Duplicate term name: ${draft.term_name}`);
        return;
      }
      names.add(draft.term_name.trim().toLowerCase());

      const start = toDate(draft.start_date);
      const end = toDate(draft.end_date);
      if (draft.start_date && draft.end_date && (!start || !end || end <= start)) {
        toast.error(`${draft.term_name}: the end date must be after the start date`);
        return;
      }
    }

    setSaving(true);
    try {
      await Promise.all(
        removedIds.map((id) =>
          pb.collection('st_academic_calendar').delete(id, { $autoCancel: false })
        )
      );

      for (const [index, draft] of drafts.entries()) {
        const payload = {
          school_id: schoolId,
          term_number: index + 1,
          term_name: draft.term_name.trim(),
          start_date: draft.start_date ? `${draft.start_date} 00:00:00.000Z` : null,
          end_date: draft.end_date ? `${draft.end_date} 00:00:00.000Z` : null,
          academic_year_id: academicYear?.id || '',
        };

        if (draft.id) {
          await pb.collection('st_academic_calendar').update(draft.id, payload, { $autoCancel: false });
        } else {
          await pb.collection('st_academic_calendar').create({ ...payload, holidays: [] }, { $autoCancel: false });
        }
      }

      await load();
      await refreshCalendar();
      toast.success('Academic calendar saved');
    } catch (error) {
      console.error('Failed to save the academic calendar:', error);
      toast.error('Failed to save the academic calendar');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-card border-border shadow-sm">
        <CardContent className="py-16 flex justify-center">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="bg-card border-border shadow-sm">
        <CardHeader className="border-b border-border bg-muted/10 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-primary" />
              Academic Calendar
            </CardTitle>
            <CardDescription>
              Term dates drive the week selector, expected pace, coverage alerts and every
              "behind schedule" number in the app.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            {drafts.length === 0 && (
              <Button variant="outline" onClick={addDefaultTerms}>
                Add Term 1–3 defaults
              </Button>
            )}
            <Button variant="outline" onClick={addTerm}>
              <Plus className="w-4 h-4 mr-2" /> Add term
            </Button>
            <Button onClick={handleSave} disabled={saving || drafts.length === 0}>
              <Save className="w-4 h-4 mr-2" />
              {saving ? 'Saving...' : 'Save calendar'}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {drafts.length === 0 ? (
            <div className="py-16 text-center space-y-3 px-6">
              <CalendarDays className="w-12 h-12 text-muted-foreground mx-auto" />
              <p className="text-lg text-foreground">No terms set up yet.</p>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Add the term dates for this school year. Until then the app assumes three
                13-week terms.
              </p>
              <Button onClick={addDefaultTerms} className="mt-2">
                Add Term 1–3 defaults
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse">
                <thead>
                  <tr className="bg-muted/20 text-left">
                    <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                      Term
                    </th>
                    <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                      Starts
                    </th>
                    <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                      Ends
                    </th>
                    <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                      Weeks
                    </th>
                    <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                      Status
                    </th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {drafts.map((draft, index) => {
                    const weeks = termWeekCount(draft.start_date, draft.end_date);
                    const startDate = toDate(draft.start_date);
                    const endDate = toDate(draft.end_date);
                    const rawWeeks = startDate && endDate && endDate > startDate
                      ? Math.ceil((endDate - startDate) / (7 * 24 * 60 * 60 * 1000))
                      : null;
                    const week = weekOfTerm(draft.start_date, draft.end_date, today);
                    const invalidDates =
                      draft.start_date &&
                      draft.end_date &&
                      toDate(draft.end_date) <= toDate(draft.start_date);

                    return (
                      <tr key={draft.id || `new-${index}`} className="border-t border-border align-top">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="tabular-nums shrink-0">
                              {index + 1}
                            </Badge>
                            <Input
                              value={draft.term_name}
                              onChange={(event) =>
                                updateDraft(index, { term_name: event.target.value })
                              }
                              className="bg-background h-9 min-w-[140px]"
                              placeholder={`Term ${index + 1}`}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            type="date"
                            value={draft.start_date}
                            onChange={(event) =>
                              updateDraft(index, { start_date: event.target.value })
                            }
                            className="bg-background h-9 w-[160px]"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <Input
                            type="date"
                            value={draft.end_date}
                            onChange={(event) =>
                              updateDraft(index, { end_date: event.target.value })
                            }
                            className={`bg-background h-9 w-[160px] ${invalidDates ? 'border-destructive' : ''}`}
                          />
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {rawWeeks !== null ? `${rawWeeks}${rawWeeks > weeks ? ` (capped at ${weeks})` : ''}` : '—'}
                        </td>
                        <td className="px-4 py-3">
                          {week !== null ? (
                            <Badge className="bg-primary/15 text-primary border border-primary/20">
                              Current · week {week}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                          {invalidDates && (
                            <span className="flex items-center gap-1 text-xs text-destructive mt-1">
                              <AlertTriangle className="w-3 h-3" /> End before start
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive"
                            onClick={() => removeTerm(index)}
                            title="Remove term"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Term weeks are calculated from the dates (13 by default). Changing dates re-calculates
        expected pace for every dashboard, alert and coverage view immediately after saving.
      </p>
    </div>
  );
};

export default CalendarEditor;
