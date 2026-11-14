import React, { useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { BarChart2, BookOpen, ChevronRight, Calculator, SlidersHorizontal, Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import Sidebar from '@/components/Sidebar';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';
import { useAuth } from '@/contexts/AuthContext';
import CoverageRecalibrationModal from '@/components/CoverageRecalibrationModal';
import { useAcademic } from '@/contexts/AcademicContext';
import {
  CLASS_LEVELS,
  SUBJECTS,
  importBundledCurriculum,
  loadTopics,
  recordBelongsToTopic,
} from '@/lib/curriculum';
import { toast } from 'sonner';
import AIHomeworkGeneratorSection from '@/components/AIHomeworkGeneratorSection';

const CurriculumOverviewPage = () => {
  const { currentUser, schoolId } = useAuth();
  const { term: selectedTerm, week: selectedWeek, expectedCoverage, terms, setTerm } = useAcademic();
  const [loading, setLoading] = useState(true);

  const [classes, setClasses] = useState(CLASS_LEVELS);
  const [topicsSource, setTopicsSource] = useState('bundled');
  const [importing, setImporting] = useState(false);

  const [selectedClass, setSelectedClass] = useState(currentUser?.class || CLASS_LEVELS[0]);
  const [selectedSubject, setSelectedSubject] = useState(currentUser?.subject || SUBJECTS[0]);

  const [topics, setTopics] = useState([]);
  const [lessonLogs, setLessonLogs] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [adjustments, setAdjustments] = useState([]);

  const [recalibrateModalOpen, setRecalibrateModalOpen] = useState(false);
  const [recalibrateTopic, setRecalibrateTopic] = useState(null);

  const isTeacher = currentUser?.role === 'teacher';
  const canImport = currentUser?.role === 'director';

  const availableClasses = isTeacher && currentUser?.class ? [currentUser.class] : classes;
  const availableSubjects = isTeacher || currentUser?.role === 'hod' 
    ? (currentUser?.subject ? [currentUser.subject] : SUBJECTS) 
    : SUBJECTS;

  useEffect(() => {
    if (!schoolId) return;

    pb.collection('st_classes')
      .getFullList({
        filter: pb.filter('school_id = {:schoolId}', { schoolId }),
        sort: 'name',
        $autoCancel: false,
      })
      .then((rows) => {
        const names = rows.map((row) => row.name).filter(Boolean);
        if (names.length > 0) setClasses(names);
      })
      .catch((error) => console.error('Failed to load classes:', error));
  }, [schoolId]);

  const fetchCurriculumData = useCallback(async () => {
    if (!schoolId) return;

    setLoading(true);
    try {
      const scopedFilter = currentUser?.role === 'teacher'
        ? pb.filter(
            'school_id = {:schoolId} && class = {:classLevel} && subject = {:subject} && term = {:term} && teacher_id = {:teacherId}',
            { schoolId, classLevel: selectedClass, subject: selectedSubject, term: selectedTerm, teacherId: currentUser.id }
          )
        : pb.filter(
            'school_id = {:schoolId} && class = {:classLevel} && subject = {:subject} && term = {:term}',
            { schoolId, classLevel: selectedClass, subject: selectedSubject, term: selectedTerm }
          );

      const [topicResult, logsData, assData, adjData] = await Promise.all([
        loadTopics({ schoolId, classLevel: selectedClass, subject: selectedSubject, term: selectedTerm }),
        pb.collection('st_lesson_logs').getFullList({ filter: scopedFilter, sort: 'date', $autoCancel: false }),
        pb.collection('st_assessments').getFullList({ filter: scopedFilter, sort: '-date', $autoCancel: false }),
        pb.collection('st_coverage_adjustments').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId }),
          sort: '-created',
          $autoCancel: false,
        }),
      ]);

      setTopics(topicResult.topics);
      setTopicsSource(topicResult.source);
      setLessonLogs(logsData);
      setAssessments(assData);
      setAdjustments(adjData);
    } catch (error) {
      console.error('Error fetching curriculum data:', error);
      toast.error('Failed to load curriculum data');
    } finally {
      setLoading(false);
    }
  }, [schoolId, selectedClass, selectedSubject, selectedTerm, currentUser]);

  useEffect(() => {
    fetchCurriculumData();
  }, [fetchCurriculumData]);

  // Process data for hierarchy and charts
  const processedTopics = topics.map(topic => {
    const subtopicsList = topic.subtopics || [];
    const topicLogs = lessonLogs.filter(l => recordBelongsToTopic(l, topic));
    const coveredSubtopics = new Set(topicLogs.map(l => l.subtopic).filter(Boolean));

    const topicAdjustments = adjustments.filter(
      (a) => recordBelongsToTopic(a, topic) && (!isTeacher || a.teacher_id === currentUser.id)
    );
    const manualAdjustment = topicAdjustments.length > 0 ? topicAdjustments[0].new_coverage : null;

    const calculatedCoverage = subtopicsList.length > 0
      ? Math.round((coveredSubtopics.size / subtopicsList.length) * 100)
      : 0;

    const actualCoverage = manualAdjustment !== null ? manualAdjustment : calculatedCoverage;

    const gap = expectedCoverage - actualCoverage;
    let status = 'On Track';
    let statusClass = 'status-badge-on-track';

    if (gap > 30) {
      status = 'Critical';
      statusClass = 'status-badge-critical';
    } else if (gap > 10) {
      status = 'Behind';
      statusClass = 'status-badge-behind';
    }

    const topicAssessments = assessments.filter(a => recordBelongsToTopic(a, topic));
    const latestAssessment = topicAssessments.length > 0 ? topicAssessments[0] : null;

    return {
      ...topic,
      subtopicsList,
      coveredSubtopics,
      actualCoverage,
      manualAdjustment: manualAdjustment !== null,
      status,
      statusClass,
      lessonsLogged: topicLogs.length,
      latestAssessment,
      logs: topicLogs,
      assessments: topicAssessments
    };
  });

  const totalCalculatedCoverage = processedTopics.length > 0
    ? Math.round(processedTopics.reduce((sum, t) => sum + t.actualCoverage, 0) / processedTopics.length)
    : 0;

  const chartData = processedTopics.map((topic) => ({
    name: topic.name,
    actual: topic.actualCoverage,
    target: expectedCoverage,
  }));

  const openRecalibrate = (topic) => {
    setRecalibrateTopic({ ...topic, currentCoverage: topic.actualCoverage });
    setRecalibrateModalOpen(true);
  };

  const handleRecalibrated = () => {
    fetchCurriculumData();
  };

  const handleImportCurriculum = async () => {
    if (!schoolId) return;
    setImporting(true);
    try {
      const result = await importBundledCurriculum({ schoolId });
      if (result.created > 0) {
        toast.success(`Imported ${result.created} topics into this school's curriculum.`);
      }
      if (result.failed > 0) {
        toast.error(`${result.failed} topics could not be imported.`);
      }
      await fetchCurriculumData();
    } catch (error) {
      console.error('Curriculum import failed:', error);
      toast.error('Failed to import the curriculum.');
    } finally {
      setImporting(false);
    }
  };

  const canRecalibrate = currentUser?.role === 'teacher' || currentUser?.role === 'hod' || currentUser?.role === 'director';

  return (
    <>
      <Helmet>
        <title>Curriculum Overview - SyllaTrack</title>
        <meta name="description" content="Comprehensive curriculum tracking and alignment overview." />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
              
              {/* Header */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-extrabold text-foreground tracking-tight mb-2">Curriculum Hub</h1>
                  <p className="text-muted-foreground text-balance">
                    Deep dive into syllabus progression, assessment metrics, and AI-assisted planning.
                  </p>
                </div>
                
                <div className="flex flex-wrap items-center gap-3 p-2 bg-card border border-border rounded-xl shadow-sm">
                  <Select value={selectedClass} onValueChange={setSelectedClass}>
                    <SelectTrigger className="w-[120px] bg-background border-none shadow-none focus:ring-0">
                      <SelectValue placeholder="Class" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableClasses.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <div className="w-px h-6 bg-border mx-1"></div>
                  <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                    <SelectTrigger className="w-[150px] bg-background border-none shadow-none focus:ring-0">
                      <SelectValue placeholder="Subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSubjects.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <div className="w-px h-6 bg-border mx-1"></div>
                  <Select value={selectedTerm} onValueChange={setTerm}>
                    <SelectTrigger className="w-[120px] bg-background border-none shadow-none focus:ring-0">
                      <SelectValue placeholder="Term" />
                    </SelectTrigger>
                    <SelectContent>
                      {terms.map(t => <SelectItem key={t.name} value={t.name}>{t.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {!loading && topicsSource === 'bundled' && (
                <Card className="bg-primary/5 border-primary/20 shadow-none">
                  <CardContent className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <BookOpen className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground text-sm">Using the built-in Uganda NCDC syllabus</p>
                        <p className="text-sm text-muted-foreground">
                          This school has not imported the P4-P7 curriculum yet. Explore it now, or copy it into the school so it can be customised.
                        </p>
                      </div>
                    </div>
                    {canImport && (
                      <Button onClick={handleImportCurriculum} disabled={importing} className="shrink-0">
                        <Download className="w-4 h-4 mr-2" />
                        {importing ? 'Importing...' : 'Import curriculum'}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <div className="space-y-8">
                  
                  {/* Summary & Chart Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="lg:col-span-1 bg-card border-border shadow-lg flex flex-col justify-center text-center p-8">
                      <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
                        <BarChart2 className="w-8 h-8 text-primary" />
                      </div>
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-2">Overall Progress</h3>
                      <div className="text-6xl font-extrabold text-foreground tracking-tighter tabular-nums mb-4">
                        {totalCalculatedCoverage}%
                      </div>
                      <Progress value={totalCalculatedCoverage} className="h-3 w-full mb-3" />
                      <p className="text-sm text-muted-foreground">
                        Expected: {expectedCoverage}% by Week {selectedWeek}
                      </p>
                    </Card>

                    <Card className="lg:col-span-2 bg-card border-border shadow-lg">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <SlidersHorizontal className="w-5 h-5 text-primary" />
                          Coverage vs expected pace
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {chartData.length === 0 ? (
                          <div className="h-[250px] flex items-center justify-center text-sm text-muted-foreground">
                            No topics to chart for this selection.
                          </div>
                        ) : (
                          <div className="h-[250px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }} barGap={2}>
                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                                <XAxis type="number" domain={[0, 100]} hide />
                                <YAxis
                                  type="category"
                                  dataKey="name"
                                  width={150}
                                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                                  axisLine={false}
                                  tickLine={false}
                                />
                                <Tooltip
                                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                                  itemStyle={{ color: 'hsl(var(--foreground))' }}
                                  formatter={(value) => `${value}%`}
                                />
                                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                                <Bar dataKey="target" name={`Expected (week ${selectedWeek})`} fill="hsl(var(--muted-foreground))" opacity={0.3} radius={[0, 4, 4, 0]} barSize={10} />
                                <Bar dataKey="actual" name="Actual coverage" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={10} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* AI Generator Section */}
                  <AIHomeworkGeneratorSection 
                    currentTopic={processedTopics.length > 0 ? processedTopics[0] : null}
                    currentSubject={selectedSubject}
                  />

                  {/* Hierarchical Topics List */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-primary" />
                        Topic Breakdown
                      </h2>
                      <span className="text-sm font-medium text-muted-foreground bg-muted px-3 py-1 rounded-full">
                        {processedTopics.length} Topics
                      </span>
                    </div>

                    {processedTopics.length === 0 ? (
                      <Card className="bg-card border-border shadow-sm border-dashed">
                        <CardContent className="py-12 text-center space-y-3">
                          <p className="text-muted-foreground">No curriculum topics found for this class, subject and term.</p>
                          {canImport && (
                            <Button onClick={handleImportCurriculum} disabled={importing} variant="outline">
                              <Download className="w-4 h-4 mr-2" />
                              {importing ? 'Importing...' : 'Import the Uganda NCDC syllabus'}
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    ) : (
                      <Accordion type="single" collapsible className="w-full space-y-4">
                        {processedTopics.map((topic, index) => (
                          <AccordionItem key={topic.id} value={`item-${topic.id}`} className="bg-card border border-border rounded-xl shadow-sm overflow-hidden data-[state=open]:ring-2 ring-primary/20 transition-all">
                            <AccordionTrigger className="hover:no-underline px-6 py-5 data-[state=open]:bg-muted/30">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-4 pr-4">
                                <div className="flex flex-col items-start text-left">
                                  <div className="flex items-center gap-3 mb-1">
                                    <span className="text-sm font-bold text-muted-foreground w-6 h-6 rounded bg-muted flex items-center justify-center">{index + 1}</span>
                                    <h3 className="text-lg font-semibold text-foreground">{topic.topic_name}</h3>
                                    {topic.manualAdjustment && (
                                      <Badge variant="outline" className="text-[10px] uppercase bg-primary/5 text-primary border-primary/20">Recalibrated</Badge>
                                    )}
                                  </div>
                                  <span className="text-sm text-muted-foreground ml-9">{topic.subtopicsList.length} Subtopics • {topic.lessonsLogged} Lessons Logged</span>
                                </div>
                                <div className="flex items-center gap-6 ml-9 sm:ml-0">
                                  <div className="flex flex-col items-end gap-1.5 w-32 hidden sm:flex">
                                    <span className="text-sm font-bold tabular-nums">{topic.actualCoverage}%</span>
                                    <Progress value={topic.actualCoverage} className="h-2 w-full" />
                                  </div>
                                  <span className={topic.statusClass}>{topic.status}</span>
                                </div>
                              </div>
                            </AccordionTrigger>
                            <AccordionContent className="px-6 py-6 bg-muted/10 border-t border-border">
                              
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                {/* Left Column: Subtopics & Recalibration */}
                                <div className="space-y-6">
                                  <div>
                                    <div className="flex items-center justify-between mb-4">
                                      <h4 className="text-sm font-bold uppercase tracking-wider text-foreground">Subtopics Status</h4>
                                      {canRecalibrate && (
                                        <Button size="sm" variant="outline" onClick={() => openRecalibrate(topic)} className="h-8 text-xs bg-background">
                                          <Calculator className="w-3 h-3 mr-2 text-primary" />
                                          Recalibrate %
                                        </Button>
                                      )}
                                    </div>
                                    <div className="space-y-2">
                                      {topic.subtopicsList.map((sub, idx) => {
                                        const isCovered = topic.coveredSubtopics.has(sub);
                                        return (
                                          <div key={idx} className="flex items-center gap-3 p-2.5 rounded-lg border border-border bg-background">
                                            <div className={`w-4 h-4 rounded-full flex shrink-0 items-center justify-center border ${isCovered ? 'bg-success text-success-foreground border-success' : 'bg-transparent border-muted-foreground/30'}`}>
                                              {isCovered && <ChevronRight className="w-3 h-3" />}
                                            </div>
                                            <span className={`text-sm ${isCovered ? 'text-foreground' : 'text-muted-foreground'}`}>{sub}</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>

                                {/* Right Column: History & Assessments */}
                                <div className="space-y-6">
                                  <div>
                                    <h4 className="text-sm font-bold uppercase tracking-wider text-foreground mb-4">Latest Assessment</h4>
                                    {topic.latestAssessment ? (
                                      <Card className="bg-background border-border shadow-sm">
                                        <CardContent className="p-4">
                                          <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm font-medium text-foreground">{new Date(topic.latestAssessment.date).toLocaleDateString()}</span>
                                            <span className="text-sm font-bold tabular-nums">Avg: {Math.round((topic.latestAssessment.avg_score / topic.latestAssessment.max_score) * 100)}%</span>
                                          </div>
                                          <div className="flex gap-4 text-sm text-muted-foreground">
                                            <span>Passed: <strong className="text-success">{topic.latestAssessment.pass_count}</strong></span>
                                            <span>Failed: <strong className="text-critical">{topic.latestAssessment.fail_count}</strong></span>
                                          </div>
                                        </CardContent>
                                      </Card>
                                    ) : (
                                      <div className="p-4 rounded-lg border border-border border-dashed text-center text-sm text-muted-foreground bg-background">
                                        No assessments recorded for this topic yet.
                                      </div>
                                    )}
                                  </div>

                                  <div>
                                    <h4 className="text-sm font-bold uppercase tracking-wider text-foreground mb-4">Recent Lessons</h4>
                                    {topic.logs.length > 0 ? (
                                      <div className="space-y-3 max-h-48 overflow-y-auto pr-2">
                                        {topic.logs.slice(0, 5).map(log => (
                                          <div key={log.id} className="p-3 rounded-lg bg-background border border-border text-sm">
                                            <div className="flex justify-between items-center mb-1">
                                              <span className="font-medium text-foreground">{log.subtopic}</span>
                                              <span className="text-xs text-muted-foreground">{new Date(log.date).toLocaleDateString()}</span>
                                            </div>
                                            <p className="text-muted-foreground truncate">{log.notes || 'No notes provided'}</p>
                                          </div>
                                        ))}
                                        {topic.logs.length > 5 && (
                                          <div className="text-center pt-2">
                                            <span className="text-xs text-muted-foreground">+{topic.logs.length - 5} more logs</span>
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <div className="p-4 rounded-lg border border-border border-dashed text-center text-sm text-muted-foreground bg-background">
                                        No lessons logged for this topic yet.
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    )}
                  </div>
                </div>
              )}
            </div>
          </main>
          <Footer />
        </div>
      </div>

      <CoverageRecalibrationModal
        isOpen={recalibrateModalOpen}
        onClose={() => setRecalibrateModalOpen(false)}
        topic={recalibrateTopic}
        onRecalibrated={handleRecalibrated}
      />
    </>
  );
};

export default CurriculumOverviewPage;