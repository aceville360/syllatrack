import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Plus, TrendingUp, TrendingDown, ClipboardCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';
import { useAcademic } from '@/contexts/AcademicContext';
import { CLASS_LEVELS, SUBJECTS, loadTopics, recordBelongsToTopic } from '@/lib/curriculum';
import { loadStudents, loadAssessmentResults, saveAssessmentResults } from '@/lib/students';
import AssessmentResultsDialog from '@/components/AssessmentResultsDialog';
import ExamMappingDialog from '@/components/ExamMappingDialog';
import { toast } from 'sonner';
import { ASSESSMENT_CATEGORY_LABELS, ASSESSMENT_CATEGORY_OPTIONS } from '@/lib/assessmentWeights';

const ModuleAssessmentsPage = () => {
  const { currentUser, schoolId } = useAuth();
  const { term: selectedTerm } = useAcademic();
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState(currentUser?.class || 'P4');
  const [selectedSubject, setSelectedSubject] = useState(currentUser?.subject || 'Science');
  const [assessments, setAssessments] = useState([]);
  const [topics, setTopics] = useState([]);
  const [students, setStudents] = useState([]);
  const [results, setResults] = useState([]);
  const [entryMode, setEntryMode] = useState('learners');
  const [scoreRows, setScoreRows] = useState({});
  const [resultsDialogAssessment, setResultsDialogAssessment] = useState(null);
  const [mappingAssessment, setMappingAssessment] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    topic_id: '',
    topic_name: '',
    category: 'class_assignment',
    date: new Date().toISOString().split('T')[0],
    max_score: '',
    avg_score: '',
    pass_count: '',
    fail_count: '',
    total_learners: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const classes = CLASS_LEVELS;
  const subjects = SUBJECTS;

  useEffect(() => {
    fetchAssessments();
    setScoreRows({});
  }, [selectedClass, selectedSubject, selectedTerm, currentUser, schoolId]);

  const fetchAssessments = async () => {
    if (!schoolId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const filter = pb.filter(
        `school_id = {:schoolId} && class = {:classLevel} && subject = {:subject} && term = {:term}${
          currentUser?.role === 'teacher' ? ' && teacher_id = {:teacherId}' : ''
        }`,
        {
          schoolId,
          classLevel: selectedClass,
          subject: selectedSubject,
          term: selectedTerm,
          teacherId: currentUser?.id,
        }
      );

      const [{ topics: topicRows }, data, studentRows] = await Promise.all([
        loadTopics({ schoolId, classLevel: selectedClass, subject: selectedSubject, term: selectedTerm }),
        pb.collection('st_assessments').getFullList({
          filter,
          sort: '-date',
          $autoCancel: false
        }),
        loadStudents({ schoolId, classLevel: selectedClass }),
      ]);

      const resultRows = data.length
        ? await loadAssessmentResults({ schoolId, assessmentIds: data.map((entry) => entry.id) })
        : [];

      setTopics(topicRows);
      setAssessments(data);
      setStudents(studentRows);
      setResults(resultRows);
      setEntryMode(studentRows.length > 0 ? 'learners' : 'aggregate');
    } catch (error) {
      console.error('Error fetching assessments:', error);
      toast.error('Failed to load assessments');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.topic_id) {
      toast.error('Select the topic this assessment covers');
      return;
    }

    const maxScore = parseFloat(formData.max_score);
    if (!Number.isFinite(maxScore) || maxScore <= 0) {
      toast.error('Enter a maximum score above zero');
      return;
    }

    if (entryMode === 'learners') {
      const entered = Object.values(scoreRows).filter(
        (value) => value !== '' && value !== undefined && value !== null
      );
      if (entered.length === 0) {
        toast.error('Enter at least one learner score, or switch to class totals.');
        return;
      }
    }

    setSubmitting(true);

    try {
      let learnerRows = [];
      let aggregates;

      if (entryMode === 'learners') {
        learnerRows = students.map((student) => ({
          student_id: student.id,
          score: scoreRows[student.id] ?? '',
          remarks: '',
        }));

        const entered = learnerRows
          .filter((row) => row.score !== '')
          .map((row) => Number(row.score));
        const passed = entered.filter((score) => score / maxScore >= 0.5).length;

        aggregates = {
          avg_score: Math.round((entered.reduce((sum, score) => sum + score, 0) / entered.length) * 10) / 10,
          pass_count: passed,
          fail_count: entered.length - passed,
          total_learners: entered.length,
        };
      } else {
        aggregates = {
          avg_score: parseFloat(formData.avg_score),
          pass_count: parseInt(formData.pass_count),
          fail_count: parseInt(formData.fail_count),
          total_learners: parseInt(formData.total_learners),
        };
      }

      const record = await pb.collection('st_assessments').create({
        teacher_id: currentUser.id,
        class: selectedClass,
        subject: selectedSubject,
        term: selectedTerm,
        topic_id: formData.topic_id,
        topic_name: formData.topic_name,
        category: formData.category,
        date: formData.date,
        max_score: maxScore,
        ...aggregates,
        notes: formData.notes,
        school_id: schoolId || ''
      }, { $autoCancel: false });

      if (entryMode === 'learners' && learnerRows.length > 0) {
        await saveAssessmentResults({
          schoolId,
          assessmentId: record.id,
          rows: learnerRows,
        });
      }

      toast.success('Assessment recorded successfully');
      setShowForm(false);
      setScoreRows({});
      setFormData({
        topic_id: '',
        topic_name: '',
        category: 'class_assignment',
        date: new Date().toISOString().split('T')[0],
        max_score: '',
        avg_score: '',
        pass_count: '',
        fail_count: '',
        total_learners: '',
        notes: ''
      });
      fetchAssessments();
    } catch (error) {
      console.error('Error recording assessment:', error);
      toast.error('Failed to record assessment');
    } finally {
      setSubmitting(false);
    }
  };

  const canAddAssessment = currentUser?.role === 'teacher' || currentUser?.role === 'hod';

  const getAssessmentsByTopic = () => {
    const grouped = {};
    topics.forEach(topic => {
      const topicAssessments = assessments.filter(a => recordBelongsToTopic(a, topic));
      if (topicAssessments.length > 0) {
        grouped[topic.id] = {
          topic,
          assessments: topicAssessments,
          latest: topicAssessments[0]
        };
      }
    });
    return grouped;
  };

  const groupedAssessments = getAssessmentsByTopic();

  const resultCounts = results.reduce((map, result) => {
    map.set(result.assessment_id, (map.get(result.assessment_id) || 0) + 1);
    return map;
  }, new Map());

  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading assessments...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`Module Assessments - ${selectedClass} ${selectedSubject} - SyllaTrack`}</title>
        <meta name="description" content="Track module assessment results and student performance" />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-foreground mb-2">Module Assessments</h1>
                  <p className="text-muted-foreground">{selectedTerm}</p>
                </div>
                {canAddAssessment && (
                  <Button onClick={() => setShowForm(!showForm)}>
                    <Plus className="w-4 h-4 mr-2" />
                    New Assessment
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap gap-4">
                {currentUser?.role !== 'teacher' && (
                  <div className="flex items-center gap-2">
                    <Label>Class:</Label>
                    <Select value={selectedClass} onValueChange={setSelectedClass}>
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {classes.map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {currentUser?.role !== 'teacher' && currentUser?.role !== 'hod' && (
                  <div className="flex items-center gap-2">
                    <Label>Subject:</Label>
                    <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                      <SelectTrigger className="w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {showForm && canAddAssessment && (
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle>Record New Assessment</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="topic">Topic</Label>
                        <Select
                          value={formData.topic_id}
                          onValueChange={(val) => {
                            const topic = topics.find(t => t.id === val);
                            setFormData({ ...formData, topic_id: val, topic_name: topic?.name || '' });
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select topic" />
                          </SelectTrigger>
                          <SelectContent>
                            {topics.map(topic => (
                              <SelectItem key={topic.id} value={topic.id}>{topic.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Assessment category</Label>
                        <Select
                          value={formData.category}
                          onValueChange={(value) => setFormData({ ...formData, category: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ASSESSMENT_CATEGORY_OPTIONS.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="date">Date</Label>
                          <Input
                            id="date"
                            type="date"
                            value={formData.date}
                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            className="bg-background text-foreground"
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="max_score">Maximum Score</Label>
                          <Input
                            id="max_score"
                            type="number"
                            min="1"
                            value={formData.max_score}
                            onChange={(e) => setFormData({ ...formData, max_score: e.target.value })}
                            className="bg-background text-foreground"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>How are results recorded?</Label>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant={entryMode === 'learners' ? 'default' : 'outline'}
                            onClick={() => setEntryMode('learners')}
                            disabled={students.length === 0}
                          >
                            Per learner ({students.length})
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={entryMode === 'aggregate' ? 'default' : 'outline'}
                            onClick={() => setEntryMode('aggregate')}
                          >
                            Class totals
                          </Button>
                        </div>
                        {students.length === 0 && (
                          <p className="text-xs text-muted-foreground">
                            Add students to this class from the Students page to record scores per learner.
                          </p>
                        )}
                      </div>

                      {entryMode === 'learners' && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Label>Learner scores</Label>
                            <span className="text-xs text-muted-foreground">
                              {Object.values(scoreRows).filter((value) => value !== '').length} of {students.length} entered
                            </span>
                          </div>
                          <div className="max-h-64 overflow-y-auto rounded-lg border border-border bg-background divide-y divide-border">
                            {students.map((student) => {
                              const value = scoreRows[student.id] ?? '';
                              const maxScore = Number(formData.max_score) || 0;
                              const percent =
                                value === '' || maxScore <= 0
                                  ? null
                                  : Math.round((Number(value) / maxScore) * 100);

                              return (
                                <div key={student.id} className="flex items-center gap-3 px-3 py-2">
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-foreground truncate">{student.name}</p>
                                    {student.admission_no && (
                                      <p className="text-[11px] text-muted-foreground">{student.admission_no}</p>
                                    )}
                                  </div>
                                  <Input
                                    type="number"
                                    min="0"
                                    max={formData.max_score || 100}
                                    step="0.5"
                                    value={value}
                                    onChange={(event) =>
                                      setScoreRows({ ...scoreRows, [student.id]: event.target.value })
                                    }
                                    className="h-8 w-24 bg-background"
                                    placeholder="—"
                                  />
                                  <span
                                    className={`text-xs tabular-nums w-10 text-right ${
                                      percent !== null && percent < 50 ? 'text-critical' : 'text-muted-foreground'
                                    }`}
                                  >
                                    {percent !== null ? `${percent}%` : ''}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {entryMode === 'aggregate' && (
                        <>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="total_learners">Total Learners</Label>
                          <Input
                            id="total_learners"
                            type="number"
                            min="1"
                            value={formData.total_learners}
                            onChange={(e) => setFormData({ ...formData, total_learners: e.target.value })}
                            className="bg-background text-foreground"
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="avg_score">Average Score</Label>
                          <Input
                            id="avg_score"
                            type="number"
                            min="0"
                            step="0.1"
                            value={formData.avg_score}
                            onChange={(e) => setFormData({ ...formData, avg_score: e.target.value })}
                            className="bg-background text-foreground"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="pass_count">Passed Count</Label>
                          <Input
                            id="pass_count"
                            type="number"
                            min="0"
                            value={formData.pass_count}
                            onChange={(e) => setFormData({ ...formData, pass_count: e.target.value })}
                            className="bg-background text-foreground"
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="fail_count">Failed Count</Label>
                          <Input
                            id="fail_count"
                            type="number"
                            min="0"
                            value={formData.fail_count}
                            onChange={(e) => setFormData({ ...formData, fail_count: e.target.value })}
                            className="bg-background text-foreground"
                            required
                          />
                        </div>
                      </div>

                      </>
                      )}

                      <div className="space-y-2">
                        <Label htmlFor="notes">Notes (optional)</Label>
                        <Textarea
                          id="notes"
                          value={formData.notes}
                          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                          className="bg-background text-foreground"
                          rows={3}
                        />
                      </div>

                      <div className="flex gap-2">
                        <Button type="submit" disabled={submitting}>
                          {submitting ? 'Recording...' : 'Record Assessment'}
                        </Button>
                        <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              )}

              {Object.keys(groupedAssessments).length === 0 ? (
                <Card className="bg-card border-border">
                  <CardContent className="py-12 text-center">
                    <ClipboardCheck className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <p className="text-lg text-muted-foreground">No assessments recorded yet</p>
                    {canAddAssessment && (
                      <Button onClick={() => setShowForm(true)} className="mt-4">
                        <Plus className="w-4 h-4 mr-2" />
                        Record First Assessment
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {Object.values(groupedAssessments).map(({ topic, latest }) => {
                    const avgPercentage = Math.round((latest.avg_score / latest.max_score) * 100);
                    const passRate = Math.round((latest.pass_count / latest.total_learners) * 100);
                    const isLow = avgPercentage < 50;

                    return (
                      <Card key={topic.id} className={`bg-card border-border ${isLow ? 'border-critical' : ''}`}>
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <CardTitle className="text-lg mb-1">{topic.name}</CardTitle>
                              <p className="text-sm text-muted-foreground">{topic.theme}</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {ASSESSMENT_CATEGORY_LABELS[latest.category] || 'Other assessment'}
                              </p>
                            </div>
                            {isLow && (
                              <Badge variant="destructive" className="flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                Low Score
                              </Badge>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">Latest Assessment</p>
                              <p className="text-sm font-medium text-foreground">
                                {new Date(latest.date).toLocaleDateString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-muted-foreground mb-1">Average Score</p>
                              <div className="flex items-center gap-2">
                                <p className={`text-2xl font-bold ${isLow ? 'text-critical' : 'text-success'}`}>
                                  {avgPercentage}%
                                </p>
                                {isLow ? (
                                  <TrendingDown className="w-5 h-5 text-critical" />
                                ) : (
                                  <TrendingUp className="w-5 h-5 text-success" />
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Passed</p>
                              <p className="text-lg font-semibold text-success">{latest.pass_count}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Failed</p>
                              <p className="text-lg font-semibold text-critical">{latest.fail_count}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Total</p>
                              <p className="text-lg font-semibold text-foreground">{latest.total_learners}</p>
                            </div>
                          </div>

                          <div>
                            <p className="text-xs text-muted-foreground mb-1">Pass Rate</p>
                            <p className="text-sm font-medium text-foreground">{passRate}%</p>
                          </div>

                          <div className="flex items-center justify-between gap-3 pt-4 border-t border-border">
                            <span className="text-xs text-muted-foreground">
                              {resultCounts.get(latest.id) || 0} of {students.length} learner scores recorded
                            </span>
                            {canAddAssessment && students.length > 0 && (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setMappingAssessment(latest)}
                                >
                                  Map questions
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setResultsDialogAssessment(latest)}
                                >
                                  Enter scores
                                </Button>
                              </div>
                            )}
                          </div>

                          {isLow && (
                            <div className="p-3 bg-critical/10 border border-critical/20 rounded-lg">
                              <p className="text-sm font-medium text-critical flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4" />
                                Below 50% — revision needed before next topic
                              </p>
                            </div>
                          )}

                          {latest.notes && (
                            <div className="pt-4 border-t border-border">
                              <p className="text-sm text-muted-foreground">{latest.notes}</p>
                            </div>
                          )}
                        </CardContent>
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

      <ExamMappingDialog
        open={Boolean(mappingAssessment)}
        assessment={mappingAssessment}
        students={students}
        onClose={() => setMappingAssessment(null)}
        onSaved={fetchAssessments}
      />

      <AssessmentResultsDialog
        open={Boolean(resultsDialogAssessment)}
        assessment={resultsDialogAssessment}
        students={students}
        onClose={() => setResultsDialogAssessment(null)}
        onSaved={fetchAssessments}
      />
    </>
  );
};

export default ModuleAssessmentsPage;