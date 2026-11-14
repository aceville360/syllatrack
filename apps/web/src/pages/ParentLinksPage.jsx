import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link2, Check, X, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import apiServerClient from '@/lib/apiServerClient';
import { toast } from 'sonner';

const ParentLinksPage = () => {
  const { currentUser } = useAuth();
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(null);
  const [filter, setFilter] = useState('pending');

  const load = async () => {
    setLoading(true);
    try {
      const response = await apiServerClient.fetch('/staff/parent-links');
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Failed to load requests');
      setLinks(data.links || []);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const visible = useMemo(
    () => links.filter((link) => (filter === 'all' ? true : link.status === filter)),
    [links, filter]
  );

  const review = async (link, status) => {
    setWorking(link.id);
    try {
      const response = await apiServerClient.fetch(`/staff/parent-links/${link.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not update the request');
      toast.success(status === 'approved' ? 'Parent link approved' : 'Request rejected');
      await load();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setWorking(null);
    }
  };

  return (
    <>
      <Helmet><title>Parent links - SyllaTrack</title></Helmet>
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-foreground">Parent links</h1>
                <p className="text-muted-foreground mt-1">
                  Approve parents before they can see a learner's report cards and attendance.
                </p>
              </div>
              <div className="flex gap-2">
                {[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'All']].map(([value, label]) => (
                  <Button key={value} size="sm" variant={filter === value ? 'default' : 'outline'} onClick={() => setFilter(value)}>
                    {label}
                  </Button>
                ))}
              </div>
              <Card className="bg-card border-border shadow-sm overflow-hidden">
                <CardHeader className="pb-3"><CardTitle className="text-lg flex items-center gap-2"><Link2 className="w-4 h-4" /> Requests</CardTitle></CardHeader>
                <CardContent className="p-0 overflow-x-auto">
                  {loading ? (
                    <div className="py-16 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
                  ) : visible.length === 0 ? (
                    <p className="px-4 py-8 text-sm text-muted-foreground">No {filter} requests.</p>
                  ) : (
                    <table className="w-full min-w-[760px] text-sm">
                      <thead className="bg-muted/20 text-left text-xs uppercase tracking-wider text-muted-foreground">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Parent</th>
                          <th className="px-4 py-2.5 font-semibold">Learner</th>
                          <th className="px-4 py-2.5 font-semibold">Relationship</th>
                          <th className="px-4 py-2.5 font-semibold">Requested</th>
                          <th className="px-4 py-2.5 font-semibold">Status</th>
                          <th className="px-4 py-2.5" />
                        </tr>
                      </thead>
                      <tbody>
                        {visible.map((link) => (
                          <tr key={link.id} className="border-t border-border">
                            <td className="px-4 py-2.5">
                              <p className="font-medium text-foreground">{link.parent.name}</p>
                              <p className="text-xs text-muted-foreground">{link.parent.email}</p>
                            </td>
                            <td className="px-4 py-2.5">
                              <p className="font-medium text-foreground">{link.student.name}</p>
                              <p className="text-xs text-muted-foreground">{link.student.class} · {link.student.admission_no || '—'}</p>
                            </td>
                            <td className="px-4 py-2.5 text-muted-foreground">{link.relationship || '—'}</td>
                            <td className="px-4 py-2.5 text-muted-foreground">{link.created ? new Date(link.created).toLocaleDateString() : '—'}</td>
                            <td className="px-4 py-2.5">
                              <Badge variant="outline" className={link.status === 'approved' ? 'text-success' : link.status === 'rejected' ? 'text-critical' : 'text-warning'}>
                                {link.status}
                              </Badge>
                            </td>
                            <td className="px-4 py-2.5">
                              {link.status === 'pending' && (
                                <div className="flex justify-end gap-2">
                                  <Button size="sm" onClick={() => review(link, 'approved')} disabled={working === link.id}>
                                    <Check className="w-3.5 h-3.5 mr-1" /> Approve
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={() => review(link, 'rejected')} disabled={working === link.id}>
                                    <X className="w-3.5 h-3.5 mr-1" /> Reject
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </CardContent>
              </Card>
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
};

export default ParentLinksPage;
