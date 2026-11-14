import React, { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { Plus, Trash2, ListChecks, Table2, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import { loadTopicIndex } from '@/lib/curriculum';
import { PASS_PERCENT, scorePercent } from '@/lib/studentStats';
import { loadAssessmentResults, saveAssessmentResults } from '@/lib/students';
import { toast } from 'sonner';

const round = (value) => Math.round(value * 100) / 100;

const ExamMappingDialog = ({ open, onClose, assessment, students, onSaved }) => {
  const { schoolId } = useAuth();
  const [tab, setTab] = useState('questions');
  const [questions, setQuestions] = useState([]);
  const [topics, setTopics] = useState([]);
  const [scores, setScores] = useState({});
  const [resultIds, setResultIds] = useState({});
  const [remarks, setRemarks] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removedQuestionIds, setRemovedQuestionIds] = useState([]);

  const maxScore = Number(assessment?.max_score) || 0;

  const load = async () => {
    if (!open || !assessment?.id || !schoolId) return;
    setLoading(true);
    try {
      const [questionRows, resultRows, topicIndex, totalRows] = await Promise.all([
        pb.collection('st_exam_questions').getFullList({
          filter: pb.filter('assessment_id = {:assessmentId}', { assessmentId: assessment.id }),
          sort: 'order_index,created',
          $autoCancel: false,
        }),
        pb.collection('st_question_results').getFullList({
          filter: pb.filter('assessment_id = {:assessmentId}', { assessmentId: assessment.id }),
          $autoCancel: false,
        }),
        loadTopicIndex({ schoolId, term: assessment.term }),
        loadAssessmentResults({ schoolId, assessmentIds: [assessment.id] }),
      ]);

      const availableTopics = topicIndex.get(assessment.class, assessment.subject);
      setTopics(availableTopics);

      const nextQuestions =
        questionRows.length > 0
          ? questionRows.map((row) => ({
              id: row.id,
              question_no: row.question_no || '',
              topic_id: row.topic_id || '',
              topic_name: row.topic_name || '',
              curriculum_key: row.curriculum_key || '',
              max_score: Number(row.max_score) || 0,
            }))
          : Array.from({ length: 4 }).map((_, index) => {
              const topic = availableTopics[index % Math.max(availableTopics.length, 1)];
              const base = Math.floor((maxScore / 4) * 100) / 100;
              const score = index === 3 ? round(maxScore - base * 3) : base;
              return {
                id: null,
                question_no: `Q${index + 1}`,
                topic_id: topic?.id || '',
                topic_name: topic?.name || '',
                curriculum_key: topic?.curriculum_key || '',
                max_score: score,
              };
            });

      setQuestions(nextQuestions);
      setRemovedQuestionIds([]);

      const nextScores = {};
      resultRows.forEach((result) => {
        nextScores[result.student_id] = {
          ...(nextScores[result.student_id] || {}),
          [result.question_id]: result.score,
        };
      });
      setScores(nextScores);

      const ids = {};
      resultRows.forEach((result) => {
        ids[`${result.question_id}:${result.student_id}`] = result.id;
      });
      setResultIds(ids);

      const remarksByStudent = {};
      totalRows.forEach((result) => {
        remarksByStudent[result.student_id] = result.remarks || '';
      });
      setRemarks(remarksByStudent);
      setTab('questions');
    } catch (error) {
      console.error('Failed to load exam mapping:', error);
      toast.error('Failed to load the exam mapping');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, assessment?.id, schoolId]);

  const updateQuestion = (index, patch) => {
    setQuestions((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row))
    );
  };

  const setTopic = (index, topicId) => {
    const topic = topics.find((entry) => entry.id === topicId);
    updateQuestion(index, {
      topic_id: topicId,
      topic_name: topic?.name || '',
      curriculum_key: topic?.curriculum_key || '',
    });
  };

  const addQuestion = () => {
    const topic = topics[0];
    setQuestions((current) => [
      ...current,
      {
        id: null,
        question_no: `Q${current.length + 1}`,
        topic_id: topic?.id || '',
        topic_name: topic?.name || '',
        curriculum_key: topic?.curriculum_key || '',
        max_score: 0,
      },
    ]);
  };

  const removeQuestion = (index) => {
    const row = questions[index];
    if (row.id) setRemovedQuestionIds((current) => [...current, row.id]);
    setQuestions((current) => current.filter((_, rowIndex) => rowIndex !== index));
  };

  const maxSum = round(questions.reduce((sum, row) => sum + (Number(row.max_score) || 0), 0));
  const mappingValid = questions.length > 0 && Math.abs(maxSum - maxScore) < 0.01;

  const saveMapping = async () => {
    if (!schoolId || !assessment?.id) return;

    if (questions.length === 0) {
      toast.error('Add at least one question.');
      return;
    }
    const missingTopic = questions.find((row) => !row.topic_id);
    if (missingTopic) {
      toast.error('Every question needs a curriculum topic.');
      return;
    }
    if (!mappingValid) {
      toast.error(`Question marks must add up to ${maxScore} (currently ${maxSum}).`);
      return;
    }

    setSaving(true);
    try {
      for (const questionId of removedQuestionIds) {
        const stale = await pb.collection('st_question_results').getFullList({
          filter: pb.filter('question_id = {:questionId}', { questionId }),
          $autoCancel: false,
        });
        for (const row of stale) {
          await pb.collection('st_question_results').delete(row.id, { $autoCancel: false });
        }
        await pb.collection('st_exam_questions').delete(questionId, { $autoCancel: false });
      }

      for (const [index, row] of questions.entries()) {
        const payload = {
          school_id: schoolId,
          assessment_id: assessment.id,
          question_no: row.question_no || `Q${index + 1}`,
          topic_id: row.topic_id,
          topic_name: row.topic_name,
          curriculum_key: row.curriculum_key || '',
          subtopic: '',
          max_score: Number(row.max_score),
          order_index: index,
        };
        if (row.id) {
          await pb.collection('st_exam_questions').update(row.id, payload, { $autoCancel: false });
        } else {
          await pb.collection('st_exam_questions').create(payload, { $autoCancel: false });
        }
      }

      toast.success('Question mapping saved');
      await load();
      setTab('scores');
      onSaved?.();
    } catch (error) {
      console.error('Failed to save question mapping:', error);
      toast.error('Failed to save the question mapping');
    } finally {
      setSaving(false);
    }
  };

  const updateScore = (studentId, questionId, value) => {
    setScores((current) => ({
      ...current,
      [studentId]: { ...(current[studentId] || {}), [questionId]: value },
    }));
  };

  const answeredCount = useMemo(() => {
    let count = 0;
    students.forEach((student) => {
      questions.forEach((question) => {
        if (question.id && scores[student.id]?.[question.id] !== undefined &&
            scores[student.id]?.[question.id] !== '') {
          count += 1;
        }
      });
    });
    return count;
  }, [scores, students, questions]);

  const saveScores = async () => {
    if (!schoolId || !assessment?.id) return;
    if (questions.some((question) => !question.id)) {
      toast.error('Save the question mapping first.');
      return;
    }

    const invalid = [];
    students.forEach((student) => {
      questions.forEach((question) => {
        const value = scores[student.id]?.[question.id];
        if (value === '' || value === undefined || value === null) return;
        const number = Number(value);
        if (!Number.isFinite(number) || number < 0 || number > Number(question.max_score)) {
          invalid.push(student.name);
        }
      });
    });
    if (invalid.length > 0) {
      toast.error(`Scores must be between 0 and each question maximum (${invalid[0]}).`);
      return;
    }

    setSaving(true);
    try {
      for (const student of students) {
        for (const question of questions) {
          const raw = scores[student.id]?.[question.id];
          const key = `${question.id}:${student.id}`;
          const existingId = resultIds[key];
          const empty = raw === '' || raw === undefined || raw === null;

          if (empty) {
            if (existingId) {
              await pb.collection('st_question_results').delete(existingId, { $autoCancel: false });
            }
            continue;
          }

          const payload = {
            school_id: schoolId,
            assessment_id: assessment.id,
            question_id: question.id,
            student_id: student.id,
            score: Number(raw),
          };
          if (existingId) {
            await pb.collection('st_question_results').update(existingId, payload, { $autoCancel: false });
          } else {
            await pb.collection('st_question_results').create(payload, { $autoCancel: false });
          }
        }
      }

      // Keep the whole-assessment result in sync with the question scores.
      const rows = students
        .map((student) => {
          const values = questions
            .map((question) => scores[student.id]?.[question.id])
            .filter((value) => value !== '' && value !== undefined && value !== null)
            .map(Number);
          return {
            student_id: student.id,
            score: values.length > 0 ? round(values.reduce((sum, value) => sum + value, 0)) : '',
            remarks: remarks[student.id] || '',
          };
        })
        .filter((row) => row.score !== '');
      await saveAssessmentResults({ schoolId, assessmentId: assessment.id, rows });

      const entered = rows
        .map((row) => (row.score === '' ? null : Number(row.score)))
        .filter((value) => value !== null);
      if (entered.length > 0) {
        const average = round(entered.reduce((sum, value) => sum + value, 0) / entered.length);
        const percents = entered.map((value) => scorePercent(value, maxScore) ?? 0);
        const passed = percents.filter((percent) => percent >= PASS_PERCENT).length;
        await pb.collection('st_assessments').update(
          assessment.id,
          {
            avg_score: average,
            pass_count: passed,
            fail_count: entered.length - passed,
            total_learners: entered.length,
          },
          { $autoCancel: false }
        );
      }

      toast.success('Question scores saved');
      onSaved?.();
      onClose();
    } catch (error) {
      console.error('Failed to save question scores:', error);
      toast.error('Failed to save question scores');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="bg-card border-border sm:max-w-[1000px] max-h-[92vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Exam questions and topic scores</DialogTitle>
          <DialogDescription>
            {assessment?.topic_name || 'Assessment'} · {assessment?.class} {assessment?.subject} ·{' '}
            {maxScore} marks. Map each question to a syllabus topic, then enter per-learner scores.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Button
            size="sm"
            variant={tab === 'questions' ? 'default' : 'outline'}
            onClick={() => setTab('questions')}
          >
            <ListChecks className="w-4 h-4 mr-1.5" /> Questions
          </Button>
          <Button
            size="sm"
            variant={tab === 'scores' ? 'default' : 'outline'}
            onClick={() => setTab('scores')}
          >
            <Table2 className="w-4 h-4 mr-1.5" /> Scores
          </Button>
          {tab === 'questions' && (
            <Badge variant="outline" className={mappingValid ? 'text-success' : 'text-critical'}>
              {maxSum} / {maxScore} marks
            </Badge>
          )}
          {tab === 'scores' && <Badge variant="outline">{answeredCount} scores</Badge>}
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : tab === 'questions' ? (
          <>
            {topics.length === 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                No syllabus topics found for {assessment?.class} {assessment?.subject}. Import the
                curriculum first, or pick another assessment.
              </div>
            )}

            <div className="flex-1 overflow-y-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/30 text-left text-xs uppercase tracking-wider text-muted-foreground sticky top-0">
                  <tr>
                    <th className="px-3 py-2 font-semibold w-20">Question</th>
                    <th className="px-3 py-2 font-semibold">Curriculum topic</th>
                    <th className="px-3 py-2 font-semibold w-24">Marks</th>
                    <th className="px-3 py-2 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {questions.map((question, index) => (
                    <tr key={question.id || `new-${index}`} className="border-t border-border">
                      <td className="px-3 py-1.5">
                        <Input
                          value={question.question_no}
                          onChange={(event) => updateQuestion(index, { question_no: event.target.value })}
                          className="h-8 bg-background"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <Select value={question.topic_id} onValueChange={(value) => setTopic(index, value)}>
                          <SelectTrigger className="h-8 bg-background">
                            <SelectValue placeholder="Select a topic" />
                          </SelectTrigger>
                          <SelectContent>
                            {topics.map((topic) => (
                              <SelectItem key={topic.id} value={topic.id}>
                                {topic.name} · {topic.theme}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="px-3 py-1.5">
                        <Input
                          type="number"
                          min="0"
                          step="0.5"
                          value={question.max_score}
                          onChange={(event) =>
                            updateQuestion(index, { max_score: event.target.value })
                          }
                          className="h-8 bg-background"
                        />
                      </td>
                      <td className="px-3 py-1.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeQuestion(index)}
                          title="Remove question"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <DialogFooter className="!justify-between">
              <Button variant="outline" onClick={addQuestion} disabled={topics.length === 0}>
                <Plus className="w-4 h-4 mr-2" /> Add question
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={onClose} disabled={saving}>
                  Cancel
                </Button>
                <Button onClick={saveMapping} disabled={saving || topics.length === 0}>
                  {saving ? 'Saving...' : 'Save mapping'}
                </Button>
              </div>
            </DialogFooter>
          </>
        ) : questions.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="text-sm text-muted-foreground">Save the question mapping first.</p>
            <Button variant="outline" onClick={() => setTab('questions')}>
              Back to questions
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/30 text-left text-xs uppercase tracking-wider text-muted-foreground sticky top-0 z-10">
                  <tr>
                    <th className="px-3 py-2 font-semibold sticky left-0 bg-muted/30 min-w-40">Learner</th>
                    {questions.map((question) => (
                      <th key={question.id} className="px-2 py-2 font-semibold text-center min-w-20">
                        {question.question_no || 'Q'}<br />
                        <span className="font-normal normal-case text-[10px]">{question.topic_name}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id} className="border-t border-border">
                      <td className="px-3 py-1.5 sticky left-0 bg-card">
                        <p className="font-medium text-foreground">{student.name}</p>
                        {student.admission_no && (
                          <p className="text-[11px] text-muted-foreground">{student.admission_no}</p>
                        )}
                      </td>
                      {questions.map((question) => (
                        <td key={question.id} className="px-1.5 py-1.5">
                          <Input
                            type="number"
                            min="0"
                            max={question.max_score}
                            step="0.5"
                            value={scores[student.id]?.[question.id] ?? ''}
                            onChange={(event) =>
                              updateScore(student.id, question.id, event.target.value)
                            }
                            className="h-8 bg-background text-center"
                            placeholder="—"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={onClose} disabled={saving}>
                Cancel
              </Button>
              <Button onClick={saveScores} disabled={saving}>
                {saving ? 'Saving...' : 'Save scores'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ExamMappingDialog;
