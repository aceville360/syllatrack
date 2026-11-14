import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Scale, Save, Loader2, Info } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import {
  ASSESSMENT_CATEGORY_LABELS,
  DEFAULT_ASSESSMENT_WEIGHTS,
  normalizeAssessmentWeights,
  weightsTotal,
} from '@/lib/assessmentWeights';
import { toast } from 'sonner';

const FIELDS = [
  'homework',
  'class_assignment',
  'beginning_of_term',
  'mid_term',
  'end_of_term',
];

const AssessmentWeightsPanel = () => {
  const { schoolId } = useAuth();
  const [weights, setWeights] = useState(DEFAULT_ASSESSMENT_WEIGHTS);
  const [settingsId, setSettingsId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!schoolId) return;
    let cancelled = false;
    setLoading(true);
    pb.collection('st_school_settings')
      .getFullList({
        filter: pb.filter('school_id = {:schoolId}', { schoolId }),
        $autoCancel: false,
      })
      .then((rows) => {
        if (cancelled) return;
        const row = rows[0];
        setSettingsId(row?.id || null);
        setWeights(normalizeAssessmentWeights(row?.assessment_weights));
      })
      .catch((error) => console.error('Failed to load assessment weights:', error))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [schoolId]);

  const total = weightsTotal(weights);
  const valid = total === 100;

  const update = (key, value) => {
    setWeights((current) => ({ ...current, [key]: value }));
  };

  const save = async () => {
    if (!valid) {
      toast.error('Weights must add up to 100%.');
      return;
    }
    setSaving(true);
    try {
      const payload = { assessment_weights: weights };
      if (settingsId) {
        await pb.collection('st_school_settings').update(settingsId, payload, {
          $autoCancel: false,
        });
      } else {
        await pb.collection('st_school_settings').create(
          { school_id: schoolId, ...payload },
          { $autoCancel: false }
        );
      }
      toast.success('Assessment weights saved');
    } catch (error) {
      console.error('Failed to save assessment weights:', error);
      toast.error('Could not save the weights.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="bg-card border-border shadow-sm">
        <CardContent className="py-12 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-card border-border shadow-sm">
      <CardHeader className="border-b border-border bg-muted/10 pb-4">
        <CardTitle className="flex items-center gap-2">
          <Scale className="w-5 h-5 text-primary" />
          Assessment and progress weights
        </CardTitle>
        <CardDescription>
          The final report grade uses the beginning, mid and end-of-term exams. Weekly
          homework and class assignments are progress indicators for teachers and parents, and
          do not change the final report grade. Weights below should still total 100%.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {FIELDS.map((key) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={`weight-${key}`}>{ASSESSMENT_CATEGORY_LABELS[key]}</Label>
              <div className="relative">
                <Input
                  id={`weight-${key}`}
                  type="number"
                  min="0"
                  max="100"
                  value={weights[key]}
                  onChange={(event) => update(key, event.target.value)}
                  className="bg-background pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  %
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <Badge variant={valid ? 'default' : 'destructive'}>
              Configured total: {total}%
            </Badge>
            {!valid && (
              <span className="text-muted-foreground">Weights should add up to 100%.</span>
            )}
          </div>
          <Button onClick={save} disabled={saving || !valid}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Save weights
          </Button>
        </div>

        <div className="rounded-lg border border-border bg-background p-3 flex gap-2 text-xs text-muted-foreground">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
          <p>
            Exam percentages are normalised across the exams that have scores to produce the
            final report grade (for example BOT 20, mid 20 and EOT 30 become 28.6%, 28.6% and
            42.9%). Homework and class assignments are averaged separately as progress
            indicators. Missing categories are excluded rather than counted as zero.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default AssessmentWeightsPanel;
