import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Printer, Pencil, FileText, Loader2, Globe } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAcademic } from '@/contexts/AcademicContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ReportCardDocument from '@/components/ReportCardDocument';
import PortalDeliveryDialog from '@/components/PortalDeliveryDialog';
import pb from '@/lib/pocketbaseClient';
import { CLASS_LEVELS, SUBJECTS } from '@/lib/curriculum';
import { loadStudents, loadStudentResults, loadStudentSubmissions } from '@/lib/students';
import { loadStudentAttendance } from '@/lib/attendance';
import { summarizeAttendance } from '@/lib/attendanceStats';
import { buildTopicMastery } from '@/lib/mastery';
import {
  attendanceSnapshot,
  buildSubjectRows,
  gradeForPercent,
  masteryOverall,
  overallFromSubjectRows,
} from '@/lib/reportCards';
import { toast } from 'sonner';
import { generateHeadComment, generateTeacherComment } from '@/lib/commentGenerator';
import {
  DEFAULT_ASSESSMENT_WEIGHTS,
  FINAL_EXAM_CATEGORIES,
  buildWeightedBreakdown,
  normalizeAssessmentWeights,
} from '@/lib/assessmentWeights';

const emptyRemarks = {
  conduct: 'Good',
  teacher_comment: '',
  head_comment: '',
};

const ReportCardsPage = () => {
  const { currentUser, schoolId, currentSchool } = useAuth();
  const { term: currentTerm, academicYear: currentYear } = useAcademic();
  const [years, setYears] = useState([]);
  const [selectedYearId, setSelectedYearId] = useState('');
  const [yearTerms, setYearTerms] = useState([]);
  const [selectedTermName, setSelectedTermName] = useState('Term 1');

  const [classes, setClasses] = useState(CLASS_LEVELS);
  const [selectedClass, setSelectedClass] = useState(currentUser?.class || CLASS_LEVELS[0]);
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loading, setLoading] = useState(false);

  const [student, setStudent] = useState(null);
  const [assessments, setAssessments] = useState([]);
  const [results, setResults] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [homework, setHomework] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [mastery, setMastery] = useState(null);
  const [teachers, setTeachers] = useState({});
  const [formTeacher, setFormTeacher] = useState('');
  const [reportCard, setReportCard] = useState(null);

  const [portalOpen, setPortalOpen] = useState(false);
  const [assessmentWeights, setAssessmentWeights] = useState(DEFAULT_ASSESSMENT_WEIGHTS);
  const [remarksOpen, setRemarksOpen] = useState(false);
  const [remarks, setRemarks] = useState(emptyRemarks);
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
        if (rows.length > 0) setClasses(rows.map((row) => row.name));
      })
      .catch(() => {});
  }, [schoolId]);

  useEffect(() => {
    if (!schoolId) return;
    pb.collection('st_academic_years')
      .getFullList({
        filter: pb.filter('school_id = {:schoolId}', { schoolId }),
        sort: '-start_date',
        $autoCancel: false,
      })
      .then((rows) => {
        setYears(rows);
        const preferred = rows.find((year) => year.is_current) || rows[0];
        setSelectedYearId(preferred?.id || '');
      })
      .catch((error) => console.error('Failed to load academic years:', error));
  }, [schoolId]);

  useEffect(() => {
    if (!schoolId || !selectedYearId) {
      setYearTerms([]);
      return;
    }
    let cancelled = false;
    pb.collection('st_academic_calendar')
      .getFullList({
        filter: pb.filter('school_id = {:schoolId} && academic_year_id = {:yearId}', {
          schoolId,
          yearId: selectedYearId,
        }),
        sort: 'term_number',
        $autoCancel: false,
      })
      .then((rows) => {
        if (cancelled) return;
        const terms = rows.map((row) => ({
          id: row.id,
          name: row.term_name || `Term ${row.term_number}`,
          termNumber: Number(row.term_number) || 0,
          startDate: row.start_date || null,
          endDate: row.end_date || null,
        }));
        setYearTerms(terms);
        const preferred =
          (selectedYearId === currentYear?.id &&
            terms.find((entry) => entry.name === currentTerm)) ||
          terms[0];
        setSelectedTermName(preferred?.name || 'Term 1');
      })
      .catch((error) => console.error('Failed to load report-card terms:', error));
    return () => {
      cancelled = true;
    };
  }, [schoolId, selectedYearId, currentYear?.id, currentTerm]);

  const selectedYear = years.find((year) => year.id === selectedYearId) || null;
  const selectedTerm = yearTerms.find((entry) => entry.name === selectedTermName) || yearTerms[0] || null;
  const startDate = selectedTerm?.startDate || null;
  const endDate = selectedTerm?.endDate || null;

  useEffect(() => {
    if (!schoolId) return;
    pb.collection('st_school_settings')
      .getFullList({
        filter: pb.filter('school_id = {:schoolId}', { schoolId }),
        $autoCancel: false,
      })
      .then((rows) => {
        setAssessmentWeights(
          normalizeAssessmentWeights(rows[0]?.assessment_weights)
        );
      })
      .catch((error) => console.error('Failed to load assessment weights:', error));
  }, [schoolId]);

  useEffect(() => {
    if (!schoolId) return;
    setLoadingStudents(true);
    loadStudents({ schoolId, classLevel: selectedClass, enrollmentStatus: 'active' })
      .then((rows) => {
        setStudents(rows);
        setSelectedStudentId((current) =>
          rows.some((entry) => entry.id === current) ? current : rows[0]?.id || ''
        );
      })
      .catch((error) => {
        console.error('Failed to load report-card learners:', error);
        toast.error('Failed to load learners');
      })
      .finally(() => setLoadingStudents(false));
  }, [schoolId, selectedClass]);

  useEffect(() => {
    if (!schoolId || !selectedStudentId) {
      setStudent(null);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const studentRecord = students.find((entry) => entry.id === selectedStudentId) ||
          (await pb.collection('st_students').getOne(selectedStudentId, { $autoCancel: false }));

        const classFilter = pb.filter(
          'school_id = {:schoolId} && class = {:classLevel}',
          { schoolId, classLevel: studentRecord.class }
        );

        const [assessmentRows, resultRows, attendanceRows, homeworkRows, submissionRows, questionResults, timetableRows, staffRows, classRows, cardRows] =
          await Promise.all([
            pb.collection('st_assessments').getFullList({
              filter: pb.filter(
                'school_id = {:schoolId} && class = {:classLevel} && term = {:term}',
                { schoolId, classLevel: studentRecord.class, term: selectedTermName }
              ),
              sort: '-date',
              $autoCancel: false,
            }),
            loadStudentResults({ schoolId, studentId: studentRecord.id }),
            loadStudentAttendance({ schoolId, studentId: studentRecord.id }),
            pb.collection('st_homework').getFullList({
              filter: pb.filter(
                'school_id = {:schoolId} && class = {:classLevel} && term = {:term}',
                { schoolId, classLevel: studentRecord.class, term: selectedTermName }
              ),
              $autoCancel: false,
            }),
            loadStudentSubmissions({ schoolId, studentId: studentRecord.id }),
            pb.collection('st_question_results').getFullList({
              filter: pb.filter('student_id = {:studentId}', {
                studentId: studentRecord.id,
              }),
              $autoCancel: false,
            }),
            pb.collection('st_timetable').getFullList({
              filter: classFilter,
              $autoCancel: false,
            }),
            pb.collection('st_users').getFullList({
              filter: pb.filter('school_id = {:schoolId}', { schoolId }),
              fields: 'id,name,role,class,subject',
              $autoCancel: false,
            }),
            pb.collection('st_classes').getFullList({
              filter: pb.filter('school_id = {:schoolId} && name = {:name}', {
                schoolId,
                name: studentRecord.class,
              }),
              $autoCancel: false,
            }),
            pb.collection('st_report_cards').getFullList({
              filter: pb.filter(
                'student_id = {:studentId} && term = {:term} && academic_year_id = {:yearId}',
                {
                  studentId: studentRecord.id,
                  term: selectedTermName,
                  yearId: selectedYearId || '',
                }
              ),
              $autoCancel: false,
            }),
          ]);

        const termAssessmentIds = new Set(assessmentRows.map((assessment) => assessment.id));
        const termQuestionResults = questionResults.filter((row) =>
          termAssessmentIds.has(row.assessment_id)
        );
        const questionIds = [...new Set(termQuestionResults.map((row) => row.question_id))];
        let questionRows = [];
        if (questionIds.length > 0) {
          const idFilter = questionIds.map((id) => `id = "${id}"`).join(' || ');
          questionRows = await pb.collection('st_exam_questions').getFullList({
            filter: `(${idFilter})`,
            $autoCancel: false,
          });
        }

        const teacherBySubject = {};
        timetableRows.forEach((slot) => {
          if (!slot.subject || !slot.teacher_id) return;
          const teacher = staffRows.find((entry) => entry.id === slot.teacher_id);
          if (teacher && !teacherBySubject[slot.subject]) {
            teacherBySubject[slot.subject] = teacher.name;
          }
        });

        if (cancelled) return;
        setStudent(studentRecord);
        setAssessments(assessmentRows);
        setResults(resultRows);
        setAttendance(attendanceRows);
        setHomework(homeworkRows);
        setSubmissions(submissionRows);
        setTeachers(teacherBySubject);
        setFormTeacher(
          staffRows.find((entry) => entry.id === classRows[0]?.form_teacher_id)?.name || ''
        );
        setMastery(
          buildTopicMastery({
            questions: questionRows,
            results: termQuestionResults,
            students: [studentRecord],
          })
        );
        setReportCard(cardRows[0] || null);
        setRemarks(
          cardRows[0]
            ? {
                conduct: cardRows[0].conduct || 'Good',
                teacher_comment: cardRows[0].teacher_comment || '',
                head_comment: cardRows[0].head_comment || '',
              }
            : emptyRemarks
        );
      } catch (error) {
        console.error('Failed to load report card:', error);
        toast.error('Failed to load the report card');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId, selectedStudentId, selectedTermName, selectedYearId]);

  const termAttendance = useMemo(() => {
    if (!startDate && !endDate) return attendance;
    const from = startDate ? startDate.slice(0, 10) : '0000-00-00';
    const to = endDate ? endDate.slice(0, 10) : '9999-99-99';
    return attendance.filter((record) => {
      const day = String(record.date || '').slice(0, 10);
      return day >= from && day <= to;
    });
  }, [attendance, startDate, endDate]);

  const attendanceSummary = useMemo(
    () => attendanceSnapshot(summarizeAttendance(termAttendance)),
    [termAttendance]
  );

  const examAssessments = useMemo(
    () => assessments.filter((assessment) => FINAL_EXAM_CATEGORIES.includes(assessment.category)),
    [assessments]
  );

  const subjectRows = useMemo(
    () =>
      buildSubjectRows({
        assessments: examAssessments,
        results,
        subjects: SUBJECTS,
        teacherBySubject: teachers,
      }),
    [examAssessments, results, teachers]
  );

  const subjectOverall = useMemo(() => overallFromSubjectRows(subjectRows), [subjectRows]);
  const masteryPercent = student ? masteryOverall(mastery, student.id) : null;

  const homeworkRate = useMemo(() => {
    if (homework.length === 0) return null;
    const submitted = submissions.filter(
      (submission) =>
        submission.submitted && homework.some((entry) => entry.id === submission.homework_id)
    ).length;
    return Math.round((submitted / homework.length) * 100);
  }, [homework, submissions]);

  const weighted = useMemo(
    () =>
      buildWeightedBreakdown({
        assessments,
        results,
        homework,
        submissions,
        weights: assessmentWeights,
      }),
    [assessments, results, homework, submissions, assessmentWeights]
  );

  const overall = weighted.final?.total ?? null;
  const overallGrade = gradeForPercent(overall);

  const topicRows = useMemo(() => {
    if (!mastery || !student) return [];
    return mastery.topics.map((topic) => {
      const cell = mastery.students[0]?.topics[topic.key];
      return {
        name: topic.name,
        percent: cell?.percent ?? null,
        grade: gradeForPercent(cell?.percent),
      };
    });
  }, [mastery, student]);

  const nextTerm = useMemo(() => {
    const index = yearTerms.findIndex((entry) => entry.name === selectedTermName);
    return index >= 0 ? yearTerms[index + 1] || null : null;
  }, [yearTerms, selectedTermName]);

  const saveRemarks = async () => {
    if (!schoolId || !student) return;
    setSaving(true);
    try {
      const payload = {
        school_id: schoolId,
        student_id: student.id,
        academic_year_id: selectedYearId || '',
        academic_year: selectedYear?.name || '',
        term: selectedTermName,
        class: student.class,
        conduct: remarks.conduct,
        teacher_comment: remarks.teacher_comment,
        head_comment: remarks.head_comment,
        next_term_start: nextTerm?.startDate || '',
        published: reportCard?.published || false,
      };

      let saved;
      if (reportCard) {
        saved = await pb.collection('st_report_cards').update(reportCard.id, payload, {
          $autoCancel: false,
        });
      } else {
        saved = await pb.collection('st_report_cards').create(payload, { $autoCancel: false });
      }
      setReportCard(saved);
      setRemarksOpen(false);
      toast.success('Report-card remarks saved');
    } catch (error) {
      console.error('Failed to save report-card remarks:', error);
      toast.error('Could not save the remarks');
    } finally {
      setSaving(false);
    }
  };

  const generateComments = () => {
    if (!student) return;
    const teacherComment = generateTeacherComment({
      studentName: student.name,
      overall,
      attendanceRate: attendanceSummary.rate,
      homeworkRate,
      topics: topicRows,
    });
    setRemarks((current) => ({
      ...current,
      teacher_comment: teacherComment,
      head_comment: generateHeadComment({
        overall,
        attendanceRate: attendanceSummary.rate,
      }),
    }));
  };

  const cardData = student
    ? {
        school: currentSchool,
        student,
        yearName: selectedYear?.name || '',
        academicYearId: selectedYearId || '',
        termName: selectedTermName,
        subjectRows,
        overall,
        overallGrade,
        subjectOverall,
        progressTotal: weighted.total,
        weighted,
        attendanceSummary,
        homeworkRate,
        masteryPercent,
        topicRows,
        remarks,
        formTeacher,
        nextTermStart: nextTerm?.startDate || null,
      }
    : null;

  const print = () => window.print();

  return (
    <>
      <Helmet>
        <title>Report cards - SyllaTrack</title>
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
              <div className="print:hidden flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Report cards</h1>
                  <p className="text-muted-foreground mt-1">
                    Termly learner report with assessment grades, attendance, homework and topic
                    mastery. Print or save as PDF.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" disabled={!student}>
                    <Link
                      to={`/report-cards/batch?class=${encodeURIComponent(selectedClass)}&year=${encodeURIComponent(selectedYearId)}&term=${encodeURIComponent(selectedTermName)}`}
                    >
                      <FileText className="w-4 h-4 mr-2" /> Batch print class
                    </Link>
                  </Button>
                  <Button variant="outline" onClick={() => setRemarksOpen(true)} disabled={!student}>
                    <Pencil className="w-4 h-4 mr-2" /> Edit remarks
                  </Button>
                  <Button variant="outline" onClick={() => setPortalOpen(true)} disabled={!student}>
                    <Globe className="w-4 h-4 mr-2" /> Portal delivery
                  </Button>
                  <Button onClick={print} disabled={!student}>
                    <Printer className="w-4 h-4 mr-2" /> Print / PDF
                  </Button>
                </div>
              </div>

              <div className="print:hidden flex flex-wrap items-end gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Class</p>
                  <Select value={selectedClass} onValueChange={setSelectedClass}>
                    <SelectTrigger className="w-32 bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {classes.map((entry) => (
                        <SelectItem key={entry} value={entry}>{entry}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Learner</p>
                  <Select
                    value={selectedStudentId}
                    onValueChange={setSelectedStudentId}
                    disabled={loadingStudents || students.length === 0}
                  >
                    <SelectTrigger className="w-64 bg-background"><SelectValue placeholder="Choose learner" /></SelectTrigger>
                    <SelectContent>
                      {students.map((entry) => (
                        <SelectItem key={entry.id} value={entry.id}>{entry.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Year</p>
                  <Select
                    value={selectedYearId}
                    onValueChange={setSelectedYearId}
                    disabled={years.length === 0}
                  >
                    <SelectTrigger className="w-40 bg-background"><SelectValue placeholder="Year" /></SelectTrigger>
                    <SelectContent>
                      {years.map((year) => (
                        <SelectItem key={year.id} value={year.id}>{year.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Term</p>
                  <Select
                    value={selectedTermName}
                    onValueChange={setSelectedTermName}
                    disabled={yearTerms.length === 0}
                  >
                    <SelectTrigger className="w-36 bg-background"><SelectValue placeholder="Term" /></SelectTrigger>
                    <SelectContent>
                      {yearTerms.map((entry) => (
                        <SelectItem key={entry.name} value={entry.name}>{entry.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Badge variant="outline" className="mb-2">
                  {selectedTermName}{selectedYear?.name ? ` · ${selectedYear.name}` : ''}
                </Badge>
              </div>

              {!selectedStudentId ? (
                <Card className="bg-card border-border shadow-sm border-dashed">
                  <CardContent className="py-16 text-center space-y-3">
                    <FileText className="w-12 h-12 text-muted-foreground mx-auto" />
                    <p className="text-lg text-foreground">No learners in {selectedClass}.</p>
                  </CardContent>
                </Card>
              ) : loading || !student ? (
                <div className="flex items-center justify-center h-72">
                  <Loader2 className="w-10 h-10 animate-spin text-primary" />
                </div>
              ) : (
                <ReportCardDocument card={cardData} />
              )}
            </div>
          </main>
          <Footer />
        </div>
      </div>

      <Dialog open={remarksOpen} onOpenChange={setRemarksOpen}>
        <DialogContent className="bg-card border-border sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Report-card remarks</DialogTitle>
            <DialogDescription>
              {student?.name} · {selectedTermName}
              {selectedYear?.name ? ` · ${selectedYear.name}` : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Conduct</Label>
              <Select
                value={remarks.conduct}
                onValueChange={(value) => setRemarks({ ...remarks, conduct: value })}
              >
                <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['Excellent', 'Very good', 'Good', 'Satisfactory', 'Needs improvement'].map((value) => (
                    <SelectItem key={value} value={value}>{value}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="teacher-comment">Class teacher's comment</Label>
                <Button type="button" size="sm" variant="outline" onClick={generateComments}>
                  Generate from results
                </Button>
              </div>
              <Textarea
                id="teacher-comment"
                rows={3}
                value={remarks.teacher_comment}
                onChange={(event) => setRemarks({ ...remarks, teacher_comment: event.target.value })}
                className="bg-background"
                placeholder="Strengths, areas to improve, holiday work…"
              />
              <p className="text-xs text-muted-foreground">
                Generate a first draft from the grades, attendance and topic mastery, then edit
                it as you wish.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="head-comment">Head teacher's comment</Label>
              <Textarea
                id="head-comment"
                rows={2}
                value={remarks.head_comment}
                onChange={(event) => setRemarks({ ...remarks, head_comment: event.target.value })}
                className="bg-background"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemarksOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={saveRemarks} disabled={saving}>
              {saving ? 'Saving...' : 'Save remarks'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PortalDeliveryDialog
        open={portalOpen}
        onClose={() => setPortalOpen(false)}
        cardData={cardData}
        reportCard={reportCard}
        onUpdated={(saved) => setReportCard(saved)}
      />
    </>
  );
};

export default ReportCardsPage;
