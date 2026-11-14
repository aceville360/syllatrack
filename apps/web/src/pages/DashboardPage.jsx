import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  BookOpen,
  FileX,
  TrendingDown,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CalendarCheck,
  Flame,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { useAcademic } from '@/contexts/AcademicContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';
import {
  CLASS_LEVELS,
  SUBJECTS,
  coverageForTopics,
  loadTopicIndex,
} from '@/lib/curriculum';
import { loadSchoolResults, loadSchoolSubmissions, loadStudents } from '@/lib/students';
import { summarizeStudent } from '@/lib/studentStats';
import { loadAttendanceRange } from '@/lib/attendance';
import { formatDateKey, lastSchoolDays, summarizeAttendance } from '@/lib/attendanceStats';
import { toast } from 'sonner';

const EMPTY_STATS = {
  lessonsLogged: 0,
  unmarkedHomework: 0,
  lowAssessments: 0,
  classesBehind: 0,
  classSubjectPairs: 0,
};

const DashboardPage = () => {
  const { currentUser, schoolId } = useAuth();
  const { term, week, totalWeeks, expectedCoverage } = useAcademic();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [subjectCoverage, setSubjectCoverage] = useState([]);
  const [recentLessons, setRecentLessons] = useState([]);
  const [attention, setAttention] = useState([]);
  const [atRiskLearners, setAtRiskLearners] = useState([]);
  const [attendanceToday, setAttendanceToday] = useState({
    rate: null,
    total: 0,
    attended: 0,
    day: null,
  });

  const isTeacher = currentUser?.role === 'teacher';
  const isHod = currentUser?.role === 'hod';

  useEffect(() => {
    if (!schoolId) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const periodFilter = pb.filter('school_id = {:schoolId} && term = {:term}', {
          schoolId,
          term,
        });

        const attendanceDayKey = lastSchoolDays(1)[0];

        const [lessonLogs, assessments, homework, classesData, topicIndex, studentRows, allResults, allSubmissions, attendanceRows] = await Promise.all([
          pb.collection('st_lesson_logs').getFullList({ filter: periodFilter, sort: '-date', $autoCancel: false }),
          pb.collection('st_assessments').getFullList({ filter: periodFilter, sort: '-date', $autoCancel: false }),
          pb.collection('st_homework').getFullList({ filter: periodFilter, sort: '-given_date', $autoCancel: false }),
          pb.collection('st_classes').getFullList({
            filter: pb.filter('school_id = {:schoolId}', { schoolId }),
            sort: 'name',
            $autoCancel: false,
          }),
          loadTopicIndex({ schoolId, term }),
          loadStudents({ schoolId }),
          loadSchoolResults(schoolId),
          loadSchoolSubmissions(schoolId),
          loadAttendanceRange({
            schoolId,
            fromDate: attendanceDayKey,
            toDate: attendanceDayKey,
            classLevel: isTeacher ? currentUser.class : undefined,
          }),
        ]);

        if (cancelled) return;

        const scoped = (record) => {
          if (isTeacher) return record.subject === currentUser.subject;
          if (isHod) return record.subject === currentUser.subject;
          return true;
        };

        const scopedLogs = lessonLogs.filter(scoped);
        const scopedAssessments = assessments.filter(scoped);
        const scopedHomework = homework.filter(scoped);

        const lowAssessments = scopedAssessments.filter(
          (assessment) => Number(assessment.max_score) > 0 && assessment.avg_score / assessment.max_score < 0.5
        );
        const unmarkedHomework = scopedHomework.filter((entry) => !entry.marked_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const overdueHomework = unmarkedHomework.filter((entry) => {
          const due = new Date(entry.due_date);
          return !Number.isNaN(due.getTime()) && due < today;
        });

        // Compare each class/subject pair against the expected pace for the
        // selected week, using the same syllabus the rest of the app shows.
        const classes = classesData.length > 0 ? classesData.map((entry) => entry.name) : CLASS_LEVELS;
        const pairs = [];

        classes.forEach((classLevel) => {
          SUBJECTS.forEach((subject) => {
            if (isTeacher && (classLevel !== currentUser.class || subject !== currentUser.subject)) return;
            if (isHod && subject !== currentUser.subject) return;

            const topics = topicIndex.get(classLevel, subject);
            if (!topics || topics.length === 0) return;

            const pairLogs = lessonLogs.filter(
              (entry) => entry.class === classLevel && entry.subject === subject
            );
            const coverage = coverageForTopics(topics, pairLogs);

            pairs.push({
              classLevel,
              subject,
              coverage,
              gap: expectedCoverage - coverage,
              lessons: pairLogs.length,
            });
          });
        });

        const behindPairs = pairs
          .filter((pair) => pair.gap > 10)
          .sort((a, b) => b.gap - a.gap);

        const bySubject = SUBJECTS.map((subject) => {
          const subjectPairs = pairs.filter((pair) => pair.subject === subject);
          const coverage = subjectPairs.length
            ? Math.round(subjectPairs.reduce((sum, pair) => sum + pair.coverage, 0) / subjectPairs.length)
            : 0;
          return { subject: subject.replace('Social Studies', 'SST'), fullSubject: subject, coverage };
        }).filter((entry) => pairs.some((pair) => pair.subject === entry.fullSubject));

        const attentionItems = [];
        behindPairs.slice(0, 3).forEach((pair) => {
          attentionItems.push({
            id: `coverage-${pair.classLevel}-${pair.subject}`,
            type: 'coverage',
            title: `${pair.classLevel} ${pair.subject} is ${pair.gap}% behind`,
            detail: `${pair.coverage}% covered vs ${expectedCoverage}% expected by week ${week}`,
          });
        });
        overdueHomework.slice(0, 2).forEach((entry) => {
          attentionItems.push({
            id: `homework-${entry.id}`,
            type: 'homework',
            title: `Homework overdue: ${entry.title}`,
            detail: `${entry.class} ${entry.subject} · due ${new Date(entry.due_date).toLocaleDateString()}`,
          });
        });
        lowAssessments.slice(0, 2).forEach((entry) => {
          attentionItems.push({
            id: `assessment-${entry.id}`,
            type: 'assessment',
            title: `Low score in ${entry.topic_name || 'assessment'}`,
            detail: `${entry.class} ${entry.subject} · ${Math.round((entry.avg_score / entry.max_score) * 100)}% average`,
          });
        });

        const matchesSubject = (entry) =>
          !(isTeacher || isHod) || entry.subject === currentUser.subject;

        const termAssessmentsById = new Map(
          assessments.filter(matchesSubject).map((entry) => [entry.id, entry])
        );
        const termHomeworkById = new Map(
          homework.filter(matchesSubject).map((entry) => [entry.id, entry])
        );

        const relevantStudents = studentRows.filter((student) => {
          if (isTeacher && student.class !== currentUser.class) return false;
          return true;
        });

        const riskLearners = relevantStudents
          .map((student) => {
            const studentResults = allResults.filter(
              (result) =>
                result.student_id === student.id && termAssessmentsById.has(result.assessment_id)
            );
            const studentSubmissions = allSubmissions.filter(
              (submission) =>
                submission.student_id === student.id &&
                termHomeworkById.has(submission.homework_id)
            );

            return {
              student,
              ...summarizeStudent({
                results: studentResults,
                assessmentsById: termAssessmentsById,
                submissions: studentSubmissions,
                homeworkById: termHomeworkById,
              }),
            };
          })
          .filter((entry) => entry.atRisk)
          .sort((a, b) => (a.averagePercent ?? 100) - (b.averagePercent ?? 100))
          .slice(0, 5);

        setAtRiskLearners(riskLearners);
        const todaySummary = summarizeAttendance(
          attendanceRows.map((record) => ({ status: record.status }))
        );
        setAttendanceToday({
          rate: todaySummary.rate,
          total: todaySummary.total,
          attended: todaySummary.attended,
          day: attendanceDayKey,
        });
        setStats({
          lessonsLogged: scopedLogs.length,
          unmarkedHomework: unmarkedHomework.length,
          lowAssessments: lowAssessments.length,
          classesBehind: behindPairs.length,
          classSubjectPairs: pairs.length,
        });
        setSubjectCoverage(bySubject);
        setRecentLessons(scopedLogs.slice(0, 5));
        setAttention(attentionItems);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        toast.error('Failed to load dashboard metrics');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchDashboardData();

    return () => {
      cancelled = true;
    };
  }, [schoolId, term, week, currentUser, expectedCoverage, isTeacher, isHod]);

  const statCards = useMemo(
    () => [
      {
        label: 'Lessons logged',
        value: stats.lessonsLogged,
        hint: `${term} · week ${week}`,
        icon: BookOpen,
        tone: 'text-primary',
      },
      {
        label: 'Unmarked homework',
        value: stats.unmarkedHomework,
        hint: 'Across the selected term',
        icon: FileX,
        tone: 'text-warning',
      },
      {
        label: 'Low assessments',
        value: stats.lowAssessments,
        hint: 'Average below 50%',
        icon: TrendingDown,
        tone: 'text-critical',
      },
      {
        label: 'Classes behind',
        value: stats.classesBehind,
        hint: `Of ${stats.classSubjectPairs} class/subject pairs`,
        icon: AlertTriangle,
        tone: 'text-warning',
      },
    ],
    [stats, term, week]
  );

  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Dashboard - SyllaTrack</title>
        <meta name="description" content="Curriculum coverage, homework and assessment health for your school." />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
                  <p className="text-muted-foreground flex items-center gap-2 mt-1">
                    <CalendarDays className="w-4 h-4" />
                    {term} · Week {week} of {totalWeeks} · {expectedCoverage}% expected pace
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline">
                    <Link to="/mastery">
                      <Flame className="w-4 h-4 mr-2" /> Mastery dashboard
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/curriculum-overview">
                      Open curriculum hub <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                </div>
              </div>

              <Card className="bg-card border-border shadow-sm">
                <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                      <CalendarCheck className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {attendanceToday.day === formatDateKey(new Date())
                          ? 'Attendance today'
                          : `Attendance · ${attendanceToday.day
                              ? new Date(`${attendanceToday.day}T12:00:00`).toLocaleDateString(undefined, {
                                  weekday: 'short',
                                  day: 'numeric',
                                  month: 'short',
                                })
                              : 'last school day'}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {attendanceToday.total > 0
                          ? `${attendanceToday.rate}% · ${attendanceToday.attended}/${attendanceToday.total} learners attended`
                          : 'Not recorded yet for the last school day'}
                      </p>
                    </div>
                  </div>
                  <Button asChild size="sm" variant={attendanceToday.total > 0 ? 'outline' : 'default'}>
                    <Link to="/attendance">
                      {attendanceToday.total > 0 ? 'Open register' : 'Take attendance'}
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {statCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Card key={card.label} className="bg-card border-border shadow-sm">
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">{card.label}</CardTitle>
                        <Icon className={`w-4 h-4 ${card.tone}`} />
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold text-foreground tabular-nums">{card.value}</div>
                        <p className="text-xs text-muted-foreground mt-1">{card.hint}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 bg-card border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg">Coverage by subject</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {subjectCoverage.length === 0 ? (
                      <div className="h-[260px] flex items-center justify-center text-sm text-muted-foreground">
                        No class/subject pairs are set up yet.
                      </div>
                    ) : (
                      <div className="h-[260px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={subjectCoverage} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                            <XAxis dataKey="subject" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                            <Tooltip
                              cursor={{ fill: 'hsl(var(--muted))' }}
                              contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                              formatter={(value) => `${value}%`}
                            />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                            <Bar dataKey="coverage" name="Actual coverage" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} barSize={42} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-card border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg">Needs attention</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {attention.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Everything is on track for {term} week {week}.
                      </p>
                    ) : (
                      attention.map((item) => (
                        <div key={item.id} className="rounded-lg border border-border bg-background p-3">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-foreground">{item.title}</p>
                            <Badge variant="outline" className="text-[10px] uppercase shrink-0">
                              {item.type}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">{item.detail}</p>
                        </div>
                      ))
                    )}
                    <Button asChild variant="ghost" className="w-full justify-between">
                      <Link to="/alerts">
                        View all alerts <ArrowRight className="w-4 h-4" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg">At-risk learners</CardTitle>
                    <Button asChild variant="ghost" size="sm">
                      <Link to="/students">All students</Link>
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {atRiskLearners.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No learners are flagged for {term}: everyone with recorded marks is above
                        50% and completing homework.
                      </p>
                    ) : (
                      atRiskLearners.map((entry) => (
                        <div
                          key={entry.student.id}
                          className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background px-3 py-2"
                        >
                          <div className="min-w-0">
                            <Link
                              to={`/students/${entry.student.id}`}
                              className="text-sm font-medium text-foreground hover:text-primary truncate block"
                            >
                              {entry.student.name}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {entry.student.class}
                              {entry.averagePercent !== null ? ` · ${entry.averagePercent}% average` : ''}
                              {entry.completionPercent !== null
                                ? ` · ${entry.completionPercent}% homework`
                                : ''}
                            </p>
                          </div>
                          <Badge className="bg-warning/20 text-warning border-warning/30 shrink-0">
                            At risk
                          </Badge>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-card border-border shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg">Recent lessons</CardTitle>
                    <Button asChild variant="ghost" size="sm">
                      <Link to="/lesson-log">Lesson log</Link>
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {recentLessons.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        No lessons have been logged for {term} yet.
                      </p>
                    ) : (
                      recentLessons.map((lesson) => (
                        <div key={lesson.id} className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background px-3 py-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{lesson.subtopic}</p>
                            <p className="text-xs text-muted-foreground">
                              {lesson.class} {lesson.subject} · {new Date(lesson.date).toLocaleDateString()}
                            </p>
                          </div>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {lesson.duration_mins ? `${lesson.duration_mins} min` : ''}
                          </span>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="text-xs text-muted-foreground">
                Overall coverage is calculated from logged lessons against the syllabus for each
                class and subject.
              </div>
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
};

export default DashboardPage;
