import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { ChevronDown, ChevronUp, CheckCircle2, Circle, Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';
import { useAcademic } from '@/contexts/AcademicContext';
import { CLASS_LEVELS, SUBJECTS, loadTopics, recordBelongsToTopic } from '@/lib/curriculum';
import { toast } from 'sonner';

const LessonLogPage = () => {
  const { currentUser, schoolId } = useAuth();
  const { term: selectedTerm, week: selectedWeek, expectedCoverage } = useAcademic();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState(searchParams.get('class') || (currentUser?.class || 'P4'));
  const [selectedSubject, setSelectedSubject] = useState(searchParams.get('subject') || (currentUser?.subject || 'Science'));
  const [topics, setTopics] = useState([]);
  const [lessonLogs, setLessonLogs] = useState([]);
  const [expandedTopic, setExpandedTopic] = useState(null);
  const [showLogForm, setShowLogForm] = useState(null);
  const [formData, setFormData] = useState({
    subtopic: '',
    date: new Date().toISOString().split('T')[0],
    duration_mins: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const classes = CLASS_LEVELS;
  const subjects = SUBJECTS;

  useEffect(() => {
    setSearchParams({ class: selectedClass, subject: selectedSubject });
    if (schoolId) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [selectedClass, selectedSubject, selectedTerm, currentUser, schoolId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { topics: topicsData } = await loadTopics({
        schoolId,
        classLevel: selectedClass,
        subject: selectedSubject,
        term: selectedTerm,
      });
      setTopics(topicsData);

      const baseFilter = `school_id = "${schoolId}" && class = "${selectedClass}" && subject = "${selectedSubject}" && term = "${selectedTerm}"`;
      const filter = currentUser?.role === 'teacher' 
        ? `teacher_id = "${currentUser.id}" && ${baseFilter}` 
        : baseFilter;

      const logs = await pb.collection('st_lesson_logs').getFullList({
        filter,
        sort: '-date',
        $autoCancel: false
      });
      setLessonLogs(logs);
    } catch (error) {
      console.error('Error fetching lesson log data:', error);
      toast.error('Failed to load lesson log data');
    } finally {
      setLoading(false);
    }
  };

  const calculateCoverage = (topic) => {
    const coveredSubtopics = new Set(
      lessonLogs
        .filter(log => recordBelongsToTopic(log, topic))
        .map(log => log.subtopic)
    );
    if (!topic.subtopics?.length) return 0;
    return Math.round((coveredSubtopics.size / topic.subtopics.length) * 100);
  };

  const getTopicLessons = (topicId) => {
    const topic = topics.find(entry => entry.id === topicId);
    if (!topic) return [];
    return lessonLogs.filter(log => recordBelongsToTopic(log, topic));
  };

  const handleLogLesson = async (e, topicId) => {
    e.preventDefault();
    if (!formData.subtopic) {
      toast.error('Select the subtopic you taught');
      return;
    }
    if (!schoolId) {
      toast.error('School context is missing. Please refresh or re-login.');
      return;
    }
    setSubmitting(true);

    try {
      await pb.collection('st_lesson_logs').create({
        teacher_id: currentUser.id,
        class: selectedClass,
        subject: selectedSubject,
        term: selectedTerm,
        topic_id: topicId,
        subtopic: formData.subtopic,
        date: formData.date,
        duration_mins: parseFloat(formData.duration_mins),
        notes: formData.notes,
        school_id: schoolId
      }, { $autoCancel: false });

      toast.success('Lesson logged successfully');
      setShowLogForm(null);
      setFormData({
        subtopic: '',
        date: new Date().toISOString().split('T')[0],
        duration_mins: '',
        notes: ''
      });
      fetchData();
    } catch (error) {
      console.error('Error logging lesson:', error);
      toast.error('Failed to log lesson');
    } finally {
      setSubmitting(false);
    }
  };

  const totalSubtopics = topics.reduce((sum, t) => sum + t.subtopics.length, 0);
  const coveredSubtopics = new Set(lessonLogs.map(l => l.subtopic)).size;
  const overallCoverage = totalSubtopics > 0 ? Math.round((coveredSubtopics / totalSubtopics) * 100) : 0;

  const canLogLesson = currentUser?.role === 'teacher' || currentUser?.role === 'hod';

  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading lesson log...</p>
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
        <title>{`Lesson Log - ${selectedClass} ${selectedSubject} - SyllaTrack`}</title>
        <meta name="description" content="Track lesson coverage and log teaching activities" />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
              <div>
                <h1 className="text-3xl font-bold text-foreground mb-2">Lesson Log</h1>
                <p className="text-muted-foreground">{selectedTerm} - Week {selectedWeek}</p>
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
                        {(currentUser?.class ? [currentUser.class] : classes).map(c => (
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
                        {(currentUser?.role === 'hod' && currentUser?.subject ? [currentUser.subject] : subjects).map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle>Overall Progress</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium text-foreground">Actual Coverage</span>
                      <span className="text-sm font-bold text-foreground">{overallCoverage}%</span>
                    </div>
                    <Progress value={overallCoverage} className="h-3" />
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium text-muted-foreground">Expected Coverage</span>
                      <span className="text-sm font-medium text-muted-foreground">{expectedCoverage}%</span>
                    </div>
                    <Progress value={expectedCoverage} className="h-2 opacity-50" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {coveredSubtopics} of {totalSubtopics} subtopics covered
                  </p>
                </CardContent>
              </Card>

              <div className="space-y-4">
                {topics.map(topic => {
                  const coverage = calculateCoverage(topic);
                  const topicLessons = getTopicLessons(topic.id);
                  const coveredSubtopicsSet = new Set(topicLessons.map(l => l.subtopic));
                  const isExpanded = expandedTopic === topic.id;

                  return (
                    <Card key={topic.id} className="bg-card border-border">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="text-2xl font-bold text-primary">{coverage}%</span>
                              <div>
                                <CardTitle className="text-lg">{topic.name}</CardTitle>
                                <p className="text-sm text-muted-foreground">{topic.theme} • {topic.periods} periods</p>
                              </div>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {coveredSubtopicsSet.size} of {topic.subtopics.length} subtopics covered • {topicLessons.length} lessons logged
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setExpandedTopic(isExpanded ? null : topic.id)}
                          >
                            {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                          </Button>
                        </div>
                      </CardHeader>

                      {isExpanded && (
                        <CardContent className="space-y-6">
                          <div>
                            <h4 className="font-medium text-foreground mb-3">Subtopics</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {topic.subtopics.map((subtopic, idx) => {
                                const isCovered = coveredSubtopicsSet.has(subtopic);
                                return (
                                  <div key={idx} className="flex items-center gap-2 p-2 rounded-lg bg-muted">
                                    {isCovered ? (
                                      <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                                    ) : (
                                      <Circle className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                                    )}
                                    <span className={`text-sm ${isCovered ? 'text-foreground' : 'text-muted-foreground'}`}>
                                      {subtopic}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {topicLessons.length > 0 && (
                            <div>
                              <h4 className="font-medium text-foreground mb-3">Lesson History</h4>
                              <div className="space-y-2">
                                {topicLessons.map(lesson => (
                                  <div key={lesson.id} className="p-3 bg-muted rounded-lg">
                                    <div className="flex justify-between items-start mb-1">
                                      <p className="font-medium text-foreground">{lesson.subtopic}</p>
                                      <span className="text-sm text-muted-foreground">{lesson.duration_mins} mins</span>
                                    </div>
                                    <p className="text-sm text-muted-foreground mb-1">
                                      {new Date(lesson.date).toLocaleDateString()}
                                    </p>
                                    {lesson.notes && (
                                      <p className="text-sm text-muted-foreground">{lesson.notes}</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {canLogLesson && (
                            <div>
                              {showLogForm === topic.id ? (
                                <form onSubmit={(e) => handleLogLesson(e, topic.id)} className="space-y-4 p-4 bg-muted rounded-lg">
                                  <h4 className="font-medium text-foreground">Log a Lesson</h4>
                                  
                                  <div className="space-y-2">
                                    <Label htmlFor="subtopic">Subtopic</Label>
                                    <Select
                                      value={formData.subtopic}
                                      onValueChange={(val) => setFormData({ ...formData, subtopic: val })}
                                    >
                                      <SelectTrigger>
                                        <SelectValue placeholder="Select subtopic" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {topic.subtopics.map((st, idx) => (
                                          <SelectItem key={idx} value={st}>{st}</SelectItem>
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
                                      <Label htmlFor="duration">Duration (minutes)</Label>
                                      <Input
                                        id="duration"
                                        type="number"
                                        min="1"
                                        value={formData.duration_mins}
                                        onChange={(e) => setFormData({ ...formData, duration_mins: e.target.value })}
                                        className="bg-background text-foreground"
                                        required
                                      />
                                    </div>
                                  </div>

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
                                      {submitting ? 'Logging...' : 'Log Lesson'}
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      onClick={() => setShowLogForm(null)}
                                    >
                                      Cancel
                                    </Button>
                                  </div>
                                </form>
                              ) : (
                                <Button
                                  onClick={() => setShowLogForm(topic.id)}
                                  className="w-full"
                                >
                                  <Plus className="w-4 h-4 mr-2" />
                                  Log a Lesson
                                </Button>
                              )}
                            </div>
                          )}
                        </CardContent>
                      )}
                    </Card>
                  );
                })}
              </div>
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
};

export default LessonLogPage;