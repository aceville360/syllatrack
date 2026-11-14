import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Flame,
  ListChecks,
  AlertTriangle,
  ChevronRight,
  Target,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAcademic } from '@/contexts/AcademicContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ExamMappingDialog from '@/components/ExamMappingDialog';
import pb from '@/lib/pocketbaseClient';
import { CLASS_LEVELS, SUBJECTS } from '@/lib/curriculum';
import { loadStudents } from '@/lib/students';
import {
  buildInterventionGroups,
  buildTopicMastery,
  masteryTone,
  studentMasteryTopics,
} from '@/lib/mastery';
import { toast } from 'sonner';

const THRESHOLD = 60;

const MasteryPage = () => {
  const { currentUser, schoolId } = useAuth();
  const { term } = useAcademic();

  const [classes, setClasses] = useState(CLASS_LEVELS);
  const [selectedClass, setSelectedClass] = useState(
    currentUser?.class || CLASS_LEVELS[0]
  );
  const [selectedSubject, setSelectedSubject] = useState('Science');
  const [assessments, setAssessments] = useState([]);
  const [selectedAssessment, setSelectedAssessment] = useState('all');
  const [students, setStudents] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mappingOpen, setMappingOpen] = useState(false);
  const [detailStudent, setDetailStudent] = useState(null);

  useEffect(() => {
    if (!schoolId) return;
    pb.collection('st_classes')
      .getFullList({
        filter: pb.filter('school_id = {:schoolId}', { schoolId }),
        sort: 'name',
        $autoCancel: false,
      })
      .then((rows) => {
        if (rows.length > 0) setClasses(rows.map((row) => row.name));
      })
      .catch(() => {});
  }, [schoolId]);

  const load = async () => {
    if (!schoolId) return;
    setLoading(true);
    try {
      const [assessmentRows, studentRows] = await Promise.all([
        pb.collection('st_assessments').getFullList({
          filter: pb.filter(
            'school_id = {:schoolId} && class = {:class} && subject = {:subject} && term = {:term}',
            { schoolId, class: selectedClass, subject: selectedSubject, term }
          ),
          sort: '-date',
          $autoCancel: false,
        }),
        loadStudents({ schoolId, classLevel: selectedClass, enrollmentStatus: 'active' }),
      ]);

      setAssessments(assessmentRows);
      setStudents(studentRows);

      const chosen =
        selectedAssessment !== 'all' &&
        assessmentRows.some((row) => row.id === selectedAssessment)
          ? selectedAssessment
          : 'all';
      setSelectedAssessment(chosen);

      const ids =
        chosen === 'all'
          ? assessmentRows.map((row) => row.id)
          : [chosen];

      if (ids.length === 0) {
        setQuestions([]);
        setResults([]);
        return;
      }

      const idFilter = ids.map((id) => `assessment_id = "${id}"`).join(' || ');
      const [questionRows, resultRows] = await Promise.all([
        pb.collection('st_exam_questions').getFullList({
          filter: `(${idFilter})`,
          sort: 'assessment_id,order_index',
          $autoCancel: false,
        }),
        pb.collection('st_question_results').getFullList({
          filter: `(${idFilter})`,
          $autoCancel: false,
        }),
      ]);

      setQuestions(questionRows);
      setResults(resultRows);
    } catch (error) {
      console.error('Failed to load mastery data:', error);
      toast.error('Failed to load mastery data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId, selectedClass, selectedSubject, term, selectedAssessment]);

  const mastery = useMemo(
    () =>
      buildTopicMastery({
        questions,
        results,
        students,
      }),
    [questions, results, students]
  );

  const groups = useMemo(
    () =>
      buildInterventionGroups({
        mastery,
        threshold: THRESHOLD,
        className: selectedClass,
        subject: selectedSubject,
      }),
    [mastery, selectedClass, selectedSubject]
  );

  const assessmentForMapping = useMemo(() => {
    if (selectedAssessment !== 'all') {
      return assessments.find((row) => row.id === selectedAssessment) || null;
    }
    return assessments[0] || null;
  }, [assessments, selectedAssessment]);

  const mappedAssessmentIds = useMemo(
    () => new Set(questions.map((question) => question.assessment_id)),
    [questions]
  );

  const detailTopics = useMemo(
    () => (detailStudent ? studentMasteryTopics(mastery, detailStudent.id, THRESHOLD) : []),
    [detailStudent, mastery]
  );

  const detailRow = detailStudent
    ? mastery.students.find((row) => row.student.id === detailStudent.id)
    : null;

  return (
    <>
      <Helmet>
        <title>Mastery - SyllaTrack</title>
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Mastery dashboard</h1>
                  <p className="text-muted-foreground mt-1">
                    Question-level exam results mapped to {selectedClass} {selectedSubject} topics
                    for {term}. Mastery below {THRESHOLD}% is flagged for intervention.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => setMappingOpen(true)}
                    disabled={!assessmentForMapping}
                  >
                    <ListChecks className="w-4 h-4 mr-2" /> Map questions &amp; scores
                  </Button>
                </div>
              </div>

              <Card className="bg-card border-border shadow-sm">
                <CardContent className="pt-5 flex flex-wrap items-end gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Class</p>
                    <Select value={selectedClass} onValueChange={setSelectedClass}>
                      <SelectTrigger className="w-32 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {classes.map((classLevel) => (
                          <SelectItem key={classLevel} value={classLevel}>{classLevel}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Subject</p>
                    <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                      <SelectTrigger className="w-44 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SUBJECTS.map((subject) => (
                          <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Exam</p>
                    <Select value={selectedAssessment} onValueChange={setSelectedAssessment}>
                      <SelectTrigger className="w-64 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All mapped exams this term</SelectItem>
                        {assessments.map((assessment) => (
                          <SelectItem key={assessment.id} value={assessment.id}>
                            {assessment.topic_name || 'Assessment'} ·{' '}
                            {String(assessment.date || '').slice(0, 10)}
                            {mappedAssessmentIds.has(assessment.id) ? ' ✓' : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Badge variant="outline" className="mb-2">
                    {students.length} learners · {mastery.topics.length} topics
                  </Badge>
                </CardContent>
              </Card>

              {loading ? (
                <div className="flex items-center justify-center h-72">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : questions.length === 0 ? (
                <Card className="bg-card border-border shadow-sm border-dashed">
                  <CardContent className="py-16 text-center space-y-3">
                    <Flame className="w-12 h-12 text-muted-foreground mx-auto" />
                    <p className="text-lg text-foreground">No mapped exam questions yet.</p>
                    <p className="text-sm text-muted-foreground max-w-lg mx-auto">
                      Map the questions in an assessment to syllabus topics and enter learner scores.
                      The heatmap and intervention groups will appear here automatically.
                    </p>
                    <Button onClick={() => setMappingOpen(true)} disabled={!assessmentForMapping}>
                      <ListChecks className="w-4 h-4 mr-2" /> Map the first exam
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="bg-card border-border shadow-sm">
                      <CardContent className="pt-5">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground">Topics mapped</p>
                        <p className="text-3xl font-bold text-foreground tabular-nums">{mastery.topics.length}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-border shadow-sm">
                      <CardContent className="pt-5">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground">Learners below {THRESHOLD}%</p>
                        <p className="text-3xl font-bold text-critical tabular-nums">
                          {new Set(groups.flatMap((group) => group.learners.map((learner) => learner.id))).size}
                        </p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-border shadow-sm">
                      <CardContent className="pt-5">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground">Intervention groups</p>
                        <p className="text-3xl font-bold text-warning tabular-nums">{groups.length}</p>
                      </CardContent>
                    </Card>
                    <Card className="bg-card border-border shadow-sm">
                      <CardContent className="pt-5">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground">Class mastery</p>
                        <p className="text-3xl font-bold text-foreground tabular-nums">
                          {mastery.classByTopic &&
                          Object.values(mastery.classByTopic).some((row) => row.percent !== null)
                            ? `${Math.round(
                                Object.values(mastery.classByTopic)
                                  .filter((row) => row.percent !== null)
                                  .reduce((sum, row) => sum + row.percent, 0) /
                                  Object.values(mastery.classByTopic).filter(
                                    (row) => row.percent !== null
                                  ).length
                              )}%`
                            : '—'}
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  <Card className="bg-card border-border shadow-sm overflow-hidden">
                    <CardHeader className="pb-3 flex flex-row items-center justify-between">
                      <CardTitle className="text-lg">Class heatmap</CardTitle>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-500/50" /> 80%+</span>
                        <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-500/50" /> {THRESHOLD}–79%</span>
                        <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-500/50" /> below {THRESHOLD}%</span>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0 overflow-auto max-h-[560px]">
                      <table className="w-full text-sm border-collapse">
                        <thead className="sticky top-0 z-10 bg-card">
                          <tr>
                            <th className="text-left px-4 py-2.5 text-xs uppercase tracking-wider text-muted-foreground sticky left-0 bg-card min-w-44">
                              Learner
                            </th>
                            {mastery.topics.map((topic) => (
                              <th
                                key={topic.key}
                                className="px-2 py-2.5 text-center text-[11px] font-medium text-muted-foreground min-w-24"
                              >
                                {topic.name}
                              </th>
                            ))}
                            <th className="px-3 py-2.5 text-center text-xs uppercase tracking-wider text-muted-foreground">
                              Overall
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {mastery.students.map((row) => (
                            <tr key={row.student.id} className="border-t border-border">
                              <td className="px-4 py-2 sticky left-0 bg-card">
                                <button
                                  type="button"
                                  className="text-left font-medium text-foreground hover:text-primary inline-flex items-center gap-1"
                                  onClick={() => setDetailStudent(row.student)}
                                >
                                  {row.student.name}
                                  <ChevronRight className="w-3 h-3 opacity-50" />
                                </button>
                              </td>
                              {mastery.topics.map((topic) => {
                                const cell = row.topics[topic.key];
                                return (
                                  <td key={topic.key} className="px-1.5 py-2 text-center">
                                    <div
                                      className={`rounded-md border px-1 py-1 text-xs tabular-nums ${masteryTone(
                                        cell?.percent ?? null,
                                        THRESHOLD
                                      )}`}
                                    >
                                      {cell?.percent !== null && cell?.percent !== undefined
                                        ? `${cell.percent}%`
                                        : '—'}
                                    </div>
                                  </td>
                                );
                              })}
                              <td className="px-3 py-2 text-center">
                                <span className="font-semibold tabular-nums text-foreground">
                                  {row.overall.percent !== null ? `${row.overall.percent}%` : '—'}
                                </span>
                              </td>
                            </tr>
                          ))}
                          <tr className="border-t-2 border-border bg-muted/20">
                            <td className="px-4 py-2.5 text-xs uppercase tracking-wider text-muted-foreground sticky left-0 bg-muted/20">
                              Class average
                            </td>
                            {mastery.topics.map((topic) => {
                              const percent = mastery.classByTopic[topic.key]?.percent;
                              return (
                                <td key={topic.key} className="px-1.5 py-2.5 text-center">
                                  <span className={`inline-block rounded-md border px-2 py-1 text-xs font-semibold tabular-nums ${masteryTone(percent ?? null, THRESHOLD)}`}>
                                    {percent !== null && percent !== undefined ? `${percent}%` : '—'}
                                  </span>
                                </td>
                              );
                            })}
                            <td className="px-3 py-2.5 text-center">
                              <span className="font-semibold tabular-nums">
                                {mastery.students.length
                                  ? `${Math.round(
                                      mastery.students
                                        .map((row) => row.overall.percent)
                                        .filter((value) => value !== null)
                                        .reduce((sum, value) => sum + value, 0) /
                                        Math.max(
                                          mastery.students.filter((row) => row.overall.percent !== null).length,
                                          1
                                        )
                                    )}%`
                                  : '—'}
                              </span>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-card border-border shadow-sm">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-warning" />
                          Intervention groups
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3 max-h-[420px] overflow-y-auto">
                        {groups.length === 0 ? (
                          <p className="text-sm text-muted-foreground">
                            No topic is below {THRESHOLD}% for this selection.
                          </p>
                        ) : (
                          groups.map((group) => (
                            <div key={group.topicKey} className="rounded-lg border border-border bg-background p-3 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-semibold text-foreground">{group.topicName}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {group.count} learner{group.count === 1 ? '' : 's'} · group average {group.average}% · class {group.classPercent !== null ? `${group.classPercent}%` : '—'}
                                  </p>
                                </div>
                                <Badge
                                  className={
                                    group.severity === 'high'
                                      ? 'bg-critical/15 text-critical border-critical/30'
                                      : 'bg-warning/15 text-warning border-warning/30'
                                  }
                                >
                                  {group.severity === 'high' ? 'Priority' : 'Target'}
                                </Badge>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {group.learners.map((learner) => (
                                  <button
                                    key={learner.id}
                                    type="button"
                                    onClick={() => setDetailStudent({ id: learner.id, name: learner.name })}
                                    className={`rounded-full border px-2 py-0.5 text-[11px] ${masteryTone(learner.percent, THRESHOLD)}`}
                                  >
                                    {learner.name} · {learner.percent}%
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>

                    <Card className="bg-card border-border shadow-sm">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Target className="w-4 h-4 text-primary" />
                          Topic summary
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {mastery.topics.map((topic) => {
                          const row = mastery.classByTopic[topic.key];
                          const percent = row?.percent ?? null;
                          return (
                            <div key={topic.key} className="space-y-1">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-foreground">{topic.name}</span>
                                <span className="text-muted-foreground tabular-nums">
                                  {percent !== null ? `${percent}%` : '—'} · {topic.questionCount} Q
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-muted overflow-hidden">
                                <div
                                  className={
                                    percent === null
                                      ? 'h-full bg-muted-foreground/20'
                                      : percent >= 80
                                        ? 'h-full bg-emerald-500'
                                        : percent >= THRESHOLD
                                          ? 'h-full bg-amber-500'
                                          : 'h-full bg-red-500'
                                  }
                                  style={{ width: `${percent ?? 0}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </CardContent>
                    </Card>
                  </div>
                </>
              )}
            </div>
          </main>
          <Footer />
        </div>
      </div>

      <ExamMappingDialog
        open={mappingOpen}
        onClose={() => setMappingOpen(false)}
        assessment={assessmentForMapping}
        students={students}
        onSaved={load}
      />

      <Dialog open={Boolean(detailStudent)} onOpenChange={(open) => !open && setDetailStudent(null)}>
        <DialogContent className="bg-card border-border sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>{detailStudent?.name}</DialogTitle>
            <DialogDescription>
              Topic mastery from mapped exam questions. Below {THRESHOLD}% needs intervention.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2">
              <span className="text-sm text-muted-foreground">Overall</span>
              <span className="text-lg font-bold text-foreground">
                {detailRow?.overall.percent !== null && detailRow?.overall.percent !== undefined
                  ? `${detailRow.overall.percent}%`
                  : '—'}
              </span>
            </div>
            {detailTopics.map((topic) => (
              <div key={topic.key} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground">{topic.name}</span>
                  <span className={topic.band === 'critical' ? 'text-critical' : 'text-muted-foreground'}>
                    {topic.percent !== null ? `${topic.percent}%` : '—'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={
                      topic.band === 'secure'
                        ? 'h-full bg-emerald-500'
                        : topic.band === 'developing'
                          ? 'h-full bg-amber-500'
                          : topic.band === 'critical'
                            ? 'h-full bg-red-500'
                            : 'h-full bg-muted-foreground/20'
                    }
                    style={{ width: `${topic.percent ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
            <Link
              to={`/students/${detailStudent?.id}`}
              className="text-xs text-primary hover:underline inline-flex items-center gap-1"
            >
              Open full learner profile <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default MasteryPage;
