import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Layers, Plus, UserCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import { toast } from 'sonner';

const ClassTeacherPanel = () => {
  const { schoolId } = useAuth();
  const [classes, setClasses] = useState([]);
  const [staff, setStaff] = useState([]);
  const [counts, setCounts] = useState({});
  const [newClass, setNewClass] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const load = async () => {
    if (!schoolId) return;
    setLoading(true);
    try {
      const [classRows, staffRows, students] = await Promise.all([
        pb.collection('st_classes').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId }),
          sort: 'name',
          $autoCancel: false,
        }),
        pb.collection('st_users').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId }),
          sort: 'name',
          fields: 'id,name,role,class,subject',
          $autoCancel: false,
        }),
        pb.collection('st_students').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId }),
          fields: 'class,status',
          $autoCancel: false,
        }),
      ]);

      const nextCounts = {};
      students
        .filter((student) => student.status !== 'archived')
        .forEach((student) => {
          nextCounts[student.class] = (nextCounts[student.class] || 0) + 1;
        });

      setClasses(classRows);
      setStaff(staffRows);
      setCounts(nextCounts);
    } catch (error) {
      console.error('Failed to load classes:', error);
      toast.error('Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId]);

  const setFormTeacher = async (classRow, teacherId) => {
    setSavingId(classRow.id);
    try {
      await pb.collection('st_classes').update(
        classRow.id,
        { form_teacher_id: teacherId === 'none' ? '' : teacherId },
        { $autoCancel: false }
      );
      const teacher = staff.find((member) => member.id === teacherId);
      toast.success(
        teacher ? `${teacher.name} is now form teacher of ${classRow.name}` : `Cleared ${classRow.name} form teacher`
      );
      await load();
    } catch (error) {
      console.error('Failed to assign form teacher:', error);
      toast.error('Could not assign the form teacher');
    } finally {
      setSavingId(null);
    }
  };

  const addClass = async (event) => {
    event.preventDefault();
    const name = newClass.trim();
    if (!name) return;
    try {
      await pb.collection('st_classes').create(
        { school_id: schoolId, name },
        { $autoCancel: false }
      );
      setNewClass('');
      toast.success(`Class ${name} added`);
      await load();
    } catch (error) {
      console.error('Failed to add class:', error);
      toast.error('Could not add the class');
    }
  };

  return (
    <Card className="bg-card border-border shadow-sm">
      <CardHeader className="border-b border-border bg-muted/10 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-primary" />
          Classes and form teachers
        </CardTitle>
        <CardDescription>
          The form teacher owns a class register and sees it as "my class". Subject teachers are
          assigned separately in the timetable.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-5 space-y-5">
        <form onSubmit={addClass} className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="space-y-2 flex-1 max-w-xs">
            <Label htmlFor="new-class">Add a class</Label>
            <Input
              id="new-class"
              value={newClass}
              onChange={(event) => setNewClass(event.target.value)}
              placeholder="e.g. P3"
              className="bg-background"
            />
          </div>
          <Button type="submit" variant="outline">
            <Plus className="w-4 h-4 mr-2" /> Add class
          </Button>
        </form>

        {loading ? (
          <div className="py-10 flex justify-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : classes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No classes yet.</p>
        ) : (
          <div className="rounded-lg border border-border overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Class</th>
                  <th className="px-4 py-2.5 font-semibold">Learners</th>
                  <th className="px-4 py-2.5 font-semibold">Form teacher</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((classRow) => {
                  const teacher = staff.find((member) => member.id === classRow.form_teacher_id);
                  return (
                    <tr key={classRow.id} className="border-t border-border">
                      <td className="px-4 py-2.5 font-medium text-foreground">{classRow.name}</td>
                      <td className="px-4 py-2.5">
                        <Badge variant="outline">{counts[classRow.name] || 0}</Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <Select
                            value={classRow.form_teacher_id || 'none'}
                            onValueChange={(value) => setFormTeacher(classRow, value)}
                            disabled={savingId === classRow.id}
                          >
                            <SelectTrigger className="w-64 bg-background">
                              <SelectValue placeholder="Choose form teacher" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">Unassigned</SelectItem>
                              {staff
                                .filter((member) => ['teacher', 'hod', 'director'].includes(member.role))
                                .map((member) => (
                                  <SelectItem key={member.id} value={member.id}>
                                    {member.name} · {member.role === 'hod' ? 'HOD' : member.role}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                          {teacher && (
                            <span className="text-xs text-success inline-flex items-center gap-1">
                              <UserCheck className="w-3.5 h-3.5" /> {teacher.name}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ClassTeacherPanel;
