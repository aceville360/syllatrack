import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Printer,
  Download,
  Users,
  CalendarCheck,
  BookOpenCheck,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAcademic } from '@/contexts/AcademicContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';
import { CLASS_LEVELS, SUBJECTS, coverageForTopics, loadTopicIndex } from '@/lib/curriculum';
import { loadStudents } from '@/lib/students';
import { loadAttendanceRange } from '@/lib/attendance';
import { lastSchoolDays, summarizeAttendance } from '@/lib/attendanceStats';
import {
  assessmentAveragesBySubject,
  enrollmentByClass,
  toCsv,
  totalsForEnrollment,
  workloadByTeacher,
} from '@/lib/reportData';
import { toast } from 'sonner';

const downloadCsv = (filename, headers, rows) => {
  const blob = new Blob([toCsv(headers, rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const ReportsPage = () => {
  const { schoolId, currentSchool } = useAuth();
  const { term, expectedCoverage, academicYear, startDate, endDate } = useAcademic();

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [logs, setLogs] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [staff, setStaff] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [topicIndex, setTopicIndex] = useState(null);
  const [attendanceWindow, setAttendanceWindow] = useState({ label: 'Selected term', fallback: false });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!schoolId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const termFilter = pb.filter('school_id = {:schoolId} && term = {:term}', {
          schoolId,
          term,
        });

        const termFrom = startDate ? startDate.slice(0, 10) : null;
        const termTo = endDate ? endDate.slice(0, 10) : null;
        const recentDays = lastSchoolDays(30);
        const primaryFrom = termFrom || recentDays[recentDays.length - 1];
        const primaryTo = termTo || recentDays[0];
        const primaryLabel =
          termFrom && termTo ? `${term} (${termFrom} to ${termTo})` : 'Last 30 school days';

        const [studentRows, logRows, timetableRows, staffRows, assessmentRows, index] =
          await Promise.all([
            loadStudents({ schoolId, enrollmentStatus: 'active' }),
            pb.collection('st_lesson_logs').getFullList({ filter: termFilter, $autoCancel: false }),
            pb.collection('st_timetable').getFullList({
              filter: pb.filter('school_id = {:schoolId}', { schoolId }),
              $autoCancel: false,
            }),
            pb.collection('st_users').getFullList({
              filter: pb.filter('school_id = {:schoolId}', { schoolId }),
              fields: 'id,name,role,subject,class',
              $autoCancel: false,
            }),
            pb.collection('st_assessments').getFullList({ filter: termFilter, $autoCancel: false }),
            loadTopicIndex({ schoolId, term }),
          ]);

        let attendanceRows = await loadAttendanceRange({
          schoolId,
          fromDate: primaryFrom,
          toDate: primaryTo,
        });
        let windowLabel = primaryLabel;
        let fallback = false;

        // Historical demo/backfilled calendars may not overlap the recorded
        // register yet; fall back to recent days and say so on the report.
        if (attendanceRows.length === 0 && termFrom && termTo) {
          attendanceRows = await loadAttendanceRange({
            schoolId,
            fromDate: recentDays[recentDays.length - 1],
            toDate: recentDays[0],
          });
          windowLabel = 'Last 30 school days (no register inside the term dates)';
          fallback = true;
        }

        if (cancelled) return;
        setStudents(studentRows);
        setAttendance(attendanceRows);
        setAttendanceWindow({ label: windowLabel, fallback });
        setLogs(logRows);
        setTimetable(timetableRows);
        setStaff(staffRows);
        setAssessments(assessmentRows);
        setTopicIndex(index);
      } catch (error) {
        console.error('Failed to load reports:', error);
        toast.error('Failed to load reports');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [schoolId, term, startDate, endDate]);

  const classes = useMemo(() => {
    const names = new Set(CLASS_LEVELS);
    students.forEach((student) => student.class && names.add(student.class));
    timetable.forEach((slot) => slot.class && names.add(slot.class));
    return [...names].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [students, timetable]);

  const enrollment = useMemo(() => enrollmentByClass(students), [students]);
  const enrollmentTotals = useMemo(() => totalsForEnrollment(enrollment), [enrollment]);

  const attendanceRows = useMemo(
    () =>
      classes
        .map((classLevel) => {
          const classRecords = attendance.filter((record) => record.class === classLevel);
          return { classLevel, ...summarizeAttendance(classRecords) };
        })
        .filter((row) => row.total > 0),
    [classes, attendance]
  );

  const attendanceOverall = useMemo(() => summarizeAttendance(attendance), [attendance]);

  const coverageRows = useMemo(() => {
    if (!topicIndex) return [];
    return classes.flatMap((classLevel) =>
      SUBJECTS.map((subject) => {
        const topics = topicIndex.get(classLevel, subject);
        if (!topics || topics.length === 0) return null;
        const subjectLogs = logs.filter(
          (entry) => entry.class === classLevel && entry.subject === subject
        );
        return {
          classLevel,
          subject,
          coverage: coverageForTopics(topics, subjectLogs),
          lessons: subjectLogs.length,
        };
      }).filter(Boolean)
    );
  }, [classes, logs, topicIndex]);

  const overallCoverage = useMemo(() => {
    if (coverageRows.length === 0) return null;
    return Math.round(
      coverageRows.reduce((sum, row) => sum + row.coverage, 0) / coverageRows.length
    );
  }, [coverageRows]);

  const workload = useMemo(() => workloadByTeacher(timetable, staff), [timetable, staff]);
  const assessmentRows = useMemo(() => assessmentAveragesBySubject(assessments), [assessments]);

  const teachingStaff = staff.filter((member) => ['teacher', 'hod'].includes(member.role)).length;

  const printPage = () => window.print();

  return (
    <>
      <Helmet>
        <title>Reports - SyllaTrack</title>
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Reports &amp; returns</h1>
                  <p className="text-muted-foreground mt-1">
                    {currentSchool?.name || 'School'} · {academicYear?.name ? `${academicYear.name} · ` : ''}{term}
                    {currentSchool?.emis_number ? ` · EMIS ${currentSchool.emis_number}` : ''}
                    {currentSchool?.uneb_centre_number
                      ? ` · UNEB ${currentSchool.uneb_centre_number}`
                      : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={printPage}>
                    <Printer className="w-4 h-4 mr-2" /> Print
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      downloadCsv(
                        `enrollment-${term.replace(/\s+/g, '-').toLowerCase()}.csv`,
                        ['Class', 'Male', 'Female', 'Unknown', 'Total'],
                        [
                          ...enrollment.map((row) => [
                            row.class,
                            row.male,
                            row.female,
                            row.unknown,
                            row.total,
                          ]),
                          [
                            'Total',
                            enrollmentTotals.male,
                            enrollmentTotals.female,
                            enrollmentTotals.unknown,
                            enrollmentTotals.total,
                          ],
                        ]
                      )
                    }
                  >
                    <Download className="w-4 h-4 mr-2" /> Enrollment CSV
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      downloadCsv(
                        `coverage-${term.replace(/\s+/g, '-').toLowerCase()}.csv`,
                        ['Class', 'Subject', 'Coverage %', 'Expected %', 'Lessons'],
                        coverageRows.map((row) => [
                          row.classLevel,
                          row.subject,
                          row.coverage,
                          expectedCoverage,
                          row.lessons,
                        ])
                      )
                    }
                  >
                    <Download className="w-4 h-4 mr-2" /> Coverage CSV
                  </Button>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Active learners', value: enrollmentTotals.total, icon: Users },
                      {
                        label: attendanceWindow.fallback ? 'Recent attendance' : 'Term attendance',
                        value: attendanceOverall.rate !== null ? `${attendanceOverall.rate}%` : '—',
                        icon: CalendarCheck,
                      },
                      {
                        label: 'Overall coverage',
                        value: overallCoverage !== null ? `${overallCoverage}%` : '—',
                        icon: BookOpenCheck,
                      },
                      { label: 'Teaching staff', value: teachingStaff, icon: GraduationCap },
                    ].map((card) => {
                      const Icon = card.icon;
                      return (
                        <Card key={card.label} className="bg-card border-border shadow-sm">
                          <CardContent className="pt-5">
                            <div className="flex items-center justify-between">
                              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                                {card.label}
                              </p>
                              <Icon className="w-4 h-4 text-primary" />
                            </div>
                            <p className="text-3xl font-bold text-foreground tabular-nums mt-1">
                              {card.value}
                            </p>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>

                  <Card className="bg-card border-border shadow-sm overflow-hidden">
                    <CardHeader className="pb-3 flex flex-row items-center justify-between">
                      <CardTitle className="text-lg">Enrollment by class</CardTitle>
                      <Badge variant="outline">
                        {enrollmentTotals.female} F · {enrollmentTotals.male} M
                        {enrollmentTotals.unknown ? ` · ${enrollmentTotals.unknown} unknown` : ''}
                      </Badge>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                      <table className="w-full min-w-[520px] text-sm">
                        <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Class</th>
                            <th className="px-4 py-2.5 font-semibold text-right">Female</th>
                            <th className="px-4 py-2.5 font-semibold text-right">Male</th>
                            <th className="px-4 py-2.5 font-semibold text-right">Unknown</th>
                            <th className="px-4 py-2.5 font-semibold text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {enrollment.map((row) => (
                            <tr key={row.class} className="border-t border-border">
                              <td className="px-4 py-2.5 font-medium text-foreground">{row.class}</td>
                              <td className="px-4 py-2.5 text-right tabular-nums">{row.female}</td>
                              <td className="px-4 py-2.5 text-right tabular-nums">{row.male}</td>
                              <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">
                                {row.unknown}
                              </td>
                              <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{row.total}</td>
                            </tr>
                          ))}
                          <tr className="border-t border-border bg-muted/20 font-semibold">
                            <td className="px-4 py-2.5">Total</td>
                            <td className="px-4 py-2.5 text-right tabular-nums">{enrollmentTotals.female}</td>
                            <td className="px-4 py-2.5 text-right tabular-nums">{enrollmentTotals.male}</td>
                            <td className="px-4 py-2.5 text-right tabular-nums">{enrollmentTotals.unknown}</td>
                            <td className="px-4 py-2.5 text-right tabular-nums">{enrollmentTotals.total}</td>
                          </tr>
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>

                  <Card className="bg-card border-border shadow-sm overflow-hidden">
                    <CardHeader className="pb-3 flex flex-row items-center justify-between">
                      <CardTitle className="text-lg">Attendance by class</CardTitle>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {attendanceWindow.label}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            downloadCsv(
                              'attendance-30-days.csv',
                              ['Class', 'Recorded', 'Present', 'Late', 'Absent', 'Excused', 'Rate %'],
                              attendanceRows.map((row) => [
                                row.classLevel,
                                row.total,
                                row.present,
                                row.late,
                                row.absent,
                                row.excused,
                                row.rate,
                              ])
                            )
                          }
                        >
                          <Download className="w-3.5 h-3.5 mr-1" /> CSV
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                      {attendanceRows.length === 0 ? (
                        <p className="px-4 py-6 text-sm text-muted-foreground">
                          No attendance recorded in this window.
                        </p>
                      ) : (
                        <table className="w-full min-w-[620px] text-sm">
                          <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                            <tr>
                              <th className="px-4 py-2.5 font-semibold">Class</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Present</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Late</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Absent</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Excused</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Rate</th>
                            </tr>
                          </thead>
                          <tbody>
                            {attendanceRows.map((row) => (
                              <tr key={row.classLevel} className="border-t border-border">
                                <td className="px-4 py-2.5 font-medium text-foreground">{row.classLevel}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.present}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.late}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.absent}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.excused}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums font-semibold">
                                  {row.rate}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="bg-card border-border shadow-sm overflow-hidden">
                    <CardHeader className="pb-3 flex flex-row items-center justify-between">
                      <CardTitle className="text-lg">Syllabus coverage by class and subject</CardTitle>
                      <span className="text-xs text-muted-foreground">
                        Expected {expectedCoverage}% · {term}
                      </span>
                    </CardHeader>
                    <CardContent className="p-0 overflow-x-auto">
                      <table className="w-full min-w-[560px] text-sm">
                        <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Class</th>
                            <th className="px-4 py-2.5 font-semibold">Subject</th>
                            <th className="px-4 py-2.5 font-semibold text-right">Lessons</th>
                            <th className="px-4 py-2.5 font-semibold text-right">Coverage</th>
                            <th className="px-4 py-2.5 font-semibold text-right">Gap</th>
                          </tr>
                        </thead>
                        <tbody>
                          {coverageRows.map((row) => {
                            const gap = expectedCoverage - row.coverage;
                            return (
                              <tr key={`${row.classLevel}-${row.subject}`} className="border-t border-border">
                                <td className="px-4 py-2 font-medium text-foreground">{row.classLevel}</td>
                                <td className="px-4 py-2 text-muted-foreground">{row.subject}</td>
                                <td className="px-4 py-2 text-right tabular-nums">{row.lessons}</td>
                                <td className="px-4 py-2 text-right tabular-nums font-semibold">
                                  {row.coverage}%
                                </td>
                                <td className="px-4 py-2 text-right">
                                  <Badge
                                    variant="outline"
                                    className={
                                      gap > 10 ? 'text-critical border-critical/30' : 'text-muted-foreground'
                                    }
                                  >
                                    {gap > 0 ? `-${gap}` : `+${Math.abs(gap)}`}
                                  </Badge>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-card border-border shadow-sm overflow-hidden">
                      <CardHeader className="pb-3 flex flex-row items-center justify-between">
                        <CardTitle className="text-lg">Teacher workload</CardTitle>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            downloadCsv(
                              'teacher-workload.csv',
                              ['Teacher', 'Periods/week', 'Classes', 'Subjects'],
                              workload.map((row) => [
                                row.name,
                                row.periods,
                                row.classes.join(' '),
                                row.subjects.join(' '),
                              ])
                            )
                          }
                        >
                          <Download className="w-3.5 h-3.5 mr-1" /> CSV
                        </Button>
                      </CardHeader>
                      <CardContent className="p-0">
                        {workload.length === 0 ? (
                          <p className="px-4 py-6 text-sm text-muted-foreground">
                            No teachers assigned in the timetable yet.
                          </p>
                        ) : (
                          <div className="max-h-80 overflow-y-auto">
                            <table className="w-full text-sm">
                              <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground sticky top-0">
                                <tr>
                                  <th className="px-4 py-2.5 font-semibold">Teacher</th>
                                  <th className="px-4 py-2.5 font-semibold text-right">Periods</th>
                                  <th className="px-4 py-2.5 font-semibold">Subjects</th>
                                </tr>
                              </thead>
                              <tbody>
                                {workload.map((row) => (
                                  <tr key={row.teacherId} className="border-t border-border">
                                    <td className="px-4 py-2.5">
                                      <p className="font-medium text-foreground">{row.name}</p>
                                      <p className="text-xs text-muted-foreground">{row.classes.join(', ')}</p>
                                    </td>
                                    <td className="px-4 py-2.5 text-right tabular-nums">{row.periods}</td>
                                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                                      {row.subjects.join(', ')}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card className="bg-card border-border shadow-sm overflow-hidden">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg">Assessment averages</CardTitle>
                      </CardHeader>
                      <CardContent className="p-0">
                        {assessmentRows.length === 0 ? (
                          <p className="px-4 py-6 text-sm text-muted-foreground">
                            No assessments recorded for {term}.
                          </p>
                        ) : (
                          <table className="w-full text-sm">
                            <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                              <tr>
                                <th className="px-4 py-2.5 font-semibold">Subject</th>
                                <th className="px-4 py-2.5 font-semibold text-right">Average</th>
                                <th className="px-4 py-2.5 font-semibold text-right">Pass rate</th>
                              </tr>
                            </thead>
                            <tbody>
                              {assessmentRows.map((row) => (
                                <tr key={row.subject} className="border-t border-border">
                                  <td className="px-4 py-2.5 font-medium text-foreground">{row.subject}</td>
                                  <td className="px-4 py-2.5 text-right tabular-nums">{row.average}%</td>
                                  <td className="px-4 py-2.5 text-right tabular-nums">
                                    {row.passRate !== null ? `${row.passRate}%` : '—'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Coverage is measured from logged lessons against the syllabus topics for the
                    selected term. Enrollment counts active learners only; transferred, graduated and
                    dropped learners stay in their historical records.
                  </p>
                </>
              )}
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
};

export default ReportsPage;
