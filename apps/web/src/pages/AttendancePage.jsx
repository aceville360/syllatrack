import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Check,
  Save,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';
import { CLASS_LEVELS } from '@/lib/curriculum';
import { loadStudents } from '@/lib/students';
import { loadAttendanceForDate, loadAttendanceRange, saveAttendanceRegister } from '@/lib/attendance';
import {
  ATTENDANCE_LABELS,
  ATTENDANCE_STATUSES,
  addDays,
  formatDateKey,
  isSchoolDay,
  lastSchoolDays,
  summarizeAttendance,
  summarizeByDate,
} from '@/lib/attendanceStats';
import { toast } from 'sonner';

const STATUS_STYLES = {
  present: {
    active: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    idle: 'border-border text-muted-foreground hover:border-emerald-500/40',
  },
  late: {
    active: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    idle: 'border-border text-muted-foreground hover:border-amber-500/40',
  },
  absent: {
    active: 'bg-red-500/20 text-red-300 border-red-500/40',
    idle: 'border-border text-muted-foreground hover:border-red-500/40',
  },
  excused: {
    active: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    idle: 'border-border text-muted-foreground hover:border-blue-500/40',
  },
};

const STATUS_INITIAL = { present: 'P', late: 'L', absent: 'A', excused: 'E' };

const AttendancePage = () => {
  const { currentUser, schoolId } = useAuth();

  const [classes, setClasses] = useState(CLASS_LEVELS);
  const [selectedClass, setSelectedClass] = useState(
    currentUser?.class || CLASS_LEVELS[0]
  );
  const [date, setDate] = useState(() => {
    const todayKey = formatDateKey(new Date());
    return isSchoolDay(todayKey) ? todayKey : lastSchoolDays(1)[0];
  });
  const [students, setStudents] = useState([]);
  const [records, setRecords] = useState([]);
  const [draft, setDraft] = useState({});
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!schoolId) return;
    pb.collection('st_classes')
      .getFullList({
        filter: pb.filter('school_id = {:schoolId}', { schoolId }),
        sort: 'name',
        $autoCancel: false,
      })
      .then((rows) => {
        const names = rows.map((row) => row.name).filter(Boolean);
        if (names.length > 0) setClasses(names);
      })
      .catch((error) => console.error('Failed to load classes:', error));
  }, [schoolId]);

  const load = useCallback(async () => {
    if (!schoolId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const days = lastSchoolDays(10);
      const fromDate = days[days.length - 1];

      const [studentRows, dayRecords, rangeRecords] = await Promise.all([
        loadStudents({ schoolId, classLevel: selectedClass }),
        loadAttendanceForDate({ schoolId, classLevel: selectedClass, date }),
        loadAttendanceRange({
          schoolId,
          classLevel: selectedClass,
          fromDate,
          toDate: days[0],
        }),
      ]);

      const byDate = summarizeByDate(rangeRecords);
      setTrend(
        [...days].reverse().map((day) => ({
          date: day,
          summary: byDate.get(day) || null,
        }))
      );

      setStudents(studentRows);
      setRecords(dayRecords);

      const existing = new Map(dayRecords.map((record) => [record.student_id, record]));
      const nextDraft = {};
      studentRows.forEach((student) => {
        const record = existing.get(student.id);
        nextDraft[student.id] = {
          status: record?.status || 'present',
          notes: record?.notes || '',
        };
      });
      setDraft(nextDraft);
    } catch (error) {
      console.error('Failed to load attendance:', error);
      toast.error('Failed to load the attendance register');
    } finally {
      setLoading(false);
    }
  }, [schoolId, selectedClass, date]);

  useEffect(() => {
    load();
  }, [load]);

  const summary = useMemo(() => summarizeAttendance(dayRecordsToSummary(records)), [records]);

  const draftSummary = useMemo(() => {
    const list = Object.values(draft).map((row) => ({ status: row.status }));
    return summarizeAttendance(list);
  }, [draft]);

  const isRecorded = records.length > 0;
  const weekend = !isSchoolDay(date);

  const setStatus = (studentId, status) => {
    setDraft((current) => ({
      ...current,
      [studentId]: { ...(current[studentId] || { notes: '' }), status },
    }));
  };

  const setNotes = (studentId, notes) => {
    setDraft((current) => ({
      ...current,
      [studentId]: { ...(current[studentId] || { status: 'present' }), notes },
    }));
  };

  const markAll = (status) => {
    const next = {};
    students.forEach((student) => {
      next[student.id] = { ...(draft[student.id] || {}), status };
    });
    setDraft(next);
  };

  const save = async () => {
    if (!schoolId || students.length === 0) {
      toast.error('Add students to this class before taking attendance');
      return;
    }

    setSaving(true);
    try {
      const result = await saveAttendanceRegister({
        schoolId,
        classLevel: selectedClass,
        date,
        rows: students.map((student) => ({
          student_id: student.id,
          status: draft[student.id]?.status || 'present',
          notes: draft[student.id]?.notes || '',
        })),
        recordedBy: currentUser?.id || '',
      });

      const changes = [
        result.created ? `${result.created} new` : null,
        result.updated ? `${result.updated} updated` : null,
      ].filter(Boolean);

      toast.success(
        `Attendance saved for ${selectedClass} on ${new Date(`${date}T12:00:00`).toLocaleDateString()}` +
          ` (${changes.length > 0 ? changes.join(', ') : 'no changes'})`
      );
      await load();
    } catch (error) {
      console.error('Failed to save attendance:', error);
      toast.error('Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const stepDate = (direction) => {
    let cursor = date;
    do {
      cursor = addDays(cursor, direction);
    } while (cursor && !isSchoolDay(cursor));
    if (cursor) setDate(cursor);
  };

  const availableClasses =
    currentUser?.role === 'teacher' && currentUser?.class ? [currentUser.class] : classes;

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
        <title>{`Attendance - ${selectedClass} - SyllaTrack`}</title>
        <meta name="description" content="Take the daily attendance register and track learner attendance rates." />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Attendance</h1>
                  <p className="text-muted-foreground mt-1">
                    Daily register for {selectedClass}. Attendance feeds learner profiles and
                    alerts.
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

                  <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
                    <Button variant="ghost" size="icon" onClick={() => stepDate(-1)} title="Previous school day">
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Input
                      type="date"
                      value={date}
                      onChange={(event) => setDate(event.target.value)}
                      className="h-8 w-[150px] border-0 bg-transparent focus-visible:ring-0"
                    />
                    <Button variant="ghost" size="icon" onClick={() => stepDate(1)} title="Next school day">
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>

                  <Button onClick={save} disabled={saving || loading || students.length === 0}>
                    <Save className="w-4 h-4 mr-2" />
                    {saving ? 'Saving...' : 'Save register'}
                  </Button>
                </div>
              </div>

              {weekend && (
                <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-4 py-2 text-sm text-warning">
                  <AlertTriangle className="w-4 h-4" />
                  {new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long' })} is
                  outside the Monday–Friday school week. You can still record attendance.
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
                      <span>{isRecorded ? 'Saved register' : 'Not recorded yet'}</span>
                      <CalendarCheck className="w-4 h-4 text-primary" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-end gap-3">
                      <p className="text-4xl font-bold text-foreground tabular-nums">
                        {summary.rate !== null ? `${summary.rate}%` : '—'}
                      </p>
                      <p className="text-sm text-muted-foreground pb-1">
                        {isRecorded ? `${summary.attended}/${summary.total} attended` : 'Save to record'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3 text-xs">
                      <span className="text-emerald-300">Present {summary.present}</span>
                      <span className="text-amber-300">Late {summary.late}</span>
                      <span className="text-red-300">Absent {summary.absent}</span>
                      <span className="text-blue-300">Excused {summary.excused}</span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="lg:col-span-2 bg-card border-border shadow-sm">
                  <CardHeader className="pb-2 flex flex-row items-center justify-between">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      Last 10 school days · {selectedClass}
                    </CardTitle>
                    <span className="text-xs text-muted-foreground">{students.length} learners in register</span>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-end gap-1.5 h-24">
                      {trend.map((entry) => {
                        const rate = entry.summary?.rate ?? null;
                        const height = rate === null ? 6 : Math.max(6, rate);
                        return (
                          <button
                            key={entry.date}
                            type="button"
                            onClick={() => setDate(entry.date)}
                            title={`${new Date(`${entry.date}T12:00:00`).toLocaleDateString()} · ${
                              rate === null ? 'not recorded' : `${rate}%`
                            }`}
                            className={`flex-1 rounded-t transition-opacity hover:opacity-80 ${
                              entry.date === date ? 'ring-2 ring-primary/60' : ''
                            }`}
                            style={{ height: `${height}%` }}
                          >
                            <span
                              className={`block h-full w-full rounded-t ${
                                rate === null
                                  ? 'bg-muted'
                                  : rate >= 90
                                    ? 'bg-emerald-500/70'
                                    : rate >= 75
                                      ? 'bg-amber-500/70'
                                      : 'bg-red-500/70'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex justify-between text-[10px] text-muted-foreground mt-2">
                      <span>{trend[0] ? new Date(`${trend[0].date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}</span>
                      <span>{trend[trend.length - 1] ? new Date(`${trend[trend.length - 1].date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : ''}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="w-4 h-4" />
                  {students.length} learner{students.length === 1 ? '' : 's'}
                  {isRecorded && (
                    <Badge variant="outline" className="ml-1 text-[10px]">
                      {records.length} recorded
                    </Badge>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => markAll('present')} disabled={students.length === 0}>
                    Mark all present
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => markAll('absent')} disabled={students.length === 0}>
                    Mark all absent
                  </Button>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : students.length === 0 ? (
                <Card className="bg-card border-border shadow-sm border-dashed">
                  <CardContent className="py-16 text-center space-y-3">
                    <Users className="w-12 h-12 text-muted-foreground mx-auto" />
                    <p className="text-lg text-foreground">No students in {selectedClass} yet.</p>
                    <p className="text-sm text-muted-foreground">
                      Add the roster first, then come back to take attendance.
                    </p>
                    <Button asChild variant="outline">
                      <Link to="/students">Go to Students</Link>
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-card border-border shadow-sm overflow-hidden">
                  <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full min-w-[780px] border-collapse">
                      <thead>
                        <tr className="bg-muted/30 text-left">
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Learner</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Status</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((student) => {
                          const row = draft[student.id] || { status: 'present', notes: '' };
                          return (
                            <tr key={student.id} className="border-t border-border">
                              <td className="px-4 py-2.5">
                                <p className="text-sm font-medium text-foreground">{student.name}</p>
                                {student.admission_no && (
                                  <p className="text-[11px] text-muted-foreground">{student.admission_no}</p>
                                )}
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="flex flex-wrap gap-1.5">
                                  {ATTENDANCE_STATUSES.map((status) => {
                                    const active = row.status === status;
                                    return (
                                      <button
                                        key={status}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => setStatus(student.id, status)}
                                        className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-xs font-medium transition-colors ${
                                          active ? STATUS_STYLES[status].active : STATUS_STYLES[status].idle
                                        }`}
                                      >
                                        {active && <Check className="w-3 h-3" />}
                                        {STATUS_INITIAL[status]} · {ATTENDANCE_LABELS[status]}
                                      </button>
                                    );
                                  })}
                                </div>
                              </td>
                              <td className="px-4 py-2.5">
                                <Input
                                  value={row.notes}
                                  onChange={(event) => setNotes(student.id, event.target.value)}
                                  placeholder="Optional"
                                  className="h-8 bg-background w-full min-w-[140px]"
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              )}
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
};

// The summary card reflects saved records; rebuild the minimal shape expected by
// summarizeAttendance from the stored rows.
function dayRecordsToSummary(records) {
  return records.map((record) => ({ status: record.status }));
}

export default AttendancePage;
