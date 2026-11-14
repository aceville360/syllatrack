import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { FileText, Plus, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';
import { useAcademic } from '@/contexts/AcademicContext';
import { loadStudents, loadHomeworkSubmissions, saveHomeworkSubmissions } from '@/lib/students';
import { Checkbox } from '@/components/ui/checkbox';
import { CLASS_LEVELS, SUBJECTS, loadTopics } from '@/lib/curriculum';
import { toast } from 'sonner';

const HomeworkTrackerPage = () => {
  const { currentUser, schoolId } = useAuth();
  const { term: selectedTerm } = useAcademic();
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState(currentUser?.class || 'P4');
  const [selectedSubject, setSelectedSubject] = useState(currentUser?.subject || 'Science');
  const [homework, setHomework] = useState([]);
  const [topics, setTopics] = useState([]);
  const [students, setStudents] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [markRows, setMarkRows] = useState({});
  const [showGiveForm, setShowGiveForm] = useState(false);
  const [markingHomework, setMarkingHomework] = useState(null);
  const [giveFormData, setGiveFormData] = useState({
    topic_id: '',
    title: '',
    given_date: new Date().toISOString().split('T')[0],
    due_date: '',
    total_learners: '',
    notes: ''
  });
  const [markFormData, setMarkFormData] = useState({
    submitted_count: '',
    marked_count: '',
    avg_score: '',
    marked_date: new Date().toISOString().split('T')[0]
  });
  const [submitting, setSubmitting] = useState(false);

  const classes = CLASS_LEVELS;
  const subjects = SUBJECTS;

  useEffect(() => {
    if (schoolId) {
      fetchHomework();
    } else {
      setLoading(false);
    }
  }, [selectedClass, selectedSubject, selectedTerm, currentUser, schoolId]);

  const fetchHomework = async () => {
    setLoading(true);
    try {
      const baseFilter = `school_id = "${schoolId}" && class = "${selectedClass}" && subject = "${selectedSubject}" && term = "${selectedTerm}"`;
      const filter = currentUser?.role === 'teacher' 
        ? `teacher_id = "${currentUser.id}" && ${baseFilter}` 
        : baseFilter;

      const [{ topics: topicRows }, data, studentRows] = await Promise.all([
        loadTopics({ schoolId, classLevel: selectedClass, subject: selectedSubject, term: selectedTerm }),
        pb.collection('st_homework').getFullList({
          filter,
          sort: '-given_date',
          $autoCancel: false
        }),
        loadStudents({ schoolId, classLevel: selectedClass }),
      ]);

      const submissionRows = data.length
        ? await loadHomeworkSubmissions({ schoolId, homeworkIds: data.map((entry) => entry.id) })
        : [];

      setTopics(topicRows);
      setHomework(data);
      setStudents(studentRows);
      setSubmissions(submissionRows);
    } catch (error) {
      console.error('Error fetching homework:', error);
      toast.error('Failed to load homework');
    } finally {
      setLoading(false);
    }
  };

  const handleGiveHomework = async (e) => {
    e.preventDefault();
    if (!giveFormData.topic_id) {
      toast.error('Select the topic this homework covers');
      return;
    }
    if (!schoolId) {
      toast.error('School context is missing. Please refresh or re-login.');
      return;
    }
    setSubmitting(true);

    try {
      await pb.collection('st_homework').create({
        teacher_id: currentUser.id,
        class: selectedClass,
        subject: selectedSubject,
        term: selectedTerm,
        topic_id: giveFormData.topic_id,
        title: giveFormData.title,
        given_date: giveFormData.given_date,
        due_date: giveFormData.due_date,
        total_learners: parseInt(giveFormData.total_learners),
        notes: giveFormData.notes,
        school_id: schoolId
      }, { $autoCancel: false });

      toast.success('Homework assigned successfully');
      setShowGiveForm(false);
      setGiveFormData({
        topic_id: '',
        title: '',
        given_date: new Date().toISOString().split('T')[0],
        due_date: '',
        total_learners: '',
        notes: ''
      });
      fetchHomework();
    } catch (error) {
      console.error('Error giving homework:', error);
      toast.error('Failed to assign homework');
    } finally {
      setSubmitting(false);
    }
  };

  const startMarking = (homeworkEntry) => {
    const rows = {};
    students.forEach((student) => {
      const existing = submissions.find(
        (submission) =>
          submission.homework_id === homeworkEntry.id && submission.student_id === student.id
      );
      rows[student.id] = {
        submitted: Boolean(existing?.submitted),
        marked: Boolean(existing?.marked),
        score: existing?.score ?? '',
      };
    });
    setMarkRows(rows);
    setMarkFormData({
      submitted_count: homeworkEntry.submitted_count ?? '',
      marked_count: homeworkEntry.marked_count ?? '',
      avg_score: homeworkEntry.avg_score ?? '',
      marked_date: new Date().toISOString().split('T')[0],
    });
    setMarkingHomework(homeworkEntry.id);
  };

  const updateMarkRow = (studentId, patch) => {
    setMarkRows((current) => ({
      ...current,
      [studentId]: { ...(current[studentId] || {}), ...patch },
    }));
  };

  const handleMarkHomework = async (e, homeworkId) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const useLearnerMarks = students.length > 0;
      let aggregates;

      if (useLearnerMarks) {
        const rows = students.map((student) => ({
          student_id: student.id,
          submitted: Boolean(markRows[student.id]?.submitted),
          marked: Boolean(markRows[student.id]?.marked),
          score: markRows[student.id]?.score ?? '',
          remarks: '',
        }));

        const scores = rows
          .filter((row) => row.marked && row.score !== '')
          .map((row) => Number(row.score));

        aggregates = {
          submitted_count: rows.filter((row) => row.submitted).length,
          marked_count: rows.filter((row) => row.marked).length,
          avg_score: scores.length
            ? Math.round((scores.reduce((sum, value) => sum + value, 0) / scores.length) * 10) / 10
            : 0,
        };

        await saveHomeworkSubmissions({ schoolId, homeworkId, rows });
      } else {
        aggregates = {
          submitted_count: parseInt(markFormData.submitted_count) || 0,
          marked_count: parseInt(markFormData.marked_count) || 0,
          avg_score: parseFloat(markFormData.avg_score) || 0,
        };
      }

      await pb.collection('st_homework').update(homeworkId, {
        ...aggregates,
        marked_date: markFormData.marked_date
      }, { $autoCancel: false });

      toast.success('Homework marked successfully');
      setMarkingHomework(null);
      setMarkRows({});
      setMarkFormData({
        submitted_count: '',
        marked_count: '',
        avg_score: '',
        marked_date: new Date().toISOString().split('T')[0]
      });
      fetchHomework();
    } catch (error) {
      console.error('Error marking homework:', error);
      toast.error('Failed to mark homework');
    } finally {
      setSubmitting(false);
    }
  };

  const getHomeworkStatus = (hw) => {
    if (hw.marked_date) return 'marked';
    const dueDate = new Date(hw.due_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (dueDate < today) return 'overdue';
    return 'pending';
  };

  const getTurnaroundDays = (hw) => {
    if (!hw.marked_date) return null;
    const given = new Date(hw.given_date);
    const marked = new Date(hw.marked_date);
    return Math.round((marked - given) / 86400000);
  };

  const stats = {
    total: homework.length,
    marked: homework.filter(hw => hw.marked_date).length,
    pending: homework.filter(hw => !hw.marked_date && new Date(hw.due_date) >= new Date()).length,
    overdue: homework.filter(hw => !hw.marked_date && new Date(hw.due_date) < new Date()).length
  };

  const canManageHomework = currentUser?.role === 'teacher' || currentUser?.role === 'hod';

  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading homework...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!schoolId) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center p-8">
          <Card className="max-w-md w-full text-center p-8">
            <CardTitle className="text-destructive mb-2">Configuration Error</CardTitle>
            <p className="text-muted-foreground">Your account is not associated with a valid school. Please contact your administrator.</p>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>{`Homework Tracker - ${selectedClass} ${selectedSubject} - SyllaTrack`}</title>
        <meta name="description" content="Track homework assignments and marking progress" />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-foreground mb-2">Homework Tracker</h1>
                  <p className="text-muted-foreground">{selectedTerm}</p>
                </div>
                {canManageHomework && (
                  <Button onClick={() => setShowGiveForm(!showGiveForm)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Give Homework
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

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card className="bg-card border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Given</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-foreground">{stats.total}</p>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Marked</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-success">{stats.marked}</p>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-warning">{stats.pending}</p>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Overdue</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-critical">{stats.overdue}</p>
                  </CardContent>
                </Card>
              </div>

              {showGiveForm && canManageHomework && (
                <Card className="bg-card border-border">
                  <CardHeader>
                    <CardTitle>Give Homework</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleGiveHomework} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="topic">Topic</Label>
                        <Select
                          value={giveFormData.topic_id}
                          onValueChange={(val) => setGiveFormData({ ...giveFormData, topic_id: val })}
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
                        <Label htmlFor="title">Title</Label>
                        <Input
                          id="title"
                          value={giveFormData.title}
                          onChange={(e) => setGiveFormData({ ...giveFormData, title: e.target.value })}
                          className="bg-background text-foreground"
                          placeholder="e.g., Worksheet on Plant Parts"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="given_date">Date Given</Label>
                          <Input
                            id="given_date"
                            type="date"
                            value={giveFormData.given_date}
                            onChange={(e) => setGiveFormData({ ...giveFormData, given_date: e.target.value })}
                            className="bg-background text-foreground"
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="due_date">Due Date</Label>
                          <Input
                            id="due_date"
                            type="date"
                            value={giveFormData.due_date}
                            onChange={(e) => setGiveFormData({ ...giveFormData, due_date: e.target.value })}
                            className="bg-background text-foreground"
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="total_learners">Total Learners</Label>
                          <Input
                            id="total_learners"
                            type="number"
                            min="1"
                            value={giveFormData.total_learners}
                            onChange={(e) => setGiveFormData({ ...giveFormData, total_learners: e.target.value })}
                            className="bg-background text-foreground"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="notes">Notes (optional)</Label>
                        <Textarea
                          id="notes"
                          value={giveFormData.notes}
                          onChange={(e) => setGiveFormData({ ...giveFormData, notes: e.target.value })}
                          className="bg-background text-foreground"
                          rows={3}
                        />
                      </div>

                      <div className="flex gap-2">
                        <Button type="submit" disabled={submitting}>
                          {submitting ? 'Assigning...' : 'Give Homework'}
                        </Button>
                        <Button type="button" variant="outline" onClick={() => setShowGiveForm(false)}>
                          Cancel
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              )}

              {homework.length === 0 ? (
                <Card className="bg-card border-border">
                  <CardContent className="py-12 text-center">
                    <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <p className="text-lg text-muted-foreground">No homework assigned yet</p>
                    {canManageHomework && (
                      <Button onClick={() => setShowGiveForm(true)} className="mt-4">
                        <Plus className="w-4 h-4 mr-2" />
                        Give First Homework
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {homework.map(hw => {
                    const status = getHomeworkStatus(hw);
                    const turnaroundDays = getTurnaroundDays(hw);
                    const topic = topics.find(t => t.id === hw.topic_id || t.curriculum_key === hw.topic_id);
                    const isMarking = markingHomework === hw.id;

                    return (
                      <Card key={hw.id} className="bg-card border-border">
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <CardTitle className="text-lg mb-1">{hw.title}</CardTitle>
                              <p className="text-sm text-muted-foreground">{topic?.name || 'Unknown Topic'}</p>
                            </div>
                            {status === 'marked' && (
                              <Badge variant="default" className="bg-success text-success-foreground">
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                                Marked
                              </Badge>
                            )}
                            {status === 'overdue' && (
                              <Badge variant="destructive">
                                <AlertCircle className="w-3 h-3 mr-1" />
                                Overdue ({Math.abs(Math.round((new Date(hw.due_date) - new Date()) / 86400000))}d)
                              </Badge>
                            )}
                            {status === 'pending' && (
                              <Badge variant="secondary" className="bg-warning/20 text-warning">
                                <Clock className="w-3 h-3 mr-1" />
                                Pending
                              </Badge>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Date Given</p>
                              <p className="text-sm font-medium text-foreground">
                                {new Date(hw.given_date).toLocaleDateString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Due Date</p>
                              <p className="text-sm font-medium text-foreground">
                                {new Date(hw.due_date).toLocaleDateString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground mb-1">Learners</p>
                              <p className="text-sm font-medium text-foreground">{hw.total_learners}</p>
                            </div>
                            {hw.marked_date && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Turnaround</p>
                                <p className="text-sm font-medium text-foreground">{turnaroundDays} days</p>
                              </div>
                            )}
                          </div>

                          {!hw.marked_date && students.length > 0 && (() => {
                            const homeworkSubmissions = submissions.filter(
                              (submission) => submission.homework_id === hw.id
                            );
                            if (homeworkSubmissions.length === 0) return null;
                            const submitted = homeworkSubmissions.filter(
                              (submission) => submission.submitted
                            ).length;
                            return (
                              <p className="text-xs text-muted-foreground">
                                {submitted} of {students.length} learners marked as submitted so far.
                              </p>
                            );
                          })()}

                          {hw.marked_date && (
                            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Submitted</p>
                                <p className="text-lg font-semibold text-foreground">{hw.submitted_count}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Marked</p>
                                <p className="text-lg font-semibold text-foreground">{hw.marked_count}</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground mb-1">Avg Score</p>
                                <p className="text-lg font-semibold text-success">{hw.avg_score}%</p>
                              </div>
                            </div>
                          )}

                          {canManageHomework && (
                            <div className="pt-4 border-t border-border">
                              {isMarking ? (
                                <form onSubmit={(e) => handleMarkHomework(e, hw.id)} className="space-y-4">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium text-foreground">Mark Homework</h4>
                                    {students.length > 0 && (
                                      <span className="text-xs text-muted-foreground">
                                        {Object.values(markRows).filter((row) => row.submitted).length} of {students.length} submitted
                                      </span>
                                    )}
                                  </div>

                                  {students.length > 0 ? (
                                    <>
                                      <div className="max-h-72 overflow-y-auto rounded-lg border border-border bg-background divide-y divide-border">
                                        {students.map((student) => {
                                          const row = markRows[student.id] || { submitted: false, marked: false, score: '' };
                                          return (
                                            <div key={student.id} className="flex items-center gap-3 px-3 py-2">
                                              <Checkbox
                                                id={`submitted-${hw.id}-${student.id}`}
                                                checked={row.submitted}
                                                onCheckedChange={(checked) =>
                                                  updateMarkRow(student.id, {
                                                    submitted: Boolean(checked),
                                                    marked: checked ? row.marked : false,
                                                  })
                                                }
                                              />
                                              <label
                                                htmlFor={`submitted-${hw.id}-${student.id}`}
                                                className="flex-1 min-w-0 cursor-pointer"
                                              >
                                                <p className="text-sm font-medium text-foreground truncate">{student.name}</p>
                                                <p className="text-[11px] text-muted-foreground">
                                                  {row.submitted ? 'Submitted' : 'Not submitted'}
                                                </p>
                                              </label>
                                              <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
                                                <Checkbox
                                                  checked={row.marked}
                                                  disabled={!row.submitted}
                                                  onCheckedChange={(checked) =>
                                                    updateMarkRow(student.id, { marked: Boolean(checked) })
                                                  }
                                                />
                                                Marked
                                              </label>
                                              <Input
                                                type="number"
                                                min="0"
                                                max="100"
                                                value={row.score}
                                                disabled={!row.marked}
                                                onChange={(event) =>
                                                  updateMarkRow(student.id, { score: event.target.value })
                                                }
                                                className="h-8 w-20 bg-background"
                                                placeholder="%"
                                              />
                                            </div>
                                          );
                                        })}
                                      </div>
                                      <div className="flex items-center justify-between">
                                        <span className="text-xs text-muted-foreground">
                                          Counts and the average are calculated from these learner marks.
                                        </span>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => {
                                            const next = {};
                                            students.forEach((student) => {
                                              next[student.id] = {
                                                submitted: true,
                                                marked: true,
                                                score: markRows[student.id]?.score ?? '',
                                              };
                                            });
                                            setMarkRows(next);
                                          }}
                                        >
                                          Mark all submitted
                                        </Button>
                                      </div>
                                    </>
                                  ) : (
                                    <>
                                      <p className="text-xs text-muted-foreground">
                                        Add students to {selectedClass} to mark homework per learner. Until
                                        then, enter class totals.
                                      </p>
                                      <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                          <Label htmlFor="submitted_count">Submitted Count</Label>
                                          <Input
                                            id="submitted_count"
                                            type="number"
                                            min="0"
                                            max={hw.total_learners}
                                            value={markFormData.submitted_count}
                                            onChange={(e) => setMarkFormData({ ...markFormData, submitted_count: e.target.value })}
                                            className="bg-background text-foreground"
                                            required
                                          />
                                        </div>

                                        <div className="space-y-2">
                                          <Label htmlFor="marked_count">Marked Count</Label>
                                          <Input
                                            id="marked_count"
                                            type="number"
                                            min="0"
                                            value={markFormData.marked_count}
                                            onChange={(e) => setMarkFormData({ ...markFormData, marked_count: e.target.value })}
                                            className="bg-background text-foreground"
                                            required
                                          />
                                        </div>

                                        <div className="space-y-2">
                                          <Label htmlFor="avg_score">Average Score (%)</Label>
                                          <Input
                                            id="avg_score"
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="0.1"
                                            value={markFormData.avg_score}
                                            onChange={(e) => setMarkFormData({ ...markFormData, avg_score: e.target.value })}
                                            className="bg-background text-foreground"
                                            required
                                          />
                                        </div>
                                      </div>
                                    </>
                                  )}

                                  <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                      <Label htmlFor="marked_date">Date Marked</Label>
                                      <Input
                                        id="marked_date"
                                        type="date"
                                        value={markFormData.marked_date}
                                        onChange={(e) => setMarkFormData({ ...markFormData, marked_date: e.target.value })}
                                        className="bg-background text-foreground"
                                        required
                                      />
                                    </div>
                                  </div>

                                  <div className="flex gap-2">
                                    <Button type="submit" disabled={submitting}>
                                      {submitting ? 'Saving...' : 'Save Marking'}
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      onClick={() => setMarkingHomework(null)}
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                </form>
                              ) : (
                                <Button onClick={() => startMarking(hw)}>
                                  {hw.marked_date ? 'Update learner marks' : 'Mark Homework'}
                                </Button>
                              )}
                            </div>
                          )}

                          {hw.notes && (
                            <div className="pt-4 border-t border-border">
                              <p className="text-sm text-muted-foreground">{hw.notes}</p>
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
    </>
  );
};

export default HomeworkTrackerPage;