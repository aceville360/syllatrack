import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Clock, Plus, Trash2, CalendarDays, Info, Users } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';
import { CLASS_LEVELS, SUBJECTS } from '@/lib/curriculum';
import { DAYS, buildMatrix, parseSlot, subjectLoad } from '@/lib/timetable';
import { toast } from 'sonner';

const SUBJECT_STYLES = {
  Science: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Mathematics: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  English: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  'Social Studies': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  default: 'bg-muted text-muted-foreground border-border',
};

const subjectStyle = (subject) => SUBJECT_STYLES[subject] || SUBJECT_STYLES.default;

const TimetablePage = () => {
  const { currentUser, schoolId } = useAuth();
  const isDirector = currentUser?.role === 'director';

  const [classes, setClasses] = useState(CLASS_LEVELS);
  const [selectedClass, setSelectedClass] = useState(
    currentUser?.class || CLASS_LEVELS[0]
  );
  const [records, setRecords] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(null); // { day, slot, record }
  const [editForm, setEditForm] = useState({ subject: '', periods: 1, teacherId: '' });
  const [saving, setSaving] = useState(false);

  const [addSlotOpen, setAddSlotOpen] = useState(false);
  const [newSlot, setNewSlot] = useState({ start: '14:00', end: '15:00' });

  useEffect(() => {
    if (!schoolId) return;
    pb.collection('st_users')
      .getFullList({
        filter: pb.filter('school_id = {:schoolId}', { schoolId }),
        sort: 'name',
        fields: 'id,name,role,class,subject',
        $autoCancel: false,
      })
      .then(setStaff)
      .catch((error) => console.error('Failed to load staff:', error));

    pb.collection('st_classes')
      .getFullList({
        filter: pb.filter('school_id = {:schoolId}', { schoolId }),
        sort: 'name',
        $autoCancel: false,
      })
      .then((rows) => {
        const names = rows.map((row) => row.name).filter(Boolean);
        if (names.length > 0) {
          setClasses(names);
          if (currentUser?.role === 'teacher' && currentUser?.class) {
            setSelectedClass(currentUser.class);
          }
        }
      })
      .catch((error) => console.error('Failed to load classes:', error));
  }, [schoolId, currentUser]);

  const loadTimetable = useCallback(async () => {
    if (!schoolId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const rows = await pb.collection('st_timetable').getFullList({
        filter: pb.filter('school_id = {:schoolId} && class = {:classLevel}', {
          schoolId,
          classLevel: selectedClass,
        }),
        sort: 'day_of_week,time_slot',
        $autoCancel: false,
      });
      setRecords(rows);
    } catch (error) {
      console.error('Failed to load timetable:', error);
      toast.error('Failed to load the timetable');
    } finally {
      setLoading(false);
    }
  }, [schoolId, selectedClass]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  const matrix = useMemo(() => buildMatrix(records), [records]);
  const load = useMemo(() => subjectLoad(records), [records]);
  const filledSlots = useMemo(
    () => records.filter((record) => record.subject).length,
    [records]
  );

  const staffById = useMemo(
    () => new Map(staff.map((member) => [member.id, member])),
    [staff]
  );

  const teacherLoad = useMemo(() => {
    const map = new Map();
    records.forEach((record) => {
      if (!record.teacher_id || !record.subject) return;
      const current = map.get(record.teacher_id) || { periods: 0, subjects: new Set() };
      current.periods += Number(record.periods_per_slot) || 1;
      current.subjects.add(record.subject);
      map.set(record.teacher_id, current);
    });

    return [...map.entries()]
      .map(([id, value]) => ({
        id,
        name: staffById.get(id)?.name || 'Unassigned teacher',
        periods: value.periods,
        subjects: [...value.subjects],
      }))
      .sort((a, b) => b.periods - a.periods);
  }, [records, staffById]);

  const availableClasses =
    currentUser?.role === 'teacher' && currentUser?.class
      ? [currentUser.class]
      : classes;

  const openCell = (day, slot) => {
    if (!isDirector) return;
    const record = matrix.cells.get(`${day}\u0000${slot}`) || null;
    setEditing({ day, slot, record });
    setEditForm({
      subject: record?.subject || '',
      periods: Number(record?.periods_per_slot) || 1,
      teacherId: record?.teacher_id || '',
    });
  };

  const saveCell = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const payload = {
        school_id: schoolId,
        class: selectedClass,
        day_of_week: editing.day,
        time_slot: editing.slot,
        subject: editForm.subject,
        periods_per_slot: Number(editForm.periods) || 1,
        teacher_id: editForm.teacherId || '',
      };

      if (editing.record) {
        await pb.collection('st_timetable').update(editing.record.id, payload, { $autoCancel: false });
      } else {
        await pb.collection('st_timetable').create(payload, { $autoCancel: false });
      }

      toast.success(`${editing.day} ${editing.slot} updated`);
      setEditing(null);
      await loadTimetable();
    } catch (error) {
      console.error('Failed to save timetable slot:', error);
      toast.error('Failed to save the slot');
    } finally {
      setSaving(false);
    }
  };

  const clearCell = async () => {
    if (!editing?.record) {
      setEditing(null);
      return;
    }
    setSaving(true);
    try {
      await pb.collection('st_timetable').delete(editing.record.id, { $autoCancel: false });
      toast.success('Slot cleared');
      setEditing(null);
      await loadTimetable();
    } catch (error) {
      console.error('Failed to clear slot:', error);
      toast.error('Failed to clear the slot');
    } finally {
      setSaving(false);
    }
  };

  const removeSlot = async (slot) => {
    if (!window.confirm(`Remove ${slot} from ${selectedClass} on every weekday?`)) return;
    try {
      const rows = records.filter((record) => record.time_slot === slot);
      await Promise.all(
        rows.map((record) =>
          pb.collection('st_timetable').delete(record.id, { $autoCancel: false })
        )
      );
      toast.success(`${slot} removed`);
      await loadTimetable();
    } catch (error) {
      console.error('Failed to remove time slot:', error);
      toast.error('Failed to remove the time slot');
    }
  };

  const addSlot = async () => {
    const start = newSlot.start;
    const end = newSlot.end;
    if (!start || !end || end <= start) {
      toast.error('End time must be after the start time');
      return;
    }
    const slot = `${start}-${end}`;
    if (matrix.slots.includes(slot)) {
      toast.error('That time slot already exists');
      return;
    }
    if (!parseSlot(slot)) {
      toast.error('Use HH:MM time values');
      return;
    }

    setSaving(true);
    try {
      await Promise.all(
        DAYS.map((day) =>
          pb.collection('st_timetable').create(
            {
              school_id: schoolId,
              class: selectedClass,
              day_of_week: day,
              time_slot: slot,
              subject: '',
              periods_per_slot: 1,
            },
            { $autoCancel: false }
          )
        )
      );
      toast.success(`${slot} added`);
      setAddSlotOpen(false);
      await loadTimetable();
    } catch (error) {
      console.error('Failed to add time slot:', error);
      toast.error('Failed to add the time slot');
    } finally {
      setSaving(false);
    }
  };

  if (!schoolId) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center p-8">
          <Card className="max-w-md w-full text-center p-8">
            <CardTitle className="text-destructive mb-2">Configuration Error</CardTitle>
            <p className="text-muted-foreground">
              Your account is not associated with a valid school.
            </p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`Timetable - ${selectedClass} - SyllaTrack`}</title>
        <meta name="description" content="Weekly timetable for each class, used by lesson pacing and alerts." />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Timetable</h1>
                  <p className="text-muted-foreground mt-1">
                    {filledSlots} scheduled period{filledSlots === 1 ? '' : 's'} for {selectedClass} this week.
                    Alerts and pacing use this schedule.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Label>Class:</Label>
                    <Select
                      value={selectedClass}
                      onValueChange={setSelectedClass}
                      disabled={availableClasses.length === 1}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {availableClasses.map((entry) => (
                          <SelectItem key={entry} value={entry}>{entry}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {isDirector && (
                    <Button onClick={() => setAddSlotOpen(true)}>
                      <Plus className="w-4 h-4 mr-2" /> Add time slot
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {SUBJECTS.map((subject) => (
                  <span
                    key={subject}
                    className={`text-xs px-3 py-1 rounded-full border ${subjectStyle(subject)}`}
                  >
                    {subject}: {load.get(subject) || 0} period{(load.get(subject) || 0) === 1 ? '' : 's'}
                  </span>
                ))}
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : matrix.slots.length === 0 ? (
                <Card className="bg-card border-border shadow-sm border-dashed">
                  <CardContent className="py-16 text-center space-y-4">
                    <CalendarDays className="w-12 h-12 text-muted-foreground mx-auto" />
                    <p className="text-lg text-foreground">No time slots for {selectedClass} yet.</p>
                    <p className="text-sm text-muted-foreground">
                      Add a time slot, then click a cell to assign a subject.
                    </p>
                    {isDirector && (
                      <Button onClick={() => setAddSlotOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" /> Add the first time slot
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-card border-border shadow-sm overflow-hidden">
                  <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full border-collapse min-w-[760px]">
                      <thead>
                        <tr className="bg-muted/30">
                          <th className="text-left text-xs uppercase tracking-wider text-muted-foreground font-semibold px-4 py-3 w-36">
                            <Clock className="w-3.5 h-3.5 inline mr-1" /> Time
                          </th>
                          {matrix.days.map((day) => (
                            <th
                              key={day}
                              className="text-left text-xs uppercase tracking-wider text-muted-foreground font-semibold px-3 py-3"
                            >
                              {day}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {matrix.slots.map((slot) => (
                          <tr key={slot} className="border-t border-border">
                            <td className="px-4 py-2 text-xs font-medium text-muted-foreground whitespace-nowrap">
                              <div className="flex items-center justify-between gap-2">
                                <span>{slot}</span>
                                {isDirector && (
                                  <button
                                    type="button"
                                    onClick={() => removeSlot(slot)}
                                    title="Remove time slot"
                                    className="text-muted-foreground/60 hover:text-destructive transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                            {matrix.days.map((day) => {
                              const record = matrix.cells.get(`${day}\u0000${slot}`);
                              return (
                                <td key={`${day}-${slot}`} className="px-1.5 py-1.5 align-top">
                                  <button
                                    type="button"
                                    onClick={() => openCell(day, slot)}
                                    disabled={!isDirector}
                                    className={`w-full min-h-[52px] rounded-lg border px-2 py-1.5 text-left transition-colors ${
                                      record?.subject
                                        ? subjectStyle(record.subject)
                                        : 'bg-background border-dashed border-border text-muted-foreground'
                                    } ${isDirector ? 'hover:opacity-90 cursor-pointer' : 'cursor-default'}`}
                                  >
                                    <span className="block text-xs font-semibold truncate">
                                      {record?.subject || (isDirector ? 'Free' : '—')}
                                    </span>
                                    {record?.subject && (
                                      <span className="block text-[10px] opacity-80 mt-0.5">
                                        {record.periods_per_slot || 1} period{(record.periods_per_slot || 1) === 1 ? '' : 's'}
                                      </span>
                                    )}
                                    {record?.teacher_id && (
                                      <span className="block text-[10px] opacity-70 mt-0.5 truncate">
                                        {staffById.get(record.teacher_id)?.name || 'Teacher'}
                                      </span>
                                    )}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              )}

              {teacherLoad.length > 0 && (
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                      <Users className="w-4 h-4" /> Teacher load · {selectedClass}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2">
                    {teacherLoad.map((entry) => (
                      <span
                        key={entry.id}
                        className="inline-flex flex-col rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-foreground">{entry.name}</span>
                        <span className="text-muted-foreground">
                          {entry.periods} period{entry.periods === 1 ? '' : 's'} · {entry.subjects.join(', ')}
                        </span>
                      </span>
                    ))}
                  </CardContent>
                </Card>
              )}

              {!isDirector && (
                <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5" />
                  Only the director can change the timetable.
                </p>
              )}

              {isDirector && (
                <p className="text-xs text-muted-foreground">
                  Click any cell to assign a subject. Each cell counts toward that subject's weekly
                  periods in coverage alerts.
                </p>
              )}
            </div>
          </main>
          <Footer />
        </div>
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="bg-card border-border sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>
              {editing ? `${editing.day} · ${editing.slot}` : 'Timetable slot'}
            </DialogTitle>
            <DialogDescription>
              {selectedClass} · assign a subject to this period.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select
                value={editForm.subject || 'free'}
                onValueChange={(value) =>
                  setEditForm({ ...editForm, subject: value === 'free' ? '' : value })
                }
              >
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Free period</SelectItem>
                  {SUBJECTS.map((subject) => (
                    <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Teacher</Label>
              <Select
                value={editForm.teacherId || 'unassigned'}
                onValueChange={(value) =>
                  setEditForm({ ...editForm, teacherId: value === 'unassigned' ? '' : value })
                }
              >
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Assign a teacher" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {staff
                    .filter((member) => ['teacher', 'hod', 'director'].includes(member.role))
                    .map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        {member.name} · {member.role === 'hod' ? 'HOD' : member.role}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Periods in this slot</Label>
              <Input
                type="number"
                min="1"
                max="3"
                value={editForm.periods}
                onChange={(event) =>
                  setEditForm({ ...editForm, periods: event.target.value })
                }
                className="bg-background"
              />
            </div>
          </div>

          <DialogFooter className="flex-row justify-between sm:justify-between">
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={clearCell}
              disabled={saving || !editing?.record}
            >
              <Trash2 className="w-4 h-4 mr-2" /> Clear
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={saveCell} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addSlotOpen} onOpenChange={setAddSlotOpen}>
        <DialogContent className="bg-card border-border sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Add time slot</DialogTitle>
            <DialogDescription>
              Adds the slot to Monday–Friday for {selectedClass}.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="space-y-2">
              <Label>Start</Label>
              <Input
                type="time"
                value={newSlot.start}
                onChange={(event) => setNewSlot({ ...newSlot, start: event.target.value })}
                className="bg-background"
              />
            </div>
            <div className="space-y-2">
              <Label>End</Label>
              <Input
                type="time"
                value={newSlot.end}
                onChange={(event) => setNewSlot({ ...newSlot, end: event.target.value })}
                className="bg-background"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAddSlotOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={addSlot} disabled={saving}>
              {saving ? 'Adding...' : 'Add slot'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default TimetablePage;
