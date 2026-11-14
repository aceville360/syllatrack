import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  Users,
  UserPlus,
  Upload,
  Search,
  Pencil,
  Archive,
  RotateCcw,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { useAcademic } from '@/contexts/AcademicContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StudentFormModal from '@/components/StudentFormModal';
import StudentImportModal from '@/components/StudentImportModal';
import pb from '@/lib/pocketbaseClient';
import { CLASS_LEVELS } from '@/lib/curriculum';
import {
  archiveStudent,
  loadSchoolResults,
  loadSchoolSubmissions,
  loadStudents,
  promoteStudents,
} from '@/lib/students';
import { summarizeClass, summarizeStudent } from '@/lib/studentStats';
import { toast } from 'sonner';

const StudentsPage = () => {
  const { currentUser, schoolId } = useAuth();
  const { academicYear } = useAcademic();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [classes, setClasses] = useState(CLASS_LEVELS);
  const [selectedClass, setSelectedClass] = useState(
    searchParams.get('class') || currentUser?.class || CLASS_LEVELS[0]
  );
  const [students, setStudents] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [homework, setHomework] = useState([]);
  const [results, setResults] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [enrollmentFilter, setEnrollmentFilter] = useState('active');
  const [promoteOpen, setPromoteOpen] = useState(false);
  const [promoteForm, setPromoteForm] = useState({ toClass: '', academicYear: String(new Date().getFullYear()) });
  const [promoting, setPromoting] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    setSearchParams({ class: selectedClass });
  }, [selectedClass, setSearchParams]);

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

  const load = useCallback(async () => {
    if (!schoolId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const classFilter = pb.filter('school_id = {:schoolId} && class = {:classLevel}', {
        schoolId,
        classLevel: selectedClass,
      });

      const [studentRows, assessmentRows, homeworkRows, allResults, allSubmissions] =
        await Promise.all([
          loadStudents({
            schoolId,
            classLevel: selectedClass,
            includeArchived,
            enrollmentStatus: enrollmentFilter === 'all' ? undefined : enrollmentFilter,
          }),
          pb.collection('st_assessments').getFullList({
            filter: classFilter,
            sort: '-date',
            $autoCancel: false,
          }),
          pb.collection('st_homework').getFullList({
            filter: classFilter,
            sort: '-given_date',
            $autoCancel: false,
          }),
          loadSchoolResults(schoolId),
          loadSchoolSubmissions(schoolId),
        ]);

      const studentIds = new Set(studentRows.map((student) => student.id));
      const homeworkIds = new Set(homeworkRows.map((entry) => entry.id));

      setStudents(studentRows);
      setAssessments(assessmentRows);
      setHomework(homeworkRows);
      setResults(allResults.filter((result) => studentIds.has(result.student_id)));
      setSubmissions(allSubmissions.filter((entry) => homeworkIds.has(entry.homework_id)));
    } catch (error) {
      console.error('Failed to load roster:', error);
      toast.error('Failed to load the student roster');
    } finally {
      setLoading(false);
    }
  }, [schoolId, selectedClass, includeArchived, enrollmentFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const assessmentsById = useMemo(
    () => new Map(assessments.map((assessment) => [assessment.id, assessment])),
    [assessments]
  );
  const homeworkById = useMemo(
    () => new Map(homework.map((entry) => [entry.id, entry])),
    [homework]
  );

  const resultsByStudent = useMemo(() => {
    const map = new Map();
    results.forEach((result) => {
      const bucket = map.get(result.student_id) || [];
      bucket.push(result);
      map.set(result.student_id, bucket);
    });
    return map;
  }, [results]);

  const submissionsByStudent = useMemo(() => {
    const map = new Map();
    submissions.forEach((submission) => {
      const bucket = map.get(submission.student_id) || [];
      bucket.push(submission);
      map.set(submission.student_id, bucket);
    });
    return map;
  }, [submissions]);

  const summaries = useMemo(() => {
    const map = new Map();
    students.forEach((student) => {
      map.set(
        student.id,
        summarizeStudent({
          results: resultsByStudent.get(student.id) || [],
          assessmentsById,
          submissions: submissionsByStudent.get(student.id) || [],
          homeworkById,
        })
      );
    });
    return map;
  }, [students, resultsByStudent, submissionsByStudent, assessmentsById, homeworkById]);

  const classSummary = useMemo(() => summarizeClass(students, summaries), [students, summaries]);

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return students;
    return students.filter(
      (student) =>
        student.name.toLowerCase().includes(query) ||
        (student.admission_no || '').toLowerCase().includes(query) ||
        (student.guardian_name || '').toLowerCase().includes(query)
    );
  }, [students, search]);

  const handleArchive = async (student) => {
    const archiving = student.status !== 'archived';
    if (!window.confirm(`${archiving ? 'Archive' : 'Restore'} ${student.name}?`)) return;
    try {
      await archiveStudent(student.id, archiving);
      toast.success(`${student.name} ${archiving ? 'archived' : 'restored'}`);
      await load();
    } catch (error) {
      console.error('Failed to update student status:', error);
      toast.error('Failed to update the student');
    }
  };

  const classOptions =
    currentUser?.role === 'teacher' && currentUser?.class ? [currentUser.class] : classes;

  const openPromote = () => {
    const next = CLASS_LEVELS.find((entry) => entry !== selectedClass) || '';
    setPromoteForm({
      toClass: next,
      academicYear: academicYear?.name || String(new Date().getFullYear()),
    });
    setPromoteOpen(true);
  };

  const runPromotion = async () => {
    const graduate = promoteForm.toClass === 'graduate';
    if (!graduate && !promoteForm.toClass) {
      toast.error('Choose the class to promote into.');
      return;
    }
    if (
      !window.confirm(
        graduate
          ? `Mark all active learners in ${selectedClass} as graduated?`
          : `Promote all active learners from ${selectedClass} to ${promoteForm.toClass}?`
      )
    ) {
      return;
    }

    setPromoting(true);
    try {
      const result = await promoteStudents({
        schoolId,
        fromClass: selectedClass,
        toClass: graduate ? '' : promoteForm.toClass,
        academicYear: promoteForm.academicYear,
        academicYearId: academicYear?.id,
        promotedBy: currentUser?.id,
        graduate,
      });
      const message = graduate
        ? `${result.graduated} learner(s) graduated`
        : `${result.promoted} learner(s) promoted to ${promoteForm.toClass}`;
      if (result.failed > 0) {
        toast.warning(`${message} (${result.failed} failed)`);
      } else {
        toast.success(message);
      }
      setPromoteOpen(false);
      await load();
    } catch (error) {
      console.error('Promotion failed:', error);
      toast.error(error.message || 'Could not promote the learners.');
    } finally {
      setPromoting(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>{`Students - ${selectedClass} - SyllaTrack`}</title>
        <meta name="description" content="Student roster with assessment averages and homework completion." />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Students</h1>
                  <p className="text-muted-foreground mt-1">
                    Roster, learner averages and homework completion for {selectedClass}.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Label>Class:</Label>
                    <Select
                      value={selectedClass}
                      onValueChange={setSelectedClass}
                      disabled={classOptions.length === 1}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {classOptions.map((entry) => (
                          <SelectItem key={entry} value={entry}>{entry}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button variant="outline" onClick={() => setImportOpen(true)}>
                    <Upload className="w-4 h-4 mr-2" /> Import CSV
                  </Button>
                  {currentUser?.role === 'director' && (
                    <Button variant="outline" onClick={openPromote}>
                      <GraduationCap className="w-4 h-4 mr-2" /> Promote class
                    </Button>
                  )}
                  <Button
                    onClick={() => {
                      setEditingStudent(null);
                      setFormOpen(true);
                    }}
                  >
                    <UserPlus className="w-4 h-4 mr-2" /> Add student
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="pt-5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">
                      {enrollmentFilter === 'all' ? 'Learners' : 'Active students'}
                    </p>
                    <p className="text-3xl font-bold text-foreground tabular-nums mt-1">
                      {classSummary.students}
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="pt-5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Class average</p>
                    <p className="text-3xl font-bold text-foreground tabular-nums mt-1">
                      {classSummary.averagePercent !== null ? `${classSummary.averagePercent}%` : '—'}
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="pt-5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">Homework completion</p>
                    <p className="text-3xl font-bold text-foreground tabular-nums mt-1">
                      {classSummary.completionPercent !== null ? `${classSummary.completionPercent}%` : '—'}
                    </p>
                  </CardContent>
                </Card>
                <Card className="bg-card border-border shadow-sm">
                  <CardContent className="pt-5">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">At risk</p>
                    <p className="text-3xl font-bold text-warning tabular-nums mt-1">
                      {classSummary.atRisk}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name, admission or guardian"
                    className="pl-9 bg-background"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Label className="text-muted-foreground">Enrollment:</Label>
                    <Select value={enrollmentFilter} onValueChange={setEnrollmentFilter}>
                      <SelectTrigger className="w-36 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="transferred">Transferred</SelectItem>
                        <SelectItem value="graduated">Graduated</SelectItem>
                        <SelectItem value="dropped">Dropped out</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={includeArchived}
                      onChange={(event) => setIncludeArchived(event.target.checked)}
                      className="accent-primary"
                    />
                    Show archived
                  </label>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : visibleStudents.length === 0 ? (
                <Card className="bg-card border-border shadow-sm border-dashed">
                  <CardContent className="py-16 text-center space-y-3">
                    <Users className="w-12 h-12 text-muted-foreground mx-auto" />
                    <p className="text-lg text-foreground">
                      {students.length === 0 ? `No students in ${selectedClass} yet.` : 'No students match your search.'}
                    </p>
                    {students.length === 0 && (
                      <div className="flex flex-wrap justify-center gap-2 pt-2">
                        <Button onClick={() => setFormOpen(true)}>
                          <UserPlus className="w-4 h-4 mr-2" /> Add student
                        </Button>
                        <Button variant="outline" onClick={() => setImportOpen(true)}>
                          <Upload className="w-4 h-4 mr-2" /> Import CSV
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-card border-border shadow-sm overflow-hidden">
                  <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full min-w-[1180px] border-collapse">
                      <thead>
                        <tr className="bg-muted/30 text-left">
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Student</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Admission</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Sex</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Guardian</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Assessments</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Average</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Homework</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Enrollment</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Risk</th>
                          <th className="px-4 py-3" />
                        </tr>
                      </thead>
                      <tbody>
                        {visibleStudents.map((student) => {
                          const summary = summaries.get(student.id) || {};
                          const archived = student.status === 'archived';

                          return (
                            <tr key={student.id} className="border-t border-border hover:bg-muted/20">
                              <td className="px-4 py-3">
                                <Link
                                  to={`/students/${student.id}`}
                                  className="font-medium text-foreground hover:text-primary inline-flex items-center gap-1 whitespace-nowrap"
                                >
                                  {student.name}
                                  <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                                </Link>
                              </td>
                              <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                                {student.admission_no || '—'}
                              </td>
                              <td className="px-4 py-3 text-sm text-muted-foreground capitalize">
                                {student.sex || '—'}
                              </td>
                              <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                                {student.guardian_name || '—'}
                                {student.guardian_phone && (
                                  <span className="block text-xs">{student.guardian_phone}</span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-sm tabular-nums text-muted-foreground">
                                {summary.assessmentsCount || 0}
                              </td>
                              <td className="px-4 py-3">
                                {summary.averagePercent !== null && summary.averagePercent !== undefined ? (
                                  <span
                                    className={`text-sm font-semibold tabular-nums ${
                                      summary.averagePercent < 50 ? 'text-critical' : 'text-success'
                                    }`}
                                  >
                                    {summary.averagePercent}%
                                  </span>
                                ) : (
                                  <span className="text-sm text-muted-foreground">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {summary.completionPercent !== null && summary.completionPercent !== undefined ? (
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm tabular-nums text-foreground">
                                      {summary.completionPercent}%
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                      {summary.submittedCount}/{summary.homeworkCount}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-sm text-muted-foreground">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex flex-col gap-1 items-start">
                                  <Badge
                                    variant="outline"
                                    className={
                                      student.enrollment_status === 'active' || !student.enrollment_status
                                        ? 'text-success border-success/30'
                                        : 'text-muted-foreground'
                                    }
                                  >
                                    {student.enrollment_status === 'dropped'
                                      ? 'Dropped out'
                                      : (student.enrollment_status || 'active').replace(/^./, (c) => c.toUpperCase())}
                                  </Badge>
                                  {archived && <Badge variant="outline">Archived</Badge>}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                {summary.atRisk ? (
                                  <Badge className="bg-warning/20 text-warning border-warning/30 whitespace-nowrap min-w-[82px] justify-center">
                                    <AlertTriangle className="w-3 h-3 mr-1" /> At risk
                                  </Badge>
                                ) : summary.assessmentsCount > 0 || summary.homeworkCount > 0 ? (
                                  <Badge className="bg-success/15 text-success border-success/25 whitespace-nowrap min-w-[82px] justify-center">
                                    <CheckCircle2 className="w-3 h-3 mr-1" /> On track
                                  </Badge>
                                ) : (
                                  <span className="text-xs text-muted-foreground">No data</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Edit student"
                                    onClick={() => {
                                      setEditingStudent(student);
                                      setFormOpen(true);
                                    }}
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title={archived ? 'Restore student' : 'Archive student'}
                                    className={archived ? 'text-muted-foreground' : 'text-muted-foreground hover:text-destructive'}
                                    onClick={() => handleArchive(student)}
                                  >
                                    {archived ? <RotateCcw className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              )}

              <p className="text-xs text-muted-foreground">
                Averages come from learner-level assessment scores. Homework completion appears once
                a teacher marks an assignment per learner.
              </p>
            </div>
          </main>
          <Footer />
        </div>
      </div>

      <Dialog open={promoteOpen} onOpenChange={setPromoteOpen}>
        <DialogContent className="bg-card border-border sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Promote {selectedClass}</DialogTitle>
            <DialogDescription>
              Moves every active learner in {selectedClass} to the next class and records the
              promotion. Learners already transferred, graduated or dropped are skipped.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Promote into</Label>
              <Select
                value={promoteForm.toClass}
                onValueChange={(value) => setPromoteForm({ ...promoteForm, toClass: value })}
              >
                <SelectTrigger className="bg-background">
                  <SelectValue placeholder="Choose class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="graduate">Graduate (end of P7)</SelectItem>
                  {CLASS_LEVELS.filter((entry) => entry !== selectedClass).map((entry) => (
                    <SelectItem key={entry} value={entry}>{entry}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="promotion-year">Academic year</Label>
              <Input
                id="promotion-year"
                value={promoteForm.academicYear}
                onChange={(event) =>
                  setPromoteForm({ ...promoteForm, academicYear: event.target.value })
                }
                className="bg-background"
              />
            </div>

            <p className="text-xs text-muted-foreground">
              This updates the roster immediately. Lesson logs and assessment history stay attached
              to the learners and their previous class.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPromoteOpen(false)} disabled={promoting}>
              Cancel
            </Button>
            <Button onClick={runPromotion} disabled={promoting}>
              {promoting ? 'Promoting...' : 'Promote learners'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <StudentFormModal
        open={formOpen}
        student={editingStudent}
        classLevel={selectedClass}
        onClose={() => {
          setFormOpen(false);
          setEditingStudent(null);
        }}
        onSaved={load}
      />
      <StudentImportModal
        open={importOpen}
        classLevel={selectedClass}
        onClose={() => setImportOpen(false)}
        onImported={load}
      />
    </>
  );
};

export default StudentsPage;
