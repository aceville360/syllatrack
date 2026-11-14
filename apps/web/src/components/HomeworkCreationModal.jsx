import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useAcademic } from '@/contexts/AcademicContext';
import pb from '@/lib/pocketbaseClient';
import { useNavigate } from 'react-router-dom';

const HomeworkCreationModal = ({ isOpen, onClose, parsedData, topicId, preSelectedSubject }) => {
  const { currentUser, schoolId } = useAuth();
  const { term } = useAcademic();
  const navigate = useNavigate();
  const [title, setTitle] = useState(parsedData?.title || 'AI Generated Homework');
  const [dueDate, setDueDate] = useState('');
  const [classes, setClasses] = useState([]);
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (parsedData) {
      setTitle(parsedData.title || 'AI Generated Homework');
    }
  }, [parsedData]);

  useEffect(() => {
    if (isOpen) {
      pb.collection('st_classes').getFullList({
        filter: pb.filter('school_id = {:schoolId}', { schoolId }),
        sort: 'name',
        $autoCancel: false,
      })
        .then(setClasses)
        .catch(err => console.error('Error fetching classes:', err));
    }
  }, [isOpen, schoolId]);

  const handleClassToggle = (className) => {
    setSelectedClasses(prev => 
      prev.includes(className) 
        ? prev.filter(c => c !== className)
        : [...prev, className]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!dueDate) {
      toast.error('Due date is required');
      return;
    }
    if (selectedClasses.length === 0) {
      toast.error('Select at least one class');
      return;
    }

    setSubmitting(true);
    let successCount = 0;

    try {
      const fullContent = `**Learning Objectives:**\n${parsedData.objectives}\n\n**Questions:**\n${parsedData.questions}`;

      for (const className of selectedClasses) {
        const payload = {
          teacher_id: currentUser.id,
          assigned_by: currentUser.id,
          class: className,
          subject: preSelectedSubject || currentUser.subject || 'General',
          term,
          topic_id: topicId || 'ai-generated',
          title: title,
          given_date: new Date().toISOString(),
          due_date: new Date(dueDate).toISOString(),
          total_learners: 0,
          ai_generated: true,
          content: fullContent,
          answer_key: parsedData.answerKey || '',
          school_id: schoolId
        };

        const hwRecord = await pb.collection('st_homework').create(payload, { $autoCancel: false });
        successCount++;

        // Notify HOD if exists
        const users = await pb.collection('st_users').getFullList({
          filter: pb.filter('school_id = {:schoolId}', { schoolId }),
          $autoCancel: false,
        });
        const hod = users.find(u => u.role === 'hod' && u.subject === payload.subject);
        
        if (hod && hod.id !== currentUser.id) {
          await pb.collection('st_notifications').create({
            recipient_id: hod.id,
            type: 'homework_assigned',
            related_id: hwRecord.id,
            message: `AI homework assigned to ${className}: ${title}`,
            read: false,
            school_id: schoolId
          }, { $autoCancel: false });
        }
      }

      toast.success(`Homework created for ${successCount} classes.`);
      onClose();
      navigate('/homework');
    } catch (error) {
      console.error('Error saving homework:', error);
      toast.error('Failed to create homework.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!parsedData) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border text-foreground sm:max-w-[600px] max-h-[90vh] flex flex-col">
        <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
          <DialogHeader className="shrink-0">
            <DialogTitle>Finalize AI Homework</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Review and assign the generated homework to your classes.
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="flex-1 px-1 py-4">
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Homework Title <span className="text-destructive">*</span></Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-background text-foreground"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Assign to Classes <span className="text-destructive">*</span></Label>
                <div className="flex flex-wrap gap-3 p-3 rounded-lg border border-border bg-background/50">
                  {classes.map(c => (
                    <div key={c.id} className="flex items-center space-x-2">
                      <Checkbox 
                        id={`modal-class-${c.id}`} 
                        checked={selectedClasses.includes(c.name)}
                        onCheckedChange={() => handleClassToggle(c.name)}
                      />
                      <label htmlFor={`modal-class-${c.id}`} className="text-sm font-medium leading-none">
                        {c.name}
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Due Date <span className="text-destructive">*</span></Label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="bg-background text-foreground"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Content Preview (Read Only)</Label>
                <div className="p-4 rounded-lg bg-muted text-sm whitespace-pre-wrap font-mono text-muted-foreground h-48 overflow-y-auto border border-border">
                  <div className="font-bold text-foreground mb-2">Objectives:</div>
                  {parsedData.objectives}
                  <div className="font-bold text-foreground mt-4 mb-2">Questions:</div>
                  {parsedData.questions}
                </div>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="shrink-0 pt-4 mt-2 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Assigning...' : 'Assign Homework'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default HomeworkCreationModal;