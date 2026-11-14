import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  Mail,
  Phone,
  UserRound,
  ClipboardCheck,
  FileText,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StudentFormModal from '@/components/StudentFormModal';
import pb from '@/lib/pocketbaseClient';
import { loadStudentResults, loadStudentSubmissions } from '@/lib/students';
import { loadStudentAttendance } from '@/lib/attendance';
import { ATTENDANCE_LABELS, summarizeAttendance } from '@/lib/attendanceStats';
import { scorePercent, summarizeStudent } from '@/lib/studentStats';
import { buildTopicMastery, masteryBand } from '@/lib/mastery';
import { toast } from 'sonner';

const statusBadge = (homework, submission) => {
  if (!submission) {
    return <Badge variant="outline" className="text-muted-foreground">Not recorded</Badge>;
  }
  if (submission.submitted) {
    return <Badge className="bg-success/15 text-success border-success/25">Submitted</Badge>;
  }
  const due = new Date(homework.due_date);
  const overdue = due < new Date();
  return (
    <Badge
      variant="outline"
      className={overdue ? 'text-destructive border-destructive/30' : 'text-warning border-warning/30'}
    >
      {overdue ? 'Missed' : 'Pending'}
    </Badge>
  );
};

const StudentProfilePage = () => {
  const { id } = useParams();
  const { schoolId } = useAuth();

  const [student, setStudent] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [homework, setHomework] = useState([]);
  const [results, setResults] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [topicMastery, setTopicMastery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  const load = async () => {
    if (!schoolId || !id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const studentRecord = await pb.collection('st_students').getOne(id, { $autoCancel: false });
      const classFilter = pb.filter('school_id = {:schoolId} && class = {:classLevel}', {
        schoolId,
        classLevel: studentRecord.class,
      });

      const [assessmentRows, homeworkRows, resultRows, submissionRows, attendanceRows, promotionRows] = await Promise.all([
        pb.collection('st_assessments').getFullList({
          filter: classFilter,
          sort: '-date',
          $autoCancel: false,
        }),
        pb.collection('st_homework').getFullList({
          filter: classFilter,
          sort: '-given_date',
          $autoCancel: false,
        }),
        loadStudentResults({ schoolId, studentId: id }),
        loadStudentSubmissions({ schoolId, studentId: id }),
        loadStudentAttendance({ schoolId, studentId: id }),
        pb.collection('st_promotions').getFullList({
          filter: pb.filter('student_id = {:studentId}', { studentId: id }),
          sort: '-promoted_on',
          $autoCancel: false,
        }),
      ]);

      const questionResults = await pb.collection('st_question_results').getFullList({
        filter: pb.filter('student_id = {:studentId}', { studentId: id }),
        $autoCancel: false,
      });

      let questionRows = [];
      if (questionResults.length > 0) {
        const questionIds = [...new Set(questionResults.map((row) => row.question_id))];
        const idFilter = questionIds.map((questionId) => `id = "${questionId}"`).join(' || ');
        questionRows = await pb.collection('st_exam_questions').getFullList({
          filter: `(${idFilter})`,
          $autoCancel: false,
        });
      }

      setTopicMastery(
        buildTopicMastery({
          questions: questionRows,
          results: questionResults,
          students: [studentRecord],
        })
      );

      setStudent(studentRecord);
      setAssessments(assessmentRows);
      setHomework(homeworkRows);
      setResults(resultRows);
      setSubmissions(submissionRows);
      setAttendance(attendanceRows);
      setPromotions(promotionRows);
    } catch (error) {
      console.error('Failed to load student profile:', error);
      toast.error('Failed to load the student profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId, id]);

  const assessmentsById = useMemo(
    () => new Map(assessments.map((assessment) => [assessment.id, assessment])),
    [assessments]
  );
  const homeworkById = useMemo(
    () => new Map(homework.map((entry) => [entry.id, entry])),
    [homework]
  );

  const summary = useMemo(
    () => summarizeStudent({ results, assessmentsById, submissions, homeworkById }),
    [results, assessmentsById, submissions, homeworkById]
  );

  const attendanceSummary = useMemo(
    () => summarizeAttendance(attendance.map((record) => ({ status: record.status }))),
    [attendance]
  );

  const scoredResults = useMemo(
    () =>
      results
        .map((result) => {
          const assessment = assessmentsById.get(result.assessment_id);
          return {
            ...result,
            assessment,
            percent: scorePercent(result.score, assessment?.max_score),
          };
        })
        .filter((result) => result.percent !== null)
        .sort(
          (a, b) =>
            new Date(b.assessment?.date || 0) - new Date(a.assessment?.date || 0)
        ),
    [results, assessmentsById]
  );

  const subjectBreakdown = useMemo(() => {
    const groups = new Map();
    scoredResults.forEach((result) => {
      const subject = result.assessment?.subject || 'General';
      const bucket = groups.get(subject) || { subject, sum: 0, count: 0 };
      bucket.sum += result.percent;
      bucket.count += 1;
      groups.set(subject, bucket);
    });
    return [...groups.values()]
      .map((entry) => ({ subject: entry.subject, average: Math.round(entry.sum / entry.count) }))
      .sort((a, b) => a.subject.localeCompare(b.subject));
  }, [scoredResults]);

  const submissionByHomework = useMemo(
    () => new Map(submissions.map((submission) => [submission.homework_id, submission])),
    [submissions]
  );

  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center p-8">
          <Card className="max-w-md w-full text-center p-8 space-y-4">
            <UserRound className="w-12 h-12 text-muted-foreground mx-auto" />
            <p className="text-lg text-foreground">Student not found</p>
            <Button asChild variant="outline">
              <Link to="/students">Back to students</Link>
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`${student.name} - SyllaTrack`}</title>
        <meta name="description" content="Individual learner performance and homework record." />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
              <div>
                <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 text-muted-foreground">
                  <Link to={`/students?class=${encodeURIComponent(student.class)}`}>
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back to {student.class} students
                  </Link>
                </Button>

                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-primary/15 text-primary flex items-center justify-center text-2xl font-bold shrink-0">
                      {student.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h1 className="text-3xl font-bold text-foreground">{student.name}</h1>
                      <p className="text-muted-foreground">
                        {student.class}
                        {student.admission_no ? ` · ${student.admission_no}` : ''}
                        {student.status === 'archived' ? ' · archived' : ''}
                      </p>
                      <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                        {student.guardian_name && (
                          <span className="inline-flex items-center gap-1.5">
                            <UserRound className="w-4 h-4" /> {student.guardian_name}
                          </span>
                        )}
                        {student.guardian_phone && (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="w-4 h-4" /> {student.guardian_phone}
                          </span>
                        )}
                        {student.notes && (
                          <span className="inline-flex items-center gap-1.5">
                            <Mail className="w-4 h-4" /> {student.notes}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={() => setEditOpen(true)}>Edit student</Button>
                  </div>
                </div>
              </div>

              <Card className="bg-card border-border shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Learner record</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">LIN</p>
                    <p className="text-sm font-medium text-foreground font-mono">{student.lin || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Sex</p>
                    <p className="text-sm font-medium text-foreground capitalize">{student.sex || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Date of birth</p>
                    <p className="text-sm font-medium text-foreground">
                      {student.date_of_birth ? new Date(student.date_of_birth).toLocaleDateString() : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Admitted</p>
                    <p className="text-sm font-medium text-foreground">
                      {student.admission_date ? new Date(student.admission_date).toLocaleDateString() : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Enrollment</p>
                    <p className="text-sm font-medium text-foreground capitalize">
                      {student.enrollment_status || 'active'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Exit</p>
                    <p className="text-sm font-medium text-foreground">
                      {student.exit_date
                        ? new Date(student.exit_date).toLocaleDateString()
                        : student.exit_reason || '—'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {promotions.length > 0 && (
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">Promotion history</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {promotions.map((promotion) => (
                      <div key={promotion.id} className="flex flex-wrap items-center gap-2 text-sm">
                        <Badge variant="outline" className="font-mono text-xs">
                          {promotion.academic_year || '—'}
                        </Badge>
                        <span className="text-foreground">
                          {promotion.from_class || '—'} → {promotion.to_class || '—'}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {promotion.promoted_on
                            ? new Date(promotion.promoted_on).toLocaleDateString()
                            : ''}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {topicMastery && topicMastery.topics.length > 0 && (
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="pb-3 flex flex-row items-center justify-between">
                    <CardTitle className="text-lg">Topic mastery</CardTitle>
                    <span className="text-xs text-muted-foreground">
                      Overall{' '}
                      {topicMastery.students[0]?.overall.percent !== null &&
                      topicMastery.students[0]?.overall.percent !== undefined
                        ? `${topicMastery.students[0].overall.percent}%`
                        : '—'}
                    </span>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                    {topicMastery.topics.map((topic) => {
                      const cell = topicMastery.students[0]?.topics[topic.key];
                      const percent = cell?.percent ?? null;
                      const band = masteryBand(percent, 60);
                      return (
                        <div key={topic.key} className="space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-foreground">{topic.name}</span>
                            <span
                              className={
                                band === 'critical'
                                  ? 'text-critical tabular-nums'
                                  : 'text-muted-foreground tabular-nums'
                              }
                            >
                              {percent !== null ? `${percent}%` : '—'}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className={
                                band === 'secure'
                                  ? 'h-full bg-emerald-500'
                                  : band === 'developing'
                                    ? 'h-full bg-amber-500'
                                    : band === 'critical'
                                      ? 'h-full bg-red-500'
                                      : 'h-full bg-muted-foreground/20'
                              }
                              style={{ width: `${percent ?? 0}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              )}

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="pt-5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Average</p>
                    <p
                      className={`text-3xl font-bold tabular-nums mt-1 ${
                        summary.averagePercent !== null && summary.averagePercent < 50
                          ? 'text-critical'
                          : 'text-foreground'
                      }`}
                    >
                      {summary.averagePercent !== null ? `${summary.averagePercent}%` : '—'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {summary.assessmentsCount} assessment{summary.assessmentsCount === 1 ? '' : 's'}
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="pt-5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Pass rate</p>
                    <p className="text-3xl font-bold text-foreground tabular-nums mt-1">
                      {summary.passRate !== null ? `${summary.passRate}%` : '—'}
                    </p>
                    <p className="text-xs text-muted-foreground">At 50% or above</p>
                  </CardContent>
                </Card>
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="pt-5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Homework</p>
                    <p className="text-3xl font-bold text-foreground tabular-nums mt-1">
                      {summary.completionPercent !== null ? `${summary.completionPercent}%` : '—'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {summary.submittedCount}/{summary.homeworkCount} submitted
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="pt-5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Status</p>
                    <div className="mt-2">
                      {summary.atRisk ? (
                        <Badge className="bg-warning/20 text-warning border-warning/30">
                          <AlertTriangle className="w-3.5 h-3.5 mr-1" /> At risk
                        </Badge>
                      ) : summary.assessmentsCount > 0 || summary.homeworkCount > 0 ? (
                        <Badge className="bg-success/15 text-success border-success/25">
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> On track
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">No data yet</Badge>
                      )}
                    </div>
                    {summary.atRisk && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Average below 50% or homework completion below 60%.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>

              {subjectBreakdown.length > 0 && (
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg">By subject</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {subjectBreakdown.map((entry) => (
                      <div key={entry.subject} className="rounded-lg border border-border bg-background p-3">
                        <p className="text-xs text-muted-foreground">{entry.subject}</p>
                        <p
                          className={`text-2xl font-bold tabular-nums ${
                            entry.average < 50 ? 'text-critical' : 'text-foreground'
                          }`}
                        >
                          {entry.average}%
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              <Card className="bg-card border-border shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg">Attendance</CardTitle>
                  <span className="text-xs text-muted-foreground">
                    {attendance.length} day{attendance.length === 1 ? '' : 's'} recorded
                  </span>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="rounded-lg border border-border bg-background p-3">
                      <p className="text-xs text-muted-foreground">Rate</p>
                      <p className="text-2xl font-bold tabular-nums text-foreground">
                        {attendanceSummary.rate !== null ? `${attendanceSummary.rate}%` : '—'}
                      </p>
                    </div>
                    {['present', 'late', 'absent', 'excused'].map((status) => (
                      <div key={status} className="rounded-lg border border-border bg-background p-3">
                        <p className="text-xs text-muted-foreground">{ATTENDANCE_LABELS[status]}</p>
                        <p className="text-2xl font-bold tabular-nums text-foreground">
                          {attendanceSummary[status]}
                        </p>
                      </div>
                    ))}
                  </div>

                  {attendance.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {attendance.slice(0, 12).map((record) => {
                        const tone =
                          record.status === 'present'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : record.status === 'late'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : record.status === 'excused'
                                ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                                : 'bg-red-500/15 text-red-300 border-red-500/30';
                        return (
                          <span
                            key={record.id}
                            title={`${new Date(record.date).toLocaleDateString()} · ${ATTENDANCE_LABELS[record.status]}`}
                            className={`text-[11px] px-2 py-1 rounded border ${tone}`}
                          >
                            {new Date(record.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            {' · '}
                            {ATTENDANCE_LABELS[record.status]}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No attendance recorded yet. Take the register from the Attendance page.
                    </p>
                  )}
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <ClipboardCheck className="w-5 h-5 text-primary" /> Assessment history
                    </CardTitle>
                    <span className="text-xs text-muted-foreground">{scoredResults.length} scored</span>
                  </CardHeader>
                  <CardContent className="p-0">
                    {scoredResults.length === 0 ? (
                      <div className="py-10 px-6 text-center text-sm text-muted-foreground">
                        No learner-level marks yet. Record them from the Assessments page.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[420px] text-sm">
                          <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                            <tr>
                              <th className="px-4 py-2.5 font-semibold">Assessment</th>
                              <th className="px-4 py-2.5 font-semibold">Date</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Score</th>
                              <th className="px-4 py-2.5 font-semibold text-right">%</th>
                            </tr>
                          </thead>
                          <tbody>
                            {scoredResults.map((result) => (
                              <tr key={result.id} className="border-t border-border">
                                <td className="px-4 py-2.5">
                                  <p className="font-medium text-foreground">
                                    {result.assessment?.topic_name || 'Assessment'}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    {result.assessment?.subject || '—'}
                                  </p>
                                </td>
                                <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">
                                  {result.assessment?.date
                                    ? new Date(result.assessment.date).toLocaleDateString()
                                    : '—'}
                                </td>
                                <td className="px-4 py-2.5 text-right tabular-nums">
                                  {result.score}/{result.assessment?.max_score ?? '—'}
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                  <span
                                    className={`font-semibold tabular-nums ${
                                      result.percent < 50 ? 'text-critical' : 'text-success'
                                    }`}
                                  >
                                    {result.percent}%
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileText className="w-5 h-5 text-primary" /> Homework
                    </CardTitle>
                    <span className="text-xs text-muted-foreground">This class</span>
                  </CardHeader>
                  <CardContent className="p-0">
                    {homework.length === 0 ? (
                      <div className="py-10 px-6 text-center text-sm text-muted-foreground">
                        No homework assigned to {student.class} yet.
                      </div>
                    ) : (
                      <div className="max-h-[420px] overflow-y-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground sticky top-0">
                            <tr>
                              <th className="px-4 py-2.5 font-semibold">Homework</th>
                              <th className="px-4 py-2.5 font-semibold">Due</th>
                              <th className="px-4 py-2.5 font-semibold">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {homework.map((entry) => {
                              const submission = submissionByHomework.get(entry.id);
                              return (
                                <tr key={entry.id} className="border-t border-border">
                                  <td className="px-4 py-2.5">
                                    <p className="font-medium text-foreground">{entry.title}</p>
                                    <p className="text-xs text-muted-foreground">{entry.subject}</p>
                                  </td>
                                  <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">
                                    {entry.due_date ? new Date(entry.due_date).toLocaleDateString() : '—'}
                                  </td>
                                  <td className="px-4 py-2.5">
                                    <div className="flex items-center gap-2">
                                      {statusBadge(entry, submission)}
                                      {submission?.marked && submission.score !== null && (
                                        <span className="text-xs tabular-nums text-muted-foreground">
                                          {submission.score}%
                                        </span>
                                      )}
                                    </div>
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
              </div>
            </div>
          </main>
          <Footer />
        </div>
      </div>

      <StudentFormModal
        open={editOpen}
        student={student}
        classLevel={student.class}
        onClose={() => setEditOpen(false)}
        onSaved={load}
      />
    </>
  );
};

export default StudentProfilePage;
