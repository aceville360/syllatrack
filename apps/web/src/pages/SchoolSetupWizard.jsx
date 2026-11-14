import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { CheckCircle2, ArrowRight, ArrowLeft, Plus, X, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import pb from '@/lib/pocketbaseClient';
import { importBundledCurriculum } from '@/lib/curriculum';

const SchoolSetupWizard = () => {
  const navigate = useNavigate();
  const { currentSchool, setCurrentSchool } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const totalSteps = 6;

  // STEP 1: Branding
  const [brandData, setBrandData] = useState({
    name: currentSchool?.name || '',
    primary_color: currentSchool?.primary_color || '#3B82F6',
    secondary_color: currentSchool?.secondary_color || '#0F172A',
    motto: currentSchool?.motto || ''
  });

  // STEP 2: Classes
  const [classes, setClasses] = useState(['Primary 4', 'Primary 5', 'Primary 6', 'Primary 7']);
  const [newClass, setNewClass] = useState('');

  // STEP 3: Subjects
  const [subjects, setSubjects] = useState([
    { name: 'Mathematics', code: 'MTH' },
    { name: 'Science', code: 'SCI' },
    { name: 'English', code: 'ENG' },
    { name: 'Social Studies', code: 'SST' }
  ]);
  const [newSubject, setNewSubject] = useState({ name: '', code: '' });

  // STEP 4: Calendar (Simplified)
  const [calendar, setCalendar] = useState({
    academic_year_start: '',
    academic_year_end: '',
    terms: [
      { name: 'Term 1', start: '', end: '' },
      { name: 'Term 2', start: '', end: '' },
      { name: 'Term 3', start: '', end: '' }
    ]
  });

  // STEP 5: Timetable
  const [timetable, setTimetable] = useState({
    periods_per_day: 6,
    period_duration_mins: 60,
    school_start: '08:00',
    school_end: '16:00',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  });

  // STEP 6: Curriculum
  const [curriculumType, setCurriculumType] = useState('pre_loaded');

  const handleNext = () => {
    if (step === 1 && !brandData.name) return toast.error('School name is required');
    if (step === 2 && classes.length === 0) return toast.error('Add at least one class');
    if (step === 3 && subjects.length === 0) return toast.error('Add at least one subject');
    if (step === 4 && (!calendar.academic_year_start || !calendar.academic_year_end)) return toast.error('Set academic year dates');
    
    if (step < totalSteps) setStep(step + 1);
    else handleComplete();
  };

  const handleComplete = async () => {
    if (!currentSchool) return;
    setLoading(true);
    try {
      // 1. Update School Branding
      await pb.collection('st_schools').update(currentSchool.id, {
        name: brandData.name,
        primary_color: brandData.primary_color,
        secondary_color: brandData.secondary_color,
        motto: brandData.motto
      }, { $autoCancel: false });

      // 2. Save School Settings
      await pb.collection('st_school_settings').create({
        school_id: currentSchool.id,
        class_structure: classes,
        subjects: subjects,
        academic_year_start: new Date(calendar.academic_year_start).toISOString(),
        academic_year_end: new Date(calendar.academic_year_end).toISOString(),
        school_hours_start: timetable.school_start,
        school_hours_end: timetable.school_end,
        periods_per_day: timetable.periods_per_day,
        period_duration_mins: timetable.period_duration_mins,
        school_days: timetable.days
      }, { $autoCancel: false });

      // 3. Save Academic Calendar Terms. The term/week picker reads one record per
      // term, so create Term 1-3 individually instead of a single year record.
      const termsWithDates = calendar.terms.filter((entry) => entry.start && entry.end);
      if (termsWithDates.length > 0) {
        for (const [index, entry] of termsWithDates.entries()) {
          await pb.collection('st_academic_calendar').create({
            school_id: currentSchool.id,
            term_number: index + 1,
            term_name: entry.name,
            start_date: new Date(entry.start).toISOString(),
            end_date: new Date(entry.end).toISOString(),
            holidays: []
          }, { $autoCancel: false });
        }
      }

      // 4. Copy the bundled Uganda NCDC syllabus into the school's own
      // st_topics so it can be customised later.
      if (curriculumType === 'pre_loaded') {
        const imported = await importBundledCurriculum({ schoolId: currentSchool.id });
        if (imported.created > 0) {
          toast.success(`Imported ${imported.created} curriculum topics.`);
        }
      }

      // Refresh context to apply new colors
      await setCurrentSchool(currentSchool.id);
      
      toast.success('School configuration saved successfully!');
      navigate('/dashboard');
    } catch (err) {
      console.error('Setup error:', err);
      toast.error('Failed to save configuration. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-between mb-8 overflow-x-auto pb-4">
      {['Branding', 'Classes', 'Subjects', 'Calendar', 'Timetable', 'Curriculum'].map((title, i) => (
        <div key={i} className="flex flex-col items-center gap-2 min-w-[80px] relative">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm z-10 transition-colors ${
            step > i + 1 ? 'bg-primary text-primary-foreground' : step === i + 1 ? 'bg-primary ring-4 ring-primary/20 text-primary-foreground' : 'bg-muted text-muted-foreground border-2 border-border'
          }`}>
            {step > i + 1 ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
          </div>
          <div className={`text-xs font-medium text-center ${step === i + 1 ? 'text-foreground' : 'text-muted-foreground'}`}>{title}</div>
          {i < totalSteps - 1 && (
            <div className={`absolute top-4 left-[50%] w-full h-0.5 -z-0 ${step > i + 1 ? 'bg-primary' : 'bg-border'}`} style={{ width: 'calc(100% + 40px)' }} />
          )}
        </div>
      ))}
    </div>
  );

  return (
    <>
      <Helmet><title>Setup Wizard - SyllaTrack</title></Helmet>
      
      <div className="min-h-screen bg-background flex flex-col py-10 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto w-full space-y-8">
          
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Configure Environment</h1>
            <p className="text-muted-foreground mt-2">Tailor the platform to match your institution's structure.</p>
          </div>

          {renderStepIndicator()}

          <Card className="shadow-lg border-border bg-card overflow-hidden">
            <CardHeader className="bg-muted/10 border-b border-border pb-4">
              <CardTitle>
                {step === 1 && 'School Identity'}
                {step === 2 && 'Class Hierarchy'}
                {step === 3 && 'Subject Catalog'}
                {step === 4 && 'Academic Calendar'}
                {step === 5 && 'Daily Timetable'}
                {step === 6 && 'Curriculum Base'}
              </CardTitle>
              <CardDescription>
                {step === 1 && 'Define your brand colors and motto.'}
                {step === 2 && 'List all active classes or grades.'}
                {step === 3 && 'Add the subjects taught at your school.'}
                {step === 4 && 'Set the term dates for the current year.'}
                {step === 5 && 'Configure operational hours and periods.'}
                {step === 6 && 'Select the foundational syllabus.'}
              </CardDescription>
            </CardHeader>
            
            <CardContent className="p-6 sm:p-8 min-h-[350px]">
              {/* STEP 1 */}
              {step === 1 && (
                <div className="space-y-6 max-w-lg mx-auto">
                  <div className="space-y-2">
                    <Label>School Name</Label>
                    <Input value={brandData.name} onChange={e => setBrandData({...brandData, name: e.target.value})} className="bg-background" />
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label>Primary Color</Label>
                      <div className="flex gap-2 items-center">
                        <Input type="color" value={brandData.primary_color} onChange={e => setBrandData({...brandData, primary_color: e.target.value})} className="w-12 h-10 p-1 cursor-pointer bg-background" />
                        <Input value={brandData.primary_color} readOnly className="bg-muted text-muted-foreground font-mono text-sm" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Secondary Color</Label>
                      <div className="flex gap-2 items-center">
                        <Input type="color" value={brandData.secondary_color} onChange={e => setBrandData({...brandData, secondary_color: e.target.value})} className="w-12 h-10 p-1 cursor-pointer bg-background" />
                        <Input value={brandData.secondary_color} readOnly className="bg-muted text-muted-foreground font-mono text-sm" />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>School Motto (Optional)</Label>
                    <Textarea value={brandData.motto} onChange={e => setBrandData({...brandData, motto: e.target.value})} placeholder="e.g. Education for a brighter future" className="bg-background" />
                  </div>
                </div>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <div className="space-y-6 max-w-lg mx-auto">
                  <div className="flex gap-2">
                    <Input value={newClass} onChange={e => setNewClass(e.target.value)} placeholder="e.g. Grade 1" className="bg-background" onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), newClass.trim() && (setClasses([...classes, newClass.trim()]), setNewClass('')))} />
                    <Button type="button" onClick={() => { if(newClass.trim()) { setClasses([...classes, newClass.trim()]); setNewClass(''); } }}>Add</Button>
                  </div>
                  <div className="border border-border rounded-lg divide-y divide-border bg-background">
                    {classes.map((c, i) => (
                      <div key={i} className="flex justify-between items-center p-3 text-sm">
                        <span className="font-medium">{c}</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:bg-destructive/10" onClick={() => setClasses(classes.filter((_, idx) => idx !== i))}><X className="w-4 h-4" /></Button>
                      </div>
                    ))}
                    {classes.length === 0 && <div className="p-4 text-center text-muted-foreground text-sm">No classes added yet.</div>}
                  </div>
                </div>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <div className="space-y-6 max-w-lg mx-auto">
                  <div className="flex gap-2">
                    <Input value={newSubject.name} onChange={e => setNewSubject({...newSubject, name: e.target.value})} placeholder="Subject Name" className="bg-background flex-1" />
                    <Input value={newSubject.code} onChange={e => setNewSubject({...newSubject, code: e.target.value})} placeholder="Code" className="bg-background w-24" />
                    <Button type="button" onClick={() => { if(newSubject.name.trim()) { setSubjects([...subjects, newSubject]); setNewSubject({name:'', code:''}); } }}>Add</Button>
                  </div>
                  <div className="border border-border rounded-lg divide-y divide-border bg-background max-h-[250px] overflow-y-auto">
                    {subjects.map((s, i) => (
                      <div key={i} className="flex justify-between items-center p-3 text-sm">
                        <div>
                          <span className="font-medium text-foreground mr-2">{s.name}</span>
                          {s.code && <span className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{s.code}</span>}
                        </div>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:bg-destructive/10" onClick={() => setSubjects(subjects.filter((_, idx) => idx !== i))}><X className="w-4 h-4" /></Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 4 */}
              {step === 4 && (
                <div className="space-y-6 max-w-2xl mx-auto">
                  <div className="grid grid-cols-2 gap-4 pb-4 border-b border-border">
                    <div className="space-y-2">
                      <Label>Academic Year Start</Label>
                      <Input type="date" value={calendar.academic_year_start} onChange={e => setCalendar({...calendar, academic_year_start: e.target.value})} className="bg-background" />
                    </div>
                    <div className="space-y-2">
                      <Label>Academic Year End</Label>
                      <Input type="date" value={calendar.academic_year_end} onChange={e => setCalendar({...calendar, academic_year_end: e.target.value})} className="bg-background" />
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <Label className="text-muted-foreground">Term Breakdown</Label>
                    {calendar.terms.map((term, i) => (
                      <div key={i} className="grid grid-cols-12 gap-3 items-center">
                        <Input value={term.name} onChange={e => { const newTerms = [...calendar.terms]; newTerms[i].name = e.target.value; setCalendar({...calendar, terms: newTerms}); }} className="col-span-4 bg-background" />
                        <Input type="date" value={term.start} onChange={e => { const newTerms = [...calendar.terms]; newTerms[i].start = e.target.value; setCalendar({...calendar, terms: newTerms}); }} className="col-span-4 bg-background text-xs" />
                        <Input type="date" value={term.end} onChange={e => { const newTerms = [...calendar.terms]; newTerms[i].end = e.target.value; setCalendar({...calendar, terms: newTerms}); }} className="col-span-4 bg-background text-xs" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 5 */}
              {step === 5 && (
                <div className="space-y-6 max-w-lg mx-auto">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label>Periods Per Day</Label>
                      <Input type="number" min="1" max="15" value={timetable.periods_per_day} onChange={e => setTimetable({...timetable, periods_per_day: parseInt(e.target.value)})} className="bg-background" />
                    </div>
                    <div className="space-y-2">
                      <Label>Period Duration (mins)</Label>
                      <Input type="number" min="15" max="120" step="5" value={timetable.period_duration_mins} onChange={e => setTimetable({...timetable, period_duration_mins: parseInt(e.target.value)})} className="bg-background" />
                    </div>
                    <div className="space-y-2">
                      <Label>School Start Time</Label>
                      <Input type="time" value={timetable.school_start} onChange={e => setTimetable({...timetable, school_start: e.target.value})} className="bg-background" />
                    </div>
                    <div className="space-y-2">
                      <Label>School End Time</Label>
                      <Input type="time" value={timetable.school_end} onChange={e => setTimetable({...timetable, school_end: e.target.value})} className="bg-background" />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 6 */}
              {step === 6 && (
                <div className="space-y-6 max-w-xl mx-auto">
                  <RadioGroup value={curriculumType} onValueChange={setCurriculumType} className="space-y-4">
                    <div className={`flex items-start space-x-3 p-4 rounded-xl border ${curriculumType === 'pre_loaded' ? 'bg-primary/5 border-primary shadow-sm' : 'border-border bg-background'}`}>
                      <RadioGroupItem value="pre_loaded" id="r1" className="mt-1" />
                      <div>
                        <Label htmlFor="r1" className="text-base font-bold cursor-pointer">Use Pre-loaded National Curriculum</Label>
                        <p className="text-sm text-muted-foreground mt-1">Start immediately with the standardized Uganda Primary Curriculum (P4-P7) completely pre-configured.</p>
                      </div>
                    </div>
                    <div className={`flex items-start space-x-3 p-4 rounded-xl border ${curriculumType === 'upload' ? 'bg-primary/5 border-primary shadow-sm' : 'border-border bg-background'}`}>
                      <RadioGroupItem value="upload" id="r2" className="mt-1" />
                      <div className="w-full">
                        <Label htmlFor="r2" className="text-base font-bold cursor-pointer">Upload Custom Curriculum File</Label>
                        <p className="text-sm text-muted-foreground mt-1 mb-3">Import your own syllabus structure using our standardized Excel/CSV template.</p>
                        {curriculumType === 'upload' && (
                          <div className="flex items-center gap-2">
                            <Input type="file" accept=".csv,.xlsx" className="bg-background" />
                            <Button variant="secondary" size="icon"><Upload className="w-4 h-4" /></Button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className={`flex items-start space-x-3 p-4 rounded-xl border ${curriculumType === 'manual' ? 'bg-primary/5 border-primary shadow-sm' : 'border-border bg-background'}`}>
                      <RadioGroupItem value="manual" id="r3" className="mt-1" />
                      <div>
                        <Label htmlFor="r3" className="text-base font-bold cursor-pointer">Start Empty & Build Manually</Label>
                        <p className="text-sm text-muted-foreground mt-1">Create topics and subtopics manually from the admin dashboard later.</p>
                      </div>
                    </div>
                  </RadioGroup>
                </div>
              )}
            </CardContent>
            
            <div className="p-4 sm:p-6 bg-muted/20 border-t border-border flex justify-between items-center">
              <Button variant="outline" onClick={() => setStep(step - 1)} disabled={step === 1 || loading} className="bg-background">
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Button>
              <Button onClick={handleNext} disabled={loading} className="bg-primary text-primary-foreground px-8">
                {step === totalSteps ? (loading ? 'Configuring...' : 'Finish & Launch') : 'Continue'} 
                {step < totalSteps && <ArrowRight className="w-4 h-4 ml-2" />}
              </Button>
            </div>
          </Card>
          
        </div>
      </div>
    </>
  );
};

export default SchoolSetupWizard;