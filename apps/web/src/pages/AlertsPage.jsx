import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { AlertTriangle, TrendingDown, FileX, AlertCircle, Clock, UserRound, CalendarCheck, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';
import { useAcademic } from '@/contexts/AcademicContext';
import { SUBJECTS, countSubtopics, loadTopicIndex } from '@/lib/curriculum';
import { loadSchoolResults, loadSchoolSubmissions, loadStudents } from '@/lib/students';
import { summarizeStudent } from '@/lib/studentStats';
import { loadAttendanceRange } from '@/lib/attendance';
import { lastSchoolDays, lowAttendanceStudents, summarizeByStudent } from '@/lib/attendanceStats';
import { buildInterventionGroups, buildTopicMastery } from '@/lib/mastery';

const AlertsPage = () => {
  const { currentUser, schoolId } = useAuth();
  const { term: selectedTerm, week: selectedWeek } = useAcademic();
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    if (schoolId) generateAlerts();
  }, [selectedTerm, selectedWeek, currentUser, schoolId]);

  const generateAlerts = async () => {
    if (!schoolId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const schoolTermFilter = pb.filter('school_id = {:schoolId} && term = {:term}', {
        schoolId,
        term: selectedTerm,
      });
      const userTermFilter = currentUser?.role === 'teacher'
        ? pb.filter('school_id = {:schoolId} && term = {:term} && teacher_id = {:teacherId}', {
            schoolId,
            term: selectedTerm,
            teacherId: currentUser.id,
          })
        : schoolTermFilter;

      const attendanceDays = lastSchoolDays(20);
      const [lessonLogs, assessments, homework, users, timetable, classesData, topicIndex, studentRows, allResults, allSubmissions, attendanceRows] = await Promise.all([
        pb.collection('st_lesson_logs').getFullList({ filter: userTermFilter, $autoCancel: false }),
        pb.collection('st_assessments').getFullList({ filter: userTermFilter, $autoCancel: false }),
        pb.collection('st_homework').getFullList({ filter: userTermFilter, $autoCancel: false }),
        pb.collection('st_users').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId }),
          $autoCancel: false,
        }),
        pb.collection('st_timetable').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId }),
          $autoCancel: false,
        }),
        pb.collection('st_classes').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId }),
          $autoCancel: false,
        }),
        loadTopicIndex({ schoolId, term: selectedTerm }),
        loadStudents({ schoolId }),
        loadSchoolResults(schoolId),
        loadSchoolSubmissions(schoolId),
        loadAttendanceRange({
          schoolId,
          classLevel: currentUser?.role === 'teacher' ? currentUser.class : undefined,
          fromDate: attendanceDays[attendanceDays.length - 1],
          toDate: attendanceDays[0],
        }),
      ]);

      const generatedAlerts = [];
      const classes = classesData.map(c => c.name);
      const subjects = SUBJECTS;
      const totalWeeksInTerm = 13;

      // 1. Timetable-informed Missed Lessons & Coverage
      classes.forEach(classLevel => {
        subjects.forEach(subject => {
          if (currentUser?.role === 'hod' && subject !== currentUser.subject) return;
          if (currentUser?.role === 'teacher' && (subject !== currentUser.subject || classLevel !== currentUser.class)) return;

          // Find scheduled periods per week from timetable
          const scheduledSlots = timetable.filter(t => t.class === classLevel && t.subject === subject);
          const periodsPerWeek = scheduledSlots.length;
          
          if (periodsPerWeek === 0) return; // No timetable set for this yet

          // A. Missed Scheduled Lessons (check if lesson log entries match expected schedule pace loosely)
          const classSubjectLogs = lessonLogs.filter(l => l.class === classLevel && l.subject === subject);
          
          // Approximate check: should have roughly (periodsPerWeek * selectedWeek) lessons logged so far
          const expectedLessonsSoFar = periodsPerWeek * selectedWeek;
          const actualLessonsLogged = classSubjectLogs.length;
          
          if (actualLessonsLogged < expectedLessonsSoFar - 2) {
             const missedCount = expectedLessonsSoFar - actualLessonsLogged;
             const teacher = users.find(u => u.class === classLevel && u.subject === subject && u.role === 'teacher');
             generatedAlerts.push({
               type: 'missed_lesson',
               severity: missedCount >= 4 ? 'critical' : 'warning',
               class: classLevel,
               subject,
               teacher: teacher?.name || 'Unassigned',
               description: `Missed ~${missedCount} scheduled lesson(s). Expected ${expectedLessonsSoFar} logs up to Week ${selectedWeek}, found ${actualLessonsLogged}.`,
               missedCount
             });
          }

          // B. Coverage alert using timetable-informed progress
          const topics = topicIndex.get(classLevel, subject);
          const totalSubtopicsInCurriculum = countSubtopics(topics);
          
          if (totalSubtopicsInCurriculum > 0) {
            const coveredSubtopics = new Set(classSubjectLogs.map(l => l.subtopic)).size;
            const actualCoverage = Math.round((coveredSubtopics / totalSubtopicsInCurriculum) * 100);
            
            // Expected coverage based on periods scheduled so far vs total periods in term
            const totalPeriodsInTerm = periodsPerWeek * totalWeeksInTerm;
            const expectedCoverage = Math.round((expectedLessonsSoFar / totalPeriodsInTerm) * 100);
            
            const gap = expectedCoverage - actualCoverage;

            if (gap >= 20) {
              const teacher = users.find(u => u.class === classLevel && u.subject === subject && u.role === 'teacher');
              generatedAlerts.push({
                type: 'coverage',
                severity: 'critical',
                class: classLevel,
                subject,
                teacher: teacher?.name || 'Unassigned',
                description: `${gap}% below schedule (${actualCoverage}% covered vs ${expectedCoverage}% expected by week ${selectedWeek})`,
                gap
              });
            } else if (gap >= 10) {
              const teacher = users.find(u => u.class === classLevel && u.subject === subject && u.role === 'teacher');
              generatedAlerts.push({
                type: 'coverage',
                severity: 'warning',
                class: classLevel,
                subject,
                teacher: teacher?.name || 'Unassigned',
                description: `${gap}% below schedule (${actualCoverage}% covered vs ${expectedCoverage}% expected by week ${selectedWeek})`,
                gap
              });
            }
          }
        });
      });

      // 2. Homework alerts
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      homework.forEach(hw => {
        if (currentUser?.role === 'hod' && hw.subject !== currentUser.subject) return;

        if (!hw.marked_date) {
          const givenDate = new Date(hw.given_date);
          const dueDate = new Date(hw.due_date);
          const daysSinceGiven = Math.round((today - givenDate) / 86400000);
          const isPastDue = dueDate < today;

          if (isPastDue || daysSinceGiven >= 5) {
            const teacher = users.find(u => u.id === hw.teacher_id);
            generatedAlerts.push({
              type: 'homework',
              severity: isPastDue ? 'critical' : 'warning',
              class: hw.class,
              subject: hw.subject,
              teacher: teacher?.name || 'Unknown',
              description: isPastDue 
                ? `Homework "${hw.title}" is overdue and unmarked`
                : `Homework "${hw.title}" unmarked for ${daysSinceGiven} days`,
              days: daysSinceGiven
            });
          }
        }
      });

      // 3. Assessment alerts
      assessments.forEach(assessment => {
        if (currentUser?.role === 'hod' && assessment.subject !== currentUser.subject) return;

        const avgPercentage = Math.round((assessment.avg_score / assessment.max_score) * 100);
        if (avgPercentage < 50) {
          const teacher = users.find(u => u.id === assessment.teacher_id);
          generatedAlerts.push({
            type: 'assessment',
            severity: 'critical',
            class: assessment.class,
            subject: assessment.subject,
            teacher: teacher?.name || 'Unknown',
            description: `Assessment "${assessment.topic_name}" scored ${avgPercentage}% average - revision needed`,
            score: avgPercentage
          });
        }
      });

      // 4. Learner-level risk (average below 50% or homework completion below 60%)
      const matchesSubject = (entry) =>
        currentUser?.role !== 'teacher' && currentUser?.role !== 'hod'
          ? true
          : entry.subject === currentUser.subject;

      const termAssessmentsById = new Map(
        assessments.filter(matchesSubject).map((entry) => [entry.id, entry])
      );
      const termHomeworkById = new Map(
        homework.filter(matchesSubject).map((entry) => [entry.id, entry])
      );

      const relevantStudents = studentRows.filter((student) => {
        if (currentUser?.role === 'teacher' && student.class !== currentUser.class) return false;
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
        .slice(0, 8);

      riskLearners.forEach((entry) => {
        const parts = [];
        if (entry.averagePercent !== null) parts.push(`${entry.averagePercent}% assessment average`);
        if (entry.completionPercent !== null) parts.push(`${entry.completionPercent}% homework completion`);

        generatedAlerts.push({
          type: 'learner',
          severity: entry.averagePercent !== null && entry.averagePercent < 40 ? 'critical' : 'warning',
          class: entry.student.class,
          subject: 'Learner',
          learnerName: entry.student.name,
          learnerId: entry.student.id,
          teacher: '',
          description: `${entry.student.name} needs support: ${parts.join(' and ')}.`,
          score: entry.averagePercent,
        });
      });

      // 5. Attendance risk over the last 20 school days
      const studentById = new Map(studentRows.map((student) => [student.id, student]));
      const attendanceRisks = lowAttendanceStudents(
        summarizeByStudent(
          attendanceRows.filter((record) => studentById.has(record.student_id))
        ),
        { threshold: 80, minDays: 5 }
      );

      attendanceRisks.slice(0, 8).forEach((risk) => {
        const student = studentById.get(risk.studentId);
        if (!student) return;
        if (currentUser?.role === 'teacher' && student.class !== currentUser.class) return;

        generatedAlerts.push({
          type: 'attendance',
          severity: risk.rate < 60 ? 'critical' : 'warning',
          class: student.class,
          subject: 'Attendance',
          learnerName: student.name,
          learnerId: student.id,
          teacher: '',
          description: `${student.name} attended ${risk.rate}% of ${risk.total} recorded days (${risk.absent} absent, ${risk.late} late).`,
          rate: risk.rate,
        });
      });

      // 6. Question-level mastery below 60%, grouped by class + subject + topic
      if (assessments.length > 0) {
        const assessmentIds = assessments.map((assessment) => assessment.id);
        const idFilter = assessmentIds.map((id) => `assessment_id = "${id}"`).join(' || ');
        const [questionRows, questionResultRows] = await Promise.all([
          pb.collection('st_exam_questions').getFullList({
            filter: `(${idFilter})`,
            $autoCancel: false,
          }),
          pb.collection('st_question_results').getFullList({
            filter: `(${idFilter})`,
            $autoCancel: false,
          }),
        ]);

        const groupsByClassSubject = new Map();
        assessments.forEach((assessment) => {
          const key = `${assessment.class}::${assessment.subject}`;
          if (!groupsByClassSubject.has(key)) {
            groupsByClassSubject.set(key, {
              classLevel: assessment.class,
              subject: assessment.subject,
              assessmentIds: [],
            });
          }
          groupsByClassSubject.get(key).assessmentIds.push(assessment.id);
        });

        groupsByClassSubject.forEach((groupInfo) => {
          const groupQuestions = questionRows.filter((question) =>
            groupInfo.assessmentIds.includes(question.assessment_id)
          );
          if (groupQuestions.length === 0) return;
          const groupQuestionIds = new Set(groupQuestions.map((question) => question.id));
          const groupResults = questionResultRows.filter((result) =>
            groupQuestionIds.has(result.question_id)
          );
          const groupStudents = studentRows.filter(
            (student) => student.class === groupInfo.classLevel
          );
          const mastery = buildTopicMastery({
            questions: groupQuestions,
            results: groupResults,
            students: groupStudents,
          });
          const groups = buildInterventionGroups({
            mastery,
            threshold: 60,
            className: groupInfo.classLevel,
            subject: groupInfo.subject,
            maxGroups: 4,
          });

          groups.forEach((group) => {
            generatedAlerts.push({
              type: 'mastery',
              severity: group.severity === 'high' ? 'critical' : 'warning',
              class: groupInfo.classLevel,
              subject: groupInfo.subject,
              topicName: group.topicName,
              teacher: users.find(
                (user) =>
                  user.role === 'teacher' &&
                  user.class === groupInfo.classLevel &&
                  user.subject === groupInfo.subject
              )?.name || 'Unassigned',
              description: `${group.count} learner${group.count === 1 ? '' : 's'} below 60% in ${group.topicName} (group average ${group.average}%).`,
              count: group.count,
              learnerNames: group.learners.slice(0, 4).map((learner) => learner.name),
            });
          });
        });
      }

      // Sort: critical first, then by relative metric
      generatedAlerts.sort((a, b) => {
        if (a.severity !== b.severity) return a.severity === 'critical' ? -1 : 1;
        if (a.type === 'mastery' && b.type !== 'mastery') return -1;
        if (b.type === 'mastery' && a.type !== 'mastery') return 1;
        if (a.type === 'mastery' && b.type === 'mastery') return (b.count || 0) - (a.count || 0);
        if (a.type === 'missed_lesson' && b.type === 'missed_lesson') return (b.missedCount || 0) - (a.missedCount || 0);
        if (a.type === 'coverage' && b.type === 'coverage') return (b.gap || 0) - (a.gap || 0);
        if (a.type === 'homework' && b.type === 'homework') return (b.days || 0) - (a.days || 0);
        if (a.type === 'assessment' && b.type === 'assessment') return (a.score || 100) - (b.score || 100);
        return 0;
      });

      setAlerts(generatedAlerts);
    } catch (error) {
      console.error('Error generating alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'missed_lesson': return Clock;
      case 'coverage': return TrendingDown;
      case 'homework': return FileX;
      case 'assessment': return AlertCircle;
      case 'learner': return UserRound;
      case 'attendance': return CalendarCheck;
      case 'mastery': return Flame;
      default: return AlertTriangle;
    }
  };

  const filteredAlerts = filterType === 'all' 
    ? alerts 
    : alerts.filter(a => a.type === filterType);

  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Generating timetable-aware alerts...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`Alerts - ${selectedTerm} - SyllaTrack`}</title>
        <meta name="description" content="View curriculum coverage alerts and teaching notifications" />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
              <div>
                <h1 className="text-3xl font-bold text-foreground mb-2">System Alerts</h1>
                <p className="text-muted-foreground text-balance">
                  {selectedTerm} - Week {selectedWeek} • {filteredAlerts.length} active alerts calculated against timetable schedules
                </p>
              </div>

              <div className="flex items-center gap-4">
                <Label>Filter by category:</Label>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-[200px] bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Alerts</SelectItem>
                    <SelectItem value="missed_lesson">Missed Lessons</SelectItem>
                    <SelectItem value="coverage">Coverage Gaps</SelectItem>
                    <SelectItem value="homework">Overdue Homework</SelectItem>
                    <SelectItem value="assessment">Low Assessments</SelectItem>
                    <SelectItem value="learner">Learner Risk</SelectItem>
                    <SelectItem value="attendance">Attendance Risk</SelectItem>
                    <SelectItem value="mastery">Mastery Gaps</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {filteredAlerts.length === 0 ? (
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="py-16 text-center">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <AlertTriangle className="w-8 h-8 text-primary opacity-80" />
                    </div>
                    <p className="text-xl font-medium text-foreground">No alerts to display</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      {filterType === 'all' 
                        ? 'Classes are running perfectly according to the timetable!' 
                        : `No ${filterType.replace('_', ' ')} alerts at this time`}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {filteredAlerts.map((alert, idx) => {
                    const Icon = getAlertIcon(alert.type);
                    const isCritical = alert.severity === 'critical';
                    return (
                      <Card 
                        key={idx} 
                        className={`bg-card transition-shadow hover:shadow-md ${
                          isCritical ? 'border-l-4 border-l-critical border-border' : 'border-l-4 border-l-warning border-border'
                        }`}
                      >
                        <CardHeader className="py-4 px-5">
                          <div className="flex items-start gap-4">
                            <div className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
                              isCritical ? 'bg-critical/10 text-critical' : 'bg-warning/10 text-warning'
                            }`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-1">
                                <CardTitle className="text-base font-semibold truncate text-foreground">
                                  {alert.learnerId ? (
                                    <Link to={`/students/${alert.learnerId}`} className="hover:text-primary">
                                      {alert.learnerName}
                                    </Link>
                                  ) : alert.topicName ? (
                                    `${alert.class} ${alert.subject} · ${alert.topicName}`
                                  ) : (
                                    `${alert.class} ${alert.subject}`
                                  )}
                                </CardTitle>
                                <Badge 
                                  variant={isCritical ? 'destructive' : 'secondary'}
                                  className={!isCritical ? 'bg-warning/20 text-warning hover:bg-warning/30 border-transparent' : ''}
                                >
                                  {isCritical ? 'Critical' : 'Warning'}
                                </Badge>
                                <span className="text-xs text-muted-foreground sm:ml-auto">
                                  {alert.learnerId
                                    ? `${alert.class} learner`
                                    : <>Teacher: <span className="font-medium text-foreground">{alert.teacher}</span></>}
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground text-balance">
                                {alert.description}
                              </p>
                              {alert.type === 'mastery' && (
                                <Link
                                  to="/mastery"
                                  className="mt-2 inline-flex text-xs font-medium text-primary hover:underline"
                                >
                                  Open mastery dashboard →
                                </Link>
                              )}
                            </div>
                          </div>
                        </CardHeader>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
};

export default AlertsPage;