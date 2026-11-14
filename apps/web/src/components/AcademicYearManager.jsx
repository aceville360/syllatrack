import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CalendarRange, Plus, Check, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAcademic } from '@/contexts/AcademicContext';
import pb from '@/lib/pocketbaseClient';
import { toast } from 'sonner';

const AcademicYearManager = () => {
  const { schoolId } = useAuth();
  const { academicYears, academicYear, refreshCalendar } = useAcademic();

  const nextYear = new Date().getFullYear() + 1;
  const [form, setForm] = useState({
    name: String(nextYear),
    start_date: `${nextYear}-01-01`,
    end_date: `${nextYear}-12-31`,
  });
  const [creating, setCreating] = useState(false);
  const [switching, setSwitching] = useState(false);

  const makeCurrent = async (year) => {
    if (!schoolId || year.is_current) return;
    setSwitching(true);
    try {
      const current = academicYears.find((entry) => entry.is_current);
      if (current) {
        await pb.collection('st_academic_years').update(
          current.id,
          { is_current: false },
          { $autoCancel: false }
        );
      }
      await pb.collection('st_academic_years').update(
        year.id,
        { is_current: true },
        { $autoCancel: false }
      );
      await refreshCalendar();
      toast.success(`${year.name} is now the current academic year`);
    } catch (error) {
      console.error('Failed to switch academic year:', error);
      toast.error('Could not switch the academic year');
    } finally {
      setSwitching(false);
    }
  };

  const createYear = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error('Give the academic year a name.');
      return;
    }
    setCreating(true);
    try {
      const current = academicYears.find((entry) => entry.is_current);
      if (current) {
        await pb.collection('st_academic_years').update(
          current.id,
          { is_current: false },
          { $autoCancel: false }
        );
      }
      await pb.collection('st_academic_years').create(
        {
          school_id: schoolId,
          name: form.name.trim(),
          start_date: `${form.start_date} 00:00:00.000Z`,
          end_date: `${form.end_date} 00:00:00.000Z`,
          is_current: true,
        },
        { $autoCancel: false }
      );
      await refreshCalendar();
      toast.success('Academic year created. Add its terms in the calendar below.');
    } catch (error) {
      console.error('Failed to create academic year:', error);
      toast.error('Could not create the academic year. Is the name unique?');
    } finally {
      setCreating(false);
    }
  };

  return (
    <Card className="bg-card border-border shadow-sm">
      <CardHeader className="border-b border-border bg-muted/10 pb-4">
        <CardTitle className="flex items-center gap-2">
          <CalendarRange className="w-5 h-5 text-primary" />
          Academic year
        </CardTitle>
        <CardDescription>
          Promotions, term dates and reports use the current year. Creating a new year starts
          with an empty calendar; add its terms below.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-5 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {academicYears.map((year) => (
            <div
              key={year.id}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                year.is_current
                  ? 'border-primary/40 bg-primary/10 text-foreground'
                  : 'border-border bg-background text-muted-foreground'
              }`}
            >
              <span className="font-medium">{year.name}</span>
              <span className="text-xs">
                {String(year.start_date || '').slice(0, 10)} – {String(year.end_date || '').slice(0, 10)}
              </span>
              {year.is_current ? (
                <Badge className="bg-primary/20 text-primary border-primary/30">Current</Badge>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2"
                  onClick={() => makeCurrent(year)}
                  disabled={switching}
                >
                  {switching ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3 mr-1" />}
                  Make current
                </Button>
              )}
            </div>
          ))}
          {academicYears.length === 0 && (
            <p className="text-sm text-muted-foreground">No academic year yet.</p>
          )}
        </div>

        <form onSubmit={createYear} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div className="space-y-2">
            <Label htmlFor="year-name">Name</Label>
            <Input
              id="year-name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              className="bg-background"
              placeholder="2027"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="year-start">Start</Label>
            <Input
              id="year-start"
              type="date"
              value={form.start_date}
              onChange={(event) => setForm({ ...form, start_date: event.target.value })}
              className="bg-background"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="year-end">End</Label>
            <Input
              id="year-end"
              type="date"
              value={form.end_date}
              onChange={(event) => setForm({ ...form, end_date: event.target.value })}
              className="bg-background"
            />
          </div>
          <Button type="submit" disabled={creating}>
            {creating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
            Add academic year
          </Button>
        </form>

        {academicYear && (
          <p className="text-xs text-muted-foreground">
            Current year: <span className="text-foreground">{academicYear.name}</span>. Switching
            years changes which terms are shown and which year promotions are recorded against.
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default AcademicYearManager;
