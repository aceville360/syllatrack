import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';

const CoverageRecalibrationModal = ({ isOpen, onClose, topic, onRecalibrated }) => {
  const { currentUser, schoolId } = useAuth();
  const [newCoverage, setNewCoverage] = useState(topic?.currentCoverage || 0);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Update state when topic changes
  React.useEffect(() => {
    if (topic) {
      setNewCoverage(topic.currentCoverage || 0);
      setReason('');
    }
  }, [topic, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error('Please provide a reason for the adjustment.');
      return;
    }

    setSubmitting(true);
    try {
      await pb.collection('st_coverage_adjustments').create({
        topic_id: topic.id,
        teacher_id: currentUser.id,
        school_id: schoolId,
        old_coverage: topic.currentCoverage,
        new_coverage: newCoverage,
        reason: reason
      }, { $autoCancel: false });

      toast.success('Coverage recalibrated successfully.');
      onRecalibrated();
      onClose();
    } catch (error) {
      console.error('Error recalibrating coverage:', error);
      toast.error('Failed to recalibrate coverage.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!topic) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Recalibrate Coverage</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Manually adjust the coverage percentage for {topic.name || topic.topic_name}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-6 space-y-6">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Topic</Label>
              <p className="text-sm font-medium">{topic.name || topic.topic_name}</p>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Coverage Percentage</Label>
                <span className="font-bold text-primary">{newCoverage}%</span>
              </div>
              <Slider
                value={[newCoverage]}
                min={0}
                max={100}
                step={1}
                onValueChange={(vals) => setNewCoverage(vals[0])}
                className="py-2"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Current: {topic.currentCoverage}%</span>
                <span>Adjusted: {newCoverage}%</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Adjustment <span className="text-destructive">*</span></Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Covered two subtopics in a double period..."
                className="bg-background min-h-[100px] text-foreground"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Confirm Adjustment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CoverageRecalibrationModal;