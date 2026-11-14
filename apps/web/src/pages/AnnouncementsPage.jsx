import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Megaphone, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import pb from '@/lib/pocketbaseClient';
import { CLASS_LEVELS } from '@/lib/curriculum';
import { toast } from 'sonner';

const AnnouncementsPage = () => {
  const { currentUser, schoolId } = useAuth();
  const [items, setItems] = useState([]);
  const [classes, setClasses] = useState(CLASS_LEVELS);
  const [form, setForm] = useState({ title: '', body: '', audience: 'all', class: CLASS_LEVELS[0] });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!schoolId) return;
    try {
      const rows = await pb.collection('st_announcements').getFullList({
        filter: pb.filter('school_id = {:schoolId}', { schoolId }),
        sort: '-published_at',
        $autoCancel: false,
      });
      setItems(rows);
    } catch (error) {
      console.error('Failed to load announcements:', error);
      toast.error('Could not load announcements.');
    }
  };

  useEffect(() => {
    load();
    if (!schoolId) return;
    pb.collection('st_classes').getFullList({ filter: pb.filter('school_id = {:schoolId}', { schoolId }) })
      .then((rows) => { if (rows.length) setClasses(rows.map((row) => row.name)); })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId]);

  const publish = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.body.trim()) {
      toast.error('Add a title and message.');
      return;
    }
    setSaving(true);
    try {
      await pb.collection('st_announcements').create({
        school_id: schoolId,
        title: form.title.trim(),
        body: form.body.trim(),
        audience: form.audience,
        class: form.audience === 'class' ? form.class : '',
        status: 'published',
        published_at: new Date().toISOString(),
        created_by: currentUser?.id || '',
      }, { $autoCancel: false });
      toast.success('Announcement published to the parent portal.');
      setForm({ title: '', body: '', audience: 'all', class: CLASS_LEVELS[0] });
      await load();
    } catch (error) {
      console.error('Failed to publish announcement:', error);
      toast.error('Could not publish the announcement.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await pb.collection('st_announcements').delete(id, { $autoCancel: false });
      toast.success('Announcement deleted.');
      await load();
    } catch (error) {
      toast.error('Could not delete the announcement.');
    }
  };

  return (
    <>
      <Helmet><title>Announcements - SyllaTrack</title></Helmet>
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
              <div>
                <h1 className="text-3xl font-bold text-foreground">Announcements</h1>
                <p className="text-muted-foreground mt-1">
                  Send school-wide or class-specific notices to the parent portal.
                </p>
              </div>

              <Card className="bg-card border-border shadow-sm">
                <CardHeader className="pb-3"><CardTitle className="text-lg flex items-center gap-2"><Plus className="w-4 h-4" /> New announcement</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={publish} className="space-y-4">
                    <div className="space-y-2"><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-background" placeholder="e.g. End-of-term report cards" /></div>
                    <div className="space-y-2"><Label>Message</Label><Textarea rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="bg-background" /></div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Audience</Label>
                        <Select value={form.audience} onValueChange={(value) => setForm({ ...form, audience: value })}>
                          <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Everyone</SelectItem>
                            <SelectItem value="parents">All parents</SelectItem>
                            <SelectItem value="class">One class</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {form.audience === 'class' && (
                        <div className="space-y-2">
                          <Label>Class</Label>
                          <Select value={form.class} onValueChange={(value) => setForm({ ...form, class: value })}>
                            <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                            <SelectContent>{classes.map((entry) => <SelectItem key={entry} value={entry}>{entry}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                    <Button type="submit" disabled={saving}><Megaphone className="w-4 h-4 mr-2" /> {saving ? 'Publishing...' : 'Publish'}</Button>
                  </form>
                </CardContent>
              </Card>

              <div className="space-y-3">
                {items.length === 0 ? (
                  <Card className="bg-card border-border shadow-sm border-dashed"><CardContent className="py-12 text-center text-muted-foreground">No announcements yet.</CardContent></Card>
                ) : items.map((item) => (
                  <Card key={item.id} className="bg-card border-border shadow-sm">
                    <CardContent className="pt-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-foreground">{item.title}</p>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap mt-1">{item.body}</p>
                          <div className="flex gap-2 mt-2">
                            <Badge variant="outline">{item.audience === 'class' ? item.class : item.audience}</Badge>
                            <span className="text-xs text-muted-foreground">{item.published_at ? new Date(item.published_at).toLocaleDateString() : ''}</span>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => remove(item.id)} title="Delete"><Trash2 className="w-4 h-4" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
};

export default AnnouncementsPage;
