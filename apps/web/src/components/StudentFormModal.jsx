import React, { useEffect, useState } from 'react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { createStudent, updateStudent } from '@/lib/students';
import { toast } from 'sonner';

const emptyForm = {
  name: '',
  admission_no: '',
  lin: '',
  sex: '',
  date_of_birth: '',
  admission_date: '',
  enrollment_status: 'active',
  exit_date: '',
  exit_reason: '',
  guardian_name: '',
  guardian_phone: '',
  guardian_email: '',
  notes: '',
};

const toDateInput = (value) => (value ? String(value).slice(0, 10) : '');
const toPbDate = (value) =>
  value ? (/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value} 00:00:00.000Z` : value) : '';

const StudentFormModal = ({ open, onClose, onSaved, student, classLevel }) => {
  const { schoolId } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const isEditing = Boolean(student?.id);

  useEffect(() => {
    if (!open) return;
    setForm(
      student
        ? {
            name: student.name || '',
            admission_no: student.admission_no || '',
            lin: student.lin || '',
            sex: student.sex || '',
            date_of_birth: toDateInput(student.date_of_birth),
            admission_date: toDateInput(student.admission_date),
            enrollment_status: student.enrollment_status || 'active',
            exit_date: toDateInput(student.exit_date),
            exit_reason: student.exit_reason || '',
            guardian_name: student.guardian_name || '',
            guardian_phone: student.guardian_phone || '',
            guardian_email: student.guardian_email || '',
            notes: student.notes || '',
          }
        : emptyForm
    );
  }, [open, student]);

  const update = (patch) => setForm((current) => ({ ...current, ...patch }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error('A student name is required');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        admission_no: form.admission_no.trim(),
        lin: form.lin.trim(),
        sex: form.sex,
        date_of_birth: toPbDate(form.date_of_birth),
        admission_date: toPbDate(form.admission_date),
        enrollment_status: form.enrollment_status,
        exit_date: form.enrollment_status === 'active' ? '' : toPbDate(form.exit_date),
        exit_reason: form.enrollment_status === 'active' ? '' : form.exit_reason,
        guardian_name: form.guardian_name.trim(),
        guardian_phone: form.guardian_phone.trim(),
        guardian_email: form.guardian_email.trim(),
        notes: form.notes,
      };

      if (isEditing) {
        await updateStudent(student.id, payload);
        toast.success('Student updated');
      } else {
        await createStudent({
          schoolId,
          classLevel,
          name: payload.name,
          admissionNo: payload.admission_no,
          lin: payload.lin,
          sex: payload.sex,
          dateOfBirth: payload.date_of_birth,
          admissionDate: payload.admission_date,
          enrollmentStatus: payload.enrollment_status,
          exitDate: payload.exit_date,
          exitReason: payload.exit_reason,
          guardianName: payload.guardian_name,
          guardianPhone: payload.guardian_phone,
          guardianEmail: payload.guardian_email,
          notes: payload.notes,
        });
        toast.success(`${payload.name} added to ${classLevel}`);
      }
      onSaved?.();
      onClose();
    } catch (error) {
      console.error('Failed to save student:', error);
      toast.error(
        error?.response?.data?.admission_no?.code
          ? 'That admission number is already used in this school'
          : 'Failed to save the student'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="bg-card border-border sm:max-w-[620px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit student' : `Add student to ${classLevel}`}</DialogTitle>
            <DialogDescription>
              The roster powers per-learner marks, attendance and enrollment reports.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="student-name">Full name</Label>
                <Input
                  id="student-name"
                  value={form.name}
                  onChange={(event) => update({ name: event.target.value })}
                  className="bg-background"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="student-admission">Admission no.</Label>
                <Input
                  id="student-admission"
                  value={form.admission_no}
                  onChange={(event) => update({ admission_no: event.target.value })}
                  className="bg-background"
                  placeholder="e.g. P4-021"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="student-lin">Learner ID (LIN)</Label>
                <Input
                  id="student-lin"
                  value={form.lin}
                  onChange={(event) => update({ lin: event.target.value })}
                  className="bg-background font-mono text-xs"
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-2">
                <Label>Sex</Label>
                <Select
                  value={form.sex || 'unset'}
                  onValueChange={(value) => update({ sex: value === 'unset' ? '' : value })}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unset">Not set</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="male">Male</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="student-dob">Date of birth</Label>
                <Input
                  id="student-dob"
                  type="date"
                  value={form.date_of_birth}
                  onChange={(event) => update({ date_of_birth: event.target.value })}
                  className="bg-background"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="student-admission-date">Admission date</Label>
                <Input
                  id="student-admission-date"
                  type="date"
                  value={form.admission_date}
                  onChange={(event) => update({ admission_date: event.target.value })}
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label>Enrollment status</Label>
                <Select
                  value={form.enrollment_status}
                  onValueChange={(value) => update({ enrollment_status: value })}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="transferred">Transferred</SelectItem>
                    <SelectItem value="graduated">Graduated</SelectItem>
                    <SelectItem value="dropped">Dropped out</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {form.enrollment_status !== 'active' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-border bg-muted/10 p-3">
                <div className="space-y-2">
                  <Label htmlFor="student-exit-date">Exit date</Label>
                  <Input
                    id="student-exit-date"
                    type="date"
                    value={form.exit_date}
                    onChange={(event) => update({ exit_date: event.target.value })}
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="student-exit-reason">Exit reason</Label>
                  <Input
                    id="student-exit-reason"
                    value={form.exit_reason}
                    onChange={(event) => update({ exit_reason: event.target.value })}
                    className="bg-background"
                    placeholder="e.g. Relocated to another district"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="student-guardian">Guardian name</Label>
                <Input
                  id="student-guardian"
                  value={form.guardian_name}
                  onChange={(event) => update({ guardian_name: event.target.value })}
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="student-guardian-phone">Guardian phone</Label>
                <Input
                  id="student-guardian-phone"
                  value={form.guardian_phone}
                  onChange={(event) => update({ guardian_phone: event.target.value })}
                  className="bg-background"
                  placeholder="e.g. 0700 000 000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="student-guardian-email">Guardian email</Label>
                <Input
                  id="student-guardian-email"
                  type="email"
                  value={form.guardian_email}
                  onChange={(event) => update({ guardian_email: event.target.value })}
                  className="bg-background"
                  placeholder="parent@example.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="student-notes">Notes (optional)</Label>
              <Textarea
                id="student-notes"
                value={form.notes}
                onChange={(event) => update({ notes: event.target.value })}
                className="bg-background"
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Add student'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default StudentFormModal;
