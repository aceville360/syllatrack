import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  LogOut,
  Users,
  CalendarCheck,
  FileText,
  Bell,
  Plus,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useParentAuth } from '@/contexts/ParentAuthContext';
import {
  getChildDashboard,
  getParentChildren,
  getParentSchools,
  getParentNotifications,
  markParentNotificationRead,
  requestChildLink,
  saveParentPreferences,
} from '@/lib/parentApi';
import { summarizeAttendance } from '@/lib/attendanceStats';
import ReportCardDocument from '@/components/ReportCardDocument';
import { toast } from 'sonner';

const ParentPortalPage = () => {
  const { parent, logout } = useParentAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [children, setChildren] = useState([]);
  const [pending, setPending] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [schools, setSchools] = useState([]);
  const [linkForm, setLinkForm] = useState({ schoolId: '', admissionNo: '', relationship: 'Parent', note: '' });
  const [linking, setLinking] = useState(false);
  const [preferences, setPreferences] = useState({
    notify_email: parent?.notify_email ?? true,
    notify_in_app: parent?.notify_in_app ?? true,
    notify_sms: parent?.notify_sms ?? false,
    notify_whatsapp: parent?.notify_whatsapp ?? false,
    phone: parent?.phone || '',
    whatsapp_number: parent?.whatsapp_number || '',
  });
  const [reportCard, setReportCard] = useState(null);

  const loadChildren = async () => {
    setLoading(true);
    try {
      const data = await getParentChildren();
      setChildren(data.children || []);
      setPending(data.pending || []);
      setSelectedId((current) =>
        data.children?.some((entry) => entry.student.id === current)
          ? current
          : data.children?.[0]?.student.id || ''
      );
    } catch (error) {
      toast.error(error.message || 'Could not load your learners.');
    } finally {
      setLoading(false);
    }
  };

  const loadNotifications = async () => {
    try {
      const data = await getParentNotifications();
      setNotifications(data.notifications || []);
      setUnread(data.unread || 0);
    } catch {
      // The dashboard still works without the notification badge.
    }
  };

  useEffect(() => {
    loadChildren();
    loadNotifications();
    getParentSchools().then((data) => setSchools(data.schools || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setDashboard(null);
      return;
    }
    let cancelled = false;
    setDashboardLoading(true);
    getChildDashboard(selectedId)
      .then((data) => { if (!cancelled) setDashboard(data); })
      .catch((error) => { if (!cancelled) toast.error(error.message || 'Could not load the learner.'); })
      .finally(() => { if (!cancelled) setDashboardLoading(false); });
    return () => { cancelled = true; };
  }, [selectedId]);

  const attendance = useMemo(
    () => summarizeAttendance(dashboard?.attendance || []),
    [dashboard]
  );

  const latestCard = dashboard?.reportCards?.[0] || null;
  const latest = latestCard?.snapshot?.card;
  const finalGrade = latest?.weighted?.final?.total ?? latest?.overall ?? null;
  const progress = latest?.weighted?.total ?? latest?.progressTotal ?? null;

  const linkChild = async (event) => {
    event.preventDefault();
    if (!linkForm.schoolId || !linkForm.admissionNo.trim()) {
      toast.error('Choose a school and enter the admission number or LIN.');
      return;
    }
    setLinking(true);
    try {
      await requestChildLink(linkForm);
      toast.success('Request sent. The school will review it.');
      setLinkForm({ schoolId: '', admissionNo: '', relationship: 'Parent', note: '' });
      await loadChildren();
    } catch (error) {
      toast.error(error.message || 'Could not send the link request.');
    } finally {
      setLinking(false);
    }
  };

  const markRead = async (notification) => {
    if (notification.read_at) return;
    try {
      await markParentNotificationRead(notification.id);
      setNotifications((current) =>
        current.map((entry) =>
          entry.id === notification.id ? { ...entry, read_at: new Date().toISOString() } : entry
        )
      );
      setUnread((current) => Math.max(0, current - 1));
    } catch {
      toast.error('Could not update the notification.');
    }
  };

  const savePreferences = async (patch) => {
    const previous = preferences;
    const next = { ...preferences, ...patch };
    setPreferences(next);
    try {
      await saveParentPreferences(next);
      toast.success('Notification preferences saved.');
    } catch (error) {
      setPreferences(previous);
      toast.error(error.message || 'Could not save preferences.');
    }
  };

  const signOut = () => {
    logout();
    navigate('/parent/login', { replace: true });
  };

  return (
    <>
      <Helmet><title>Parent portal - SyllaTrack</title></Helmet>
      <div className="min-h-screen bg-slate-100">
        <header className="bg-slate-950 text-white">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold">SyllaTrack</p>
                <p className="text-xs text-slate-400">Parent portal</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative" title={`${unread} unread`}>
                <Bell className="w-5 h-5 text-slate-300" />
                {unread > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-blue-600 text-[10px] font-bold text-white flex items-center justify-center">
                    {unread}
                  </span>
                )}
              </div>
              <span className="text-sm text-slate-300 hidden sm:inline">{parent?.name}</span>
              <Button size="sm" variant="outline" onClick={signOut} className="border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800">
                <LogOut className="w-4 h-4 mr-1.5" /> Sign out
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
          {loading ? (
            <div className="py-20 flex justify-center"><Loader2 className="w-10 h-10 animate-spin text-slate-500" /></div>
          ) : (
            <>
              {children.length > 0 && (
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs uppercase tracking-wider text-slate-500">Viewing learner</p>
                    <Select value={selectedId} onValueChange={setSelectedId}>
                      <SelectTrigger className="w-full sm:w-72 bg-white"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {children.map((entry) => (
                          <SelectItem key={entry.student.id} value={entry.student.id}>
                            {entry.student.name} · {entry.student.class} · {entry.school.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {dashboard?.school?.name && (
                    <Badge variant="outline" className="text-slate-700 border-slate-300">{dashboard.school.name}</Badge>
                  )}
                </div>
              )}

              {dashboardLoading ? (
                <div className="py-16 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-slate-500" /></div>
              ) : dashboard ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-xs uppercase tracking-wider text-slate-500">Learner</p>
                      <p className="text-xl font-bold text-slate-900 mt-1">{dashboard.student.name}</p>
                      <p className="text-xs text-slate-500">{dashboard.student.class} · {dashboard.student.admission_no || dashboard.student.lin || '—'}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-xs uppercase tracking-wider text-slate-500">Final report grade</p>
                      <p className="text-3xl font-bold text-slate-900 tabular-nums mt-1">{finalGrade !== null ? `${finalGrade}%` : '—'}</p>
                      <p className="text-xs text-slate-500">{latestCard ? latestCard.term : 'No published report yet'}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-xs uppercase tracking-wider text-slate-500">Attendance</p>
                      <p className="text-3xl font-bold text-slate-900 tabular-nums mt-1">{attendance.rate !== null ? `${attendance.rate}%` : '—'}</p>
                      <p className="text-xs text-slate-500">{attendance.total} recorded days</p>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <p className="text-xs uppercase tracking-wider text-slate-500">Overall progress</p>
                      <p className="text-3xl font-bold text-slate-900 tabular-nums mt-1">{progress !== null ? `${progress}%` : '—'}</p>
                      <p className="text-xs text-slate-500">Homework and assignments</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="font-semibold text-slate-900 flex items-center gap-2"><FileText className="w-4 h-4" /> Report cards</h2>
                        <Badge variant="outline" className="text-slate-700 border-slate-300">{dashboard.reportCards.length}</Badge>
                      </div>
                      {dashboard.reportCards.length === 0 ? (
                        <p className="text-sm text-slate-500">No report card has been published yet.</p>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {dashboard.reportCards.map((card) => (
                            <button
                              key={card.id}
                              type="button"
                              onClick={() => setReportCard(card)}
                              className="w-full flex items-center justify-between py-2.5 text-left hover:text-blue-700"
                            >
                              <span>
                                <span className="block text-sm font-medium">{card.term} · {card.academic_year}</span>
                                <span className="block text-xs text-slate-500">Published {card.published_at ? new Date(card.published_at).toLocaleDateString() : ''}</span>
                              </span>
                              <ChevronRight className="w-4 h-4 text-slate-400" />
                            </button>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                      <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Bell className="w-4 h-4" /> Announcements</h2>
                      {dashboard.announcements.length === 0 ? (
                        <p className="text-sm text-slate-500">No announcements yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {dashboard.announcements.map((item) => (
                            <div key={item.id} className="rounded-lg border border-slate-200 p-3">
                              <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                              <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{item.body}</p>
                              <p className="text-[11px] text-slate-400 mt-2">
                                {item.audience === 'class' ? `${item.class} · ` : ''}
                                {item.published_at ? new Date(item.published_at).toLocaleDateString() : ''}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>

                  <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Bell className="w-4 h-4" /> Notifications</h2>
                      <Badge variant="outline" className="text-slate-700 border-slate-300">{unread} unread</Badge>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="text-sm text-slate-500">No notifications yet.</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {notifications.slice(0, 8).map((notification) => (
                          <div key={notification.id} className={`py-2.5 flex items-start justify-between gap-3 ${notification.read_at ? 'opacity-60' : ''}`}>
                            <div>
                              <p className="text-sm font-medium text-slate-900">{notification.title}</p>
                              <p className="text-sm text-slate-600 whitespace-pre-wrap">{notification.body}</p>
                              <p className="text-[11px] text-slate-400 mt-1">
                                {notification.created ? new Date(notification.created).toLocaleDateString() : ''}
                              </p>
                            </div>
                            {!notification.read_at && (
                              <Button size="sm" variant="outline" className="bg-white text-slate-700 border-slate-300 hover:bg-slate-50" onClick={() => markRead(notification)}>
                                Mark read
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                    <h2 className="font-semibold text-slate-900 flex items-center gap-2"><CalendarCheck className="w-4 h-4" /> Attendance summary</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
                      {[['Present', attendance.present], ['Late', attendance.late], ['Absent', attendance.absent], ['Excused', attendance.excused], ['Rate', attendance.rate !== null ? `${attendance.rate}%` : '—']].map(([label, value]) => (
                        <div key={label} className="rounded-lg bg-slate-50 p-3">
                          <p className="text-xs text-slate-500">{label}</p>
                          <p className="text-lg font-semibold text-slate-900 tabular-nums">{value}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              ) : null}

              <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-slate-900 flex items-center gap-2"><Users className="w-4 h-4" /> Linked learners</h2>
                  <Badge variant="outline" className="text-slate-700 border-slate-300">{children.length}</Badge>
                </div>
                {children.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {children.map((entry) => (
                      <button key={entry.student.id} type="button" onClick={() => setSelectedId(entry.student.id)} className={`rounded-lg border p-3 text-left ${entry.student.id === selectedId ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}>
                        <p className="text-sm font-medium">{entry.student.name}</p>
                        <p className="text-xs text-slate-500">{entry.student.class} · {entry.school.name} · {entry.relationship}</p>
                      </button>
                    ))}
                  </div>
                )}
                {pending.length > 0 && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
                    {pending.map((entry) => (
                      <p key={entry.id}>
                        {entry.student?.name || 'Learner'} · {entry.school?.name} — {entry.status}
                      </p>
                    ))}
                  </div>
                )}
                <form onSubmit={linkChild} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div className="space-y-1">
                    <Label className="text-xs">School</Label>
                    <Select value={linkForm.schoolId} onValueChange={(value) => setLinkForm({ ...linkForm, schoolId: value })}>
                      <SelectTrigger className="bg-white"><SelectValue placeholder="Choose school" /></SelectTrigger>
                      <SelectContent>
                        {schools.map((school) => <SelectItem key={school.id} value={school.id}>{school.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Admission no. / LIN</Label>
                    <Input value={linkForm.admissionNo} onChange={(e) => setLinkForm({ ...linkForm, admissionNo: e.target.value })} placeholder="e.g. P4-01" className="bg-white text-slate-900 placeholder:text-slate-400" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Relationship</Label>
                    <Input value={linkForm.relationship} onChange={(e) => setLinkForm({ ...linkForm, relationship: e.target.value })} className="bg-white text-slate-900 placeholder:text-slate-400" />
                  </div>
                  <Button type="submit" disabled={linking}>{linking ? 'Sending...' : 'Request link'}</Button>
                </form>
              </section>

              <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <h2 className="font-semibold text-slate-900">Notification preferences</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Phone number (SMS)</Label>
                    <Input value={preferences.phone} onChange={(e) => setPreferences({ ...preferences, phone: e.target.value })} placeholder="+256..." className="bg-white text-slate-900" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">WhatsApp number</Label>
                    <Input value={preferences.whatsapp_number} onChange={(e) => setPreferences({ ...preferences, whatsapp_number: e.target.value })} placeholder="+256..." className="bg-white text-slate-900" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={preferences.notify_email} onChange={(e) => savePreferences({ notify_email: e.target.checked })} />
                    Email me when a report card is published
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={preferences.notify_in_app} onChange={(e) => savePreferences({ notify_in_app: e.target.checked })} />
                    Show in-portal announcements and updates
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={preferences.notify_sms} onChange={(e) => savePreferences({ notify_sms: e.target.checked })} />
                    Send SMS updates to my phone
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input type="checkbox" checked={preferences.notify_whatsapp} onChange={(e) => savePreferences({ notify_whatsapp: e.target.checked })} />
                    Send WhatsApp updates
                  </label>
                </div>
                <Button size="sm" variant="outline" className="bg-white text-slate-700 border-slate-300" onClick={() => savePreferences({ phone: preferences.phone, whatsapp_number: preferences.whatsapp_number })}>
                  Save contact details
                </Button>
              </section>

              <p className="text-center text-xs text-slate-500">
                <Link to="/" className="hover:underline">SyllaTrack</Link> · Parent portal
              </p>
            </>
          )}
        </main>
      </div>

      <Dialog open={Boolean(reportCard)} onOpenChange={(open) => !open && setReportCard(null)}>
        <DialogContent className="bg-slate-100 border-slate-200 max-w-4xl max-h-[92vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{reportCard?.term} report card</DialogTitle></DialogHeader>
          {reportCard?.snapshot?.card && <ReportCardDocument card={reportCard.snapshot.card} />}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ParentPortalPage;
