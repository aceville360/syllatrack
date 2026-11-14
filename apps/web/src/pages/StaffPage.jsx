import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  UsersRound,
  UserPlus,
  Pencil,
  KeyRound,
  UserX,
  UserCheck,
  Search,
  Mail,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { CLASS_LEVELS, SUBJECTS } from '@/lib/curriculum';
import {
  inviteStaff,
  listStaff,
  sendStaffPasswordReset,
  updateStaff,
} from '@/lib/staff';
import { toast } from 'sonner';

const emptyInvite = {
  name: '',
  email: '',
  role: 'teacher',
  subject: SUBJECTS[0],
  class: CLASS_LEVELS[0],
};

const StaffPage = () => {
  const { currentUser } = useAuth();

  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState(emptyInvite);
  const [inviting, setInviting] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      setStaff(await listStaff());
    } catch (err) {
      setError(err.message || 'Could not load staff.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openInvite = () => {
    setInviteForm(emptyInvite);
    setError('');
    setInviteOpen(true);
  };

  const submitInvite = async (event) => {
    event.preventDefault();
    setError('');
    setInviting(true);
    try {
      await inviteStaff({
        name: inviteForm.name,
        email: inviteForm.email,
        role: inviteForm.role,
        subject: inviteForm.subject,
        class: inviteForm.class,
      });
      toast.success('Invite sent. They will receive an email to set a password.');
      setInviteOpen(false);
      await load();
    } catch (err) {
      setError(err.message || 'Could not invite this staff member.');
    } finally {
      setInviting(false);
    }
  };

  const openEdit = (member) => {
    setEditing(member);
    setEditForm({
      name: member.name,
      role: member.role,
      subject: member.subject || SUBJECTS[0],
      class: member.class || CLASS_LEVELS[0],
      active: member.active,
    });
    setError('');
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    if (!editing) return;
    setError('');
    setSaving(true);
    try {
      await updateStaff(editing.id, {
        name: editForm.name,
        role: editForm.role,
        subject: editForm.subject,
        class: editForm.class,
        active: editForm.active,
      });
      toast.success(`${editForm.name} updated`);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message || 'Could not update this staff member.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (member) => {
    const nextActive = !member.active;
    if (
      !window.confirm(
        `${nextActive ? 'Reactivate' : 'Deactivate'} ${member.name}?` +
          (nextActive ? '' : ' They will not be able to sign in.')
      )
    ) {
      return;
    }
    try {
      await updateStaff(member.id, { active: nextActive });
      toast.success(`${member.name} ${nextActive ? 'reactivated' : 'deactivated'}`);
      await load();
    } catch (err) {
      toast.error(err.message || 'Could not update this staff member.');
    }
  };

  const resetPassword = async (member) => {
    if (!window.confirm(`Send a password reset email to ${member.email}?`)) return;
    try {
      await sendStaffPasswordReset(member.id);
      toast.success(`Password reset email sent to ${member.email}`);
    } catch (err) {
      toast.error(err.message || 'Could not send the reset email.');
    }
  };

  const visibleStaff = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return staff;
    return staff.filter(
      (member) =>
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        member.role.toLowerCase().includes(query) ||
        (member.subject || '').toLowerCase().includes(query)
    );
  }, [staff, search]);

  const activeCount = staff.filter((member) => member.active).length;
  const teacherCount = staff.filter((member) => member.role === 'teacher').length;
  const hodCount = staff.filter((member) => member.role === 'hod').length;

  return (
    <>
      <Helmet>
        <title>Staff - SyllaTrack</title>
        <meta name="description" content="Invite and manage teachers and heads of department." />
      </Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Staff</h1>
                  <p className="text-muted-foreground mt-1">
                    Invite teachers and HODs to {currentUser?.school_id ? 'your school' : 'the school'}.
                    They receive an email to set their password.
                  </p>
                </div>
                <Button onClick={openInvite}>
                  <UserPlus className="w-4 h-4 mr-2" /> Invite staff
                </Button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total staff', value: staff.length },
                  { label: 'Active', value: activeCount },
                  { label: 'Teachers', value: teacherCount },
                  { label: 'HODs', value: hodCount },
                ].map((card) => (
                  <Card key={card.label} className="bg-card border-border shadow-sm">
                    <CardContent className="pt-5">
                      <p className="text-xs uppercase tracking-wider text-muted-foreground">
                        {card.label}
                      </p>
                      <p className="text-3xl font-bold text-foreground tabular-nums mt-1">
                        {card.value}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, email or subject"
                  className="pl-9 bg-background"
                />
              </div>

              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : visibleStaff.length === 0 ? (
                <Card className="bg-card border-border shadow-sm border-dashed">
                  <CardContent className="py-16 text-center space-y-3">
                    <UsersRound className="w-12 h-12 text-muted-foreground mx-auto" />
                    <p className="text-lg text-foreground">No staff match your search.</p>
                  </CardContent>
                </Card>
              ) : (
                <Card className="bg-card border-border shadow-sm overflow-hidden">
                  <CardContent className="p-0 overflow-x-auto">
                    <table className="w-full min-w-[820px] border-collapse">
                      <thead>
                        <tr className="bg-muted/30 text-left">
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Staff</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Role</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Subject / class</th>
                          <th className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">Status</th>
                          <th className="px-4 py-3" />
                        </tr>
                      </thead>
                      <tbody>
                        {visibleStaff.map((member) => (
                          <tr key={member.id} className="border-t border-border">
                            <td className="px-4 py-3">
                              <p className="text-sm font-medium text-foreground">{member.name}</p>
                              <p className="text-xs text-muted-foreground inline-flex items-center gap-1">
                                <Mail className="w-3 h-3" /> {member.email}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant="outline">
                                {member.role === 'hod' ? 'HOD' : member.role}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">
                              {member.subject || '—'}
                              {member.class ? ` · ${member.class}` : ''}
                            </td>
                            <td className="px-4 py-3">
                              {member.active ? (
                                <Badge className="bg-success/15 text-success border-success/25">
                                  Active
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-muted-foreground">
                                  Deactivated
                                </Badge>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {member.role === 'director' ? (
                                <span className="text-xs text-muted-foreground">Director account</span>
                              ) : (
                                <div className="flex items-center justify-end gap-1">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Edit staff member"
                                    onClick={() => openEdit(member)}
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title="Send password reset"
                                    onClick={() => resetPassword(member)}
                                  >
                                    <KeyRound className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    title={member.active ? 'Deactivate' : 'Reactivate'}
                                    className={
                                      member.active
                                        ? 'text-muted-foreground hover:text-destructive'
                                        : 'text-muted-foreground'
                                    }
                                    onClick={() => toggleActive(member)}
                                  >
                                    {member.active ? (
                                      <UserX className="w-4 h-4" />
                                    ) : (
                                      <UserCheck className="w-4 h-4" />
                                    )}
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>
              )}

              <p className="text-xs text-muted-foreground">
                Deactivated staff cannot sign in, but their lesson logs, assessments and attendance
                history stay intact.
              </p>
            </div>
          </main>
          <Footer />
        </div>
      </div>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="bg-card border-border sm:max-w-[500px]">
          <form onSubmit={submitInvite}>
            <DialogHeader>
              <DialogTitle>Invite staff</DialogTitle>
              <DialogDescription>
                We will email them a link to choose their own password.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="staff-name">Full name</Label>
                <Input
                  id="staff-name"
                  value={inviteForm.name}
                  onChange={(event) =>
                    setInviteForm({ ...inviteForm, name: event.target.value })
                  }
                  className="bg-background"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="staff-email">Email</Label>
                <Input
                  id="staff-email"
                  type="email"
                  value={inviteForm.email}
                  onChange={(event) =>
                    setInviteForm({ ...inviteForm, email: event.target.value })
                  }
                  className="bg-background"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select
                    value={inviteForm.role}
                    onValueChange={(value) =>
                      setInviteForm({ ...inviteForm, role: value })
                    }
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="teacher">Teacher</SelectItem>
                      <SelectItem value="hod">HOD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Select
                    value={inviteForm.subject}
                    onValueChange={(value) =>
                      setInviteForm({ ...inviteForm, subject: value })
                    }
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SUBJECTS.map((subject) => (
                        <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Class {inviteForm.role === 'teacher' ? '(teacher leads this class)' : '(optional for HODs)'}</Label>
                <Select
                  value={inviteForm.class}
                  onValueChange={(value) =>
                    setInviteForm({ ...inviteForm, class: value })
                  }
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLASS_LEVELS.map((classLevel) => (
                      <SelectItem key={classLevel} value={classLevel}>{classLevel}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {error && (
                <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)} disabled={inviting}>
                Cancel
              </Button>
              <Button type="submit" disabled={inviting}>
                {inviting ? 'Sending invite...' : 'Send invite'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="bg-card border-border sm:max-w-[500px]">
          <form onSubmit={submitEdit}>
            <DialogHeader>
              <DialogTitle>Edit staff member</DialogTitle>
              <DialogDescription>{editing?.email}</DialogDescription>
            </DialogHeader>

            {editForm && (
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Full name</Label>
                  <Input
                    id="edit-name"
                    value={editForm.name}
                    onChange={(event) =>
                      setEditForm({ ...editForm, name: event.target.value })
                    }
                    className="bg-background"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select
                      value={editForm.role}
                      onValueChange={(value) =>
                        setEditForm({ ...editForm, role: value })
                      }
                    >
                      <SelectTrigger className="bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="teacher">Teacher</SelectItem>
                        <SelectItem value="hod">HOD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Subject</Label>
                    <Select
                      value={editForm.subject}
                      onValueChange={(value) =>
                        setEditForm({ ...editForm, subject: value })
                      }
                    >
                      <SelectTrigger className="bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SUBJECTS.map((subject) => (
                          <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Class</Label>
                  <Select
                    value={editForm.class}
                    onValueChange={(value) =>
                      setEditForm({ ...editForm, class: value })
                    }
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CLASS_LEVELS.map((classLevel) => (
                        <SelectItem key={classLevel} value={classLevel}>{classLevel}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <label className="flex items-center gap-2 text-sm text-foreground">
                  <Checkbox
                    checked={editForm.active}
                    onCheckedChange={(checked) =>
                      setEditForm({ ...editForm, active: Boolean(checked) })
                    }
                  />
                  Active (can sign in)
                </label>

                {error && (
                  <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </div>
                )}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default StaffPage;
