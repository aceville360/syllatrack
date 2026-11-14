import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import {
  Activity,
  Users,
  BookOpen,
  ClipboardCheck,
  FileText,
  Link2,
  Eye,
  TrendingUp,
  Mail,
  MessageSquare,
  Phone,
  Loader2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import apiServerClient from '@/lib/apiServerClient';
import { toast } from 'sonner';

const PERIODS = [
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
];

const StatCard = ({ icon: Icon, label, value, detail, tone = 'text-primary' }) => (
  <Card className="bg-card border-border shadow-sm">
    <CardContent className="pt-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="text-3xl font-bold text-foreground tabular-nums mt-1">{value}</p>
          {detail && <p className="text-xs text-muted-foreground mt-1">{detail}</p>}
        </div>
        <div className={`rounded-lg bg-muted/30 p-2 ${tone}`}><Icon className="w-5 h-5" /></div>
      </div>
    </CardContent>
  </Card>
);

const AnalyticsPage = () => {
  const { schoolId } = useAuth();
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!schoolId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const response = await apiServerClient.fetch(`/analytics?days=${days}`);
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Could not load analytics.');
      setData(body);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId, days]);

  const adoption = data?.adoption;
  const activity = data?.activity;
  const parents = data?.parents;
  const channels = parents?.channels;

  return (
    <>
      <Helmet><title>Analytics - SyllaTrack</title></Helmet>
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground">Adoption & usage</h1>
                  <p className="text-muted-foreground mt-1">
                    How teachers, learners and parents are using SyllaTrack.
                  </p>
                </div>
                <div className="flex gap-2">
                  {PERIODS.map((period) => (
                    <Button
                      key={period.days}
                      size="sm"
                      variant={days === period.days ? 'default' : 'outline'}
                      onClick={() => setDays(period.days)}
                    >
                      {period.label}
                    </Button>
                  ))}
                </div>
              </div>

              {loading ? (
                <div className="py-24 flex justify-center"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>
              ) : !data ? (
                <Card className="bg-card border-border border-dashed"><CardContent className="py-16 text-center text-muted-foreground">No analytics available.</CardContent></Card>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                      icon={TrendingUp}
                      label="Teacher adoption"
                      value={adoption.teacherAdoption !== null ? `${adoption.teacherAdoption}%` : '—'}
                      detail={`${adoption.activeTeachers} of ${adoption.totalTeachers} active`}
                    />
                    <StatCard icon={Users} label="Active learners" value={data.totals.learners} detail={`${data.totals.classes} classes`} tone="text-emerald-500" />
                    <StatCard icon={BookOpen} label="Lessons logged" value={activity.lessons} detail="New entries in period" tone="text-amber-500" />
                    <StatCard icon={ClipboardCheck} label="Assessments" value={activity.assessments} detail={`${activity.homework} homework tasks`} tone="text-violet-500" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard icon={FileText} label="Report cards published" value={activity.reportCards} detail={`${activity.announcements} announcements`} />
                    <StatCard icon={Link2} label="Parents linked" value={parents.linkedParents} detail={`${parents.linkedLearners} learners covered`} tone="text-cyan-500" />
                    <StatCard icon={Eye} label="Portal views" value={parents.portalViews} detail="Published report-card views" tone="text-fuchsia-500" />
                    <StatCard icon={Activity} label="Lesson coverage" value={adoption.lessonCoverage !== null ? `${adoption.lessonCoverage}%` : '—'} detail="Classes with a lesson entry" tone="text-orange-500" />
                  </div>

                  <Card className="bg-card border-border shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Daily activity</CardTitle>
                      <p className="text-xs text-muted-foreground">Lesson, assessment and homework entries recorded by day.</p>
                    </CardHeader>
                    <CardContent className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data.trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                          <defs>
                            <linearGradient id="analyticsLessons" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                              <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="analyticsAssessments" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(value) => value.slice(5)} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Legend />
                          <Area type="monotone" dataKey="lessons" name="Lessons" stroke="#2563eb" fill="url(#analyticsLessons)" strokeWidth={2} />
                          <Area type="monotone" dataKey="assessments" name="Assessments" stroke="#7c3aed" fill="url(#analyticsAssessments)" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="bg-card border-border shadow-sm">
                      <CardHeader className="pb-2"><CardTitle className="text-lg">Class activity</CardTitle></CardHeader>
                      <CardContent className="p-0 overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                            <tr>
                              <th className="px-4 py-2.5 font-semibold">Class</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Lessons</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Assessments</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Homework</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Teachers</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.classes.map((row) => (
                              <tr key={row.class} className="border-t border-border">
                                <td className="px-4 py-2.5 font-medium">{row.class}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.lessons}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.assessments}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.homework}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.activeTeachers}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </CardContent>
                    </Card>

                    <Card className="bg-card border-border shadow-sm">
                      <CardHeader className="pb-2"><CardTitle className="text-lg">Teacher activity</CardTitle></CardHeader>
                      <CardContent className="p-0 overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                            <tr>
                              <th className="px-4 py-2.5 font-semibold">Teacher</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Lessons</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Assessments</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Homework</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.leaderboard.map((row) => (
                              <tr key={row.id} className="border-t border-border">
                                <td className="px-4 py-2.5">
                                  <p className="font-medium">{row.name}</p>
                                  <p className="text-xs text-muted-foreground">{row.class || row.subject || row.role}</p>
                                </td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.lessons}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.assessments}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums">{row.homework}</td>
                                <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{row.total}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </CardContent>
                    </Card>
                  </div>

                  <Card className="bg-card border-border shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-lg">Parent notification delivery</CardTitle></CardHeader>
                    <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {[
                        { label: 'Email', icon: Mail, sent: channels.emailSent, skipped: channels.emailSkipped, failed: channels.emailFailed },
                        { label: 'SMS', icon: Phone, sent: channels.smsSent, skipped: channels.smsSkipped, failed: channels.smsFailed },
                        { label: 'WhatsApp', icon: MessageSquare, sent: channels.whatsappSent, skipped: channels.whatsappSkipped, failed: channels.whatsappFailed },
                      ].map((channel) => (
                        <div key={channel.label} className="rounded-lg border border-border p-3">
                          <p className="text-sm font-medium flex items-center gap-2"><channel.icon className="w-4 h-4 text-primary" /> {channel.label}</p>
                          <div className="flex gap-3 mt-2 text-xs">
                            <span className="text-emerald-600">{channel.sent} sent</span>
                            <span className="text-amber-600">{channel.skipped} skipped</span>
                            <span className="text-red-600">{channel.failed} failed</span>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
};

export default AnalyticsPage;
