import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Printer, ArrowLeft, Loader2, Mail } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import ReportCardDocument from '@/components/ReportCardDocument';
import pb from '@/lib/pocketbaseClient';
import { SUBJECTS } from '@/lib/curriculum';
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
import { generatePortalToken, portalExpiryDate, sanitizePortalCard } from '@/lib/portal';
import {
  FINAL_EXAM_CATEGORIES,
  buildWeightedBreakdown,
  normalizeAssessmentWeights,
} from '@/lib/assessmentWeights';

const chunk = (items, size) => {
  const chunks = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
};

const BatchReportCardsPage = () => {
  const { schoolId, currentSchool } = useAuth();
  const [searchParams] = useSearchParams();
  const classLevel = searchParams.get('class') || 'P4';
  const yearId = searchParams.get('year') || '';
  const termName = searchParams.get('term') || 'Term 1';

  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [delivering, setDelivering] = useState(false);
  const [resendEmails, setResendEmails] = useState(false);
  const [deliverySummary, setDeliverySummary] = useState(null);
  const [yearName, setYearName] = useState('');


  useEffect(() => {
    if (!schoolId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [students, year, calendar, settingsRows] = await Promise.all([
          loadStudents({ schoolId, classLevel, enrollmentStatus: 'active' }),
          yearId
            ? pb
                .collection('st_academic_years')
                .getOne(yearId, { $autoCancel: false })
                .catch(() => null)
            : Promise.resolve(null),
          pb.collection('st_academic_calendar').getFullList({
            filter: pb.filter('school_id = {:schoolId}', { schoolId }),
            sort: 'term_number',
            $autoCancel: false,
          }),
          pb.collection('st_school_settings').getFullList({
            filter: pb.filter('school_id = {:schoolId}', { schoolId }),
            $autoCancel: false,
          }),
        ]);

        if (cancelled) return;
        const weights = normalizeAssessmentWeights(settingsRows[0]?.assessment_weights);
        setYearName(year?.name || '');
        const selectedTerm =
          calendar.find((row) => row.term_name === termName && (!yearId || row.academic_year_id === yearId)) ||
          calendar.find((row) => row.term_name === termName) ||
          null;
        const orderedTerms = [...calendar].sort(
          (a, b) => Number(a.term_number) - Number(b.term_number)
        );
        const selectedIndex = orderedTerms.findIndex(
          (row) => row.term_name === selectedTerm?.term_name
        );
        const nextTermStart =
          selectedIndex >= 0 ? orderedTerms[selectedIndex + 1]?.start_date || null : null;

        setProgress({ done: 0, total: students.length });
        const results = [];

        for (const batch of chunk(students, 4)) {
          const loaded = await Promise.all(
            batch.map(async (studentRecord) => {
              const classFilter = pb.filter(
                'school_id = {:schoolId} && class = {:classLevel}',
                { schoolId, classLevel: studentRecord.class }
              );
              const termFilter = pb.filter(
                'school_id = {:schoolId} && class = {:classLevel} && term = {:term}',
                { schoolId, classLevel: studentRecord.class, term: termName }
              );

              const [assessments, resultsRows, attendance, homework, submissions, questionResults, timetable, staff, classRows, cardRows] =
                await Promise.all([
                  pb.collection('st_assessments').getFullList({ filter: termFilter, sort: '-date', $autoCancel: false }),
                  loadStudentResults({ schoolId, studentId: studentRecord.id }),
                  loadStudentAttendance({ schoolId, studentId: studentRecord.id }),
                  pb.collection('st_homework').getFullList({ filter: termFilter, $autoCancel: false }),
                  loadStudentSubmissions({ schoolId, studentId: studentRecord.id }),
                  pb.collection('st_question_results').getFullList({
                    filter: pb.filter('student_id = {:studentId}', { studentId: studentRecord.id }),
                    $autoCancel: false,
                  }),
                  pb.collection('st_timetable').getFullList({ filter: classFilter, $autoCancel: false }),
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
                        term: termName,
                        yearId: yearId || '',
                      }
                    ),
                    $autoCancel: false,
                  }),
                ]);

              const termIds = new Set(assessments.map((assessment) => assessment.id));
              const termQuestionResults = questionResults.filter((row) => termIds.has(row.assessment_id));
              const questionIds = [...new Set(termQuestionResults.map((row) => row.question_id))];
              let questions = [];
              if (questionIds.length > 0) {
                const filter = questionIds.map((id) => `id = "${id}"`).join(' || ');
                questions = await pb.collection('st_exam_questions').getFullList({
                  filter: `(${filter})`,
                  $autoCancel: false,
                });
              }

              const teacherBySubject = {};
              timetable.forEach((slot) => {
                if (!slot.subject || !slot.teacher_id) return;
                const teacher = staff.find((entry) => entry.id === slot.teacher_id);
                if (teacher && !teacherBySubject[slot.subject]) {
                  teacherBySubject[slot.subject] = teacher.name;
                }
              });

              const start = selectedTerm?.start_date?.slice(0, 10);
              const end = selectedTerm?.end_date?.slice(0, 10);
              const termAttendance = attendance.filter((record) => {
                const day = String(record.date || '').slice(0, 10);
                if (start && day < start) return false;
                if (end && day > end) return false;
                return true;
              });
              const attendanceRows = attendanceSnapshot(summarizeAttendance(termAttendance));
              const examAssessments = assessments.filter((assessment) =>
                FINAL_EXAM_CATEGORIES.includes(assessment.category)
              );
              const subjectRows = buildSubjectRows({
                assessments: examAssessments,
                results: resultsRows,
                subjects: SUBJECTS,
                teacherBySubject,
              });
              const weighted = buildWeightedBreakdown({
                assessments,
                results: resultsRows,
                homework,
                submissions,
                weights,
              });
              const overall = weighted.final?.total ?? null;
              const mastery = buildTopicMastery({
                questions,
                results: termQuestionResults,
                students: [studentRecord],
              });
              const card = cardRows[0] || null;
              const homeworkRate = homework.length
                ? Math.round(
                    (submissions.filter(
                      (submission) =>
                        submission.submitted && homework.some((entry) => entry.id === submission.homework_id)
                    ).length /
                      homework.length) *
                      100
                  )
                : null;

              return {
                school: currentSchool,
                student: studentRecord,
                yearName: year?.name || '',
                termName,
                subjectRows,
                overall,
                overallGrade: gradeForPercent(overall),
                subjectOverall: overallFromSubjectRows(subjectRows),
                progressTotal: weighted.total,
                weighted,
                attendanceSummary: attendanceRows,
                homeworkRate,
                masteryPercent: masteryOverall(mastery, studentRecord.id),
                topicRows: mastery.topics.map((topic) => ({
                  name: topic.name,
                  percent: mastery.students[0]?.topics[topic.key]?.percent ?? null,
                  grade: gradeForPercent(mastery.students[0]?.topics[topic.key]?.percent),
                })),
                remarks: {
                  conduct: card?.conduct || 'Good',
                  teacher_comment: card?.teacher_comment || '',
                  head_comment: card?.head_comment || '',
                },
                formTeacher:
                  staff.find((entry) => entry.id === classRows[0]?.form_teacher_id)?.name || '',
                nextTermStart,
                reportCardId: card?.id || null,
                reportCard: card || null,
              };
            })
          );
          results.push(...loaded);
          if (cancelled) return;
          setProgress({ done: results.length, total: students.length });
        }

        if (!cancelled) setCards(results);
      } catch (err) {
        console.error('Failed to load batch report cards:', err);
        if (!cancelled) setError(err.message || 'Failed to load the batch.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [schoolId, classLevel, yearId, termName, currentSchool]);

  const publishAndEmailClass = async () => {
    const withEmail = cards.filter((card) => card.student.guardian_email).length;
    if (
      !window.confirm(
        `Publish ${cards.length} report card${cards.length === 1 ? '' : 's'} and email ` +
          `${withEmail} guardian${withEmail === 1 ? '' : 's'}?`
      )
    ) {
      return;
    }

    setDelivering(true);
    setDeliverySummary(null);
    const summary = { published: 0, emailed: 0, skipped: 0, failed: 0 };

    try {
      for (const card of cards) {
        try {
          const existing = card.reportCard;
          const token = existing?.portal_token || generatePortalToken();
          const tokenChanged = existing?.portal_token !== token;
          const snapshot = {
            version: 1,
            generated_at: new Date().toISOString(),
            card: sanitizePortalCard(card),
          };
          const payload = {
            school_id: schoolId,
            student_id: card.student.id,
            academic_year_id: yearId || '',
            academic_year: card.yearName || '',
            term: termName,
            class: card.student.class,
            conduct: card.remarks.conduct || 'Good',
            teacher_comment: card.remarks.teacher_comment || '',
            head_comment: card.remarks.head_comment || '',
            next_term_start: card.nextTermStart || '',
            published: true,
            portal_token: token,
            portal_expires_at: portalExpiryDate(30),
            portal_view_count: 0,
            portal_last_viewed_at: '',
            revoked_at: '',
            published_at: new Date().toISOString(),
            snapshot,
            ...(tokenChanged ? { portal_sent_to: '', portal_sent_at: '' } : {}),
          };

          const saved = existing
            ? await pb.collection('st_report_cards').update(existing.id, payload, {
                $autoCancel: false,
              })
            : await pb.collection('st_report_cards').create(payload, { $autoCancel: false });

          card.reportCard = saved;
          card.reportCardId = saved.id;
          summary.published += 1;

          if (!card.student.guardian_email) {
            summary.skipped += 1;
            continue;
          }
          const alreadySent = Boolean(existing?.portal_sent_at) && !tokenChanged;
          if (alreadySent && !resendEmails) {
            summary.skipped += 1;
            continue;
          }

          const link = `${window.location.origin}/portal/report-card/${token}`;
          const delivery = await pb.collection('st_portal_deliveries').create(
            {
              school_id: schoolId,
              report_card_id: saved.id,
              recipient: card.student.guardian_email,
              link,
              student_name: card.student.name,
              school_name: card.school?.name || '',
              term: termName,
              status: 'queued',
            },
            { $autoCancel: false }
          );

          if (delivery.status === 'failed') {
            summary.failed += 1;
            continue;
          }

          const sent = await pb.collection('st_report_cards').update(
            saved.id,
            { portal_sent_to: card.student.guardian_email, portal_sent_at: new Date().toISOString() },
            { $autoCancel: false }
          );
          card.reportCard = sent;
          if (delivery.status === 'skipped') summary.skipped += 1;
          else summary.emailed += 1;
        } catch (err) {
          console.error('Batch delivery failed for', card.student?.name, err);
          summary.failed += 1;
        }
      }

      setCards((current) => [...current]);
      setDeliverySummary(summary);
      toast.success(
        `Published ${summary.published}, emailed ${summary.emailed}` +
          (summary.skipped ? `, skipped ${summary.skipped}` : '') +
          (summary.failed ? `, failed ${summary.failed}` : '')
      );
    } finally {
      setDelivering(false);
    }
  };

  const generateMissingComments = async () => {
    setGenerating(true);
    try {
      const next = [];
      for (const card of cards) {
        if (card.remarks.teacher_comment) {
          next.push(card);
          continue;
        }
        const teacherComment = generateTeacherComment({
          studentName: card.student.name,
          overall: card.overall,
          attendanceRate: card.attendanceSummary.rate,
          homeworkRate: card.homeworkRate,
          topics: card.topicRows,
        });
        const headComment = generateHeadComment({
          overall: card.overall,
          attendanceRate: card.attendanceSummary.rate,
        });
        const payload = {
          school_id: schoolId,
          student_id: card.student.id,
          academic_year_id: yearId || '',
          academic_year: card.yearName || '',
          term: termName,
          class: card.student.class,
          conduct: card.remarks.conduct || 'Good',
          teacher_comment: teacherComment,
          head_comment: headComment,
        };
        if (card.reportCardId) {
          await pb.collection('st_report_cards').update(card.reportCardId, payload, {
            $autoCancel: false,
          });
        } else {
          const saved = await pb.collection('st_report_cards').create(payload, {
            $autoCancel: false,
          });
          card.reportCardId = saved.id;
        }
        next.push({
          ...card,
          remarks: {
            ...card.remarks,
            teacher_comment: teacherComment,
            head_comment: headComment,
          },
        });
      }
      setCards(next);
      toast.success('Generated comments for learners without one.');
    } catch (err) {
      console.error('Failed to generate batch comments:', err);
      toast.error('Could not generate comments.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Batch report cards - SyllaTrack</title>
      </Helmet>
      <div className="min-h-screen bg-slate-100 py-6 px-4">
        <div className="max-w-4xl mx-auto mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <Link to="/report-cards" className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" /> Back to report cards
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              Batch report cards · {classLevel}
            </h1>
            <p className="text-sm text-slate-600">
              {yearName || 'Academic year'} · {termName} · {cards.length} learner
              {cards.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={resendEmails}
                onChange={(event) => setResendEmails(event.target.checked)}
                className="accent-blue-600"
              />
              Resend emails
            </label>
            <Button
              variant="outline"
              className="bg-white text-slate-900 border-slate-300 hover:bg-slate-50"
              onClick={generateMissingComments}
              disabled={loading || cards.length === 0 || generating}
            >
              {generating ? 'Generating…' : 'Generate missing comments'}
            </Button>
            <Button
              variant="outline"
              className="bg-white text-slate-900 border-slate-300 hover:bg-slate-50"
              onClick={publishAndEmailClass}
              disabled={loading || cards.length === 0 || delivering}
            >
              {delivering ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Mail className="w-4 h-4 mr-2" />}
              {delivering ? 'Sending…' : 'Publish & email class'}
            </Button>
            <Button onClick={() => window.print()} disabled={loading || cards.length === 0}>
              <Printer className="w-4 h-4 mr-2" /> Print all
            </Button>
          </div>
        </div>

        {deliverySummary && (
          <div className="max-w-4xl mx-auto mb-4 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 print:hidden">
            Published {deliverySummary.published} · emailed {deliverySummary.emailed} · skipped{' '}
            {deliverySummary.skipped} · failed {deliverySummary.failed}
          </div>
        )}

        {loading ? (
          <div className="max-w-4xl mx-auto py-20 text-center space-y-3">
            <Loader2 className="w-10 h-10 animate-spin text-slate-500 mx-auto" />
            <p className="text-sm text-slate-600">
              Preparing {progress.done} of {progress.total} learners…
            </p>
          </div>
        ) : error ? (
          <div className="max-w-4xl mx-auto bg-white rounded-xl shadow p-8 text-center text-slate-700">
            {error}
          </div>
        ) : cards.length === 0 ? (
          <div className="max-w-4xl mx-auto bg-white rounded-xl shadow p-8 text-center text-slate-700">
            No active learners in {classLevel}.
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-8">
            {cards.map((card) => (
              <ReportCardDocument key={card.student.id} card={card} />
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default BatchReportCardsPage;
