import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings2, Building, Building2, Layers, BookOpen, Calendar as CalendarIcon, Clock, Network, Save, DatabaseBackup, Scale } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import pb from '@/lib/pocketbaseClient';
import apiServerClient from '@/lib/apiServerClient';
import { Link } from 'react-router-dom';
import CalendarEditor from '@/components/CalendarEditor';
import AcademicYearManager from '@/components/AcademicYearManager';
import ClassTeacherPanel from '@/components/ClassTeacherPanel';
import AssessmentWeightsPanel from '@/components/AssessmentWeightsPanel';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const SchoolSettingsPage = () => {
  const { currentSchool, setCurrentSchool } = useAuth();
  const [loading, setLoading] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [brandData, setBrandData] = useState({
    name: '', primary_color: '', secondary_color: '', motto: ''
  });
  const [timetableStats, setTimetableStats] = useState({ total: 0, filled: 0, classes: 0, settings: null });
  const [institutionData, setInstitutionData] = useState({
    emis_number: '',
    uneb_centre_number: '',
    ownership: '',
    school_level: '',
    phone: '',
    address: '',
    gps_latitude: '',
    gps_longitude: '',
    founded_year: '',
  });

  useEffect(() => {
    if (currentSchool) {
      setBrandData({
        name: currentSchool.name || '',
        primary_color: currentSchool.primary_color || '#3B82F6',
        secondary_color: currentSchool.secondary_color || '#0F172A',
        motto: currentSchool.motto || ''
      });
      setInstitutionData({
        emis_number: currentSchool.emis_number || '',
        uneb_centre_number: currentSchool.uneb_centre_number || '',
        ownership: currentSchool.ownership || '',
        school_level: currentSchool.school_level || '',
        phone: currentSchool.phone || '',
        address: currentSchool.address || '',
        gps_latitude: currentSchool.gps_latitude ? String(currentSchool.gps_latitude) : '',
        gps_longitude: currentSchool.gps_longitude ? String(currentSchool.gps_longitude) : '',
        founded_year: currentSchool.founded_year ? String(currentSchool.founded_year) : '',
      });
    }
  }, [currentSchool]);

  useEffect(() => {
    if (!currentSchool?.id) return;

    const loadTimetableStats = async () => {
      try {
        const [slots, settings] = await Promise.all([
          pb.collection('st_timetable').getFullList({
            filter: pb.filter('school_id = {:schoolId}', { schoolId: currentSchool.id }),
            fields: 'id,class,subject',
            $autoCancel: false,
          }),
          pb.collection('st_school_settings').getFullList({
            filter: pb.filter('school_id = {:schoolId}', { schoolId: currentSchool.id }),
            $autoCancel: false,
          }),
        ]);

        setTimetableStats({
          total: slots.length,
          filled: slots.filter((slot) => slot.subject).length,
          classes: new Set(slots.map((slot) => slot.class)).size,
          settings: settings[0] || null,
        });
      } catch (error) {
        console.error('Failed to load timetable summary:', error);
      }
    };

    loadTimetableStats();
  }, [currentSchool]);

  const getErrorMessage = (error) => {
    if (!error) return 'An unknown error occurred';
    if (typeof error === 'string') return error;
    if (error.message) return error.message;
    if (error.response?.message) return error.response.message;
    if (error.response?.data?.message) return error.response.data.message;
    return String(error);
  };

  const handleSaveBranding = async () => {
    setLoading(true);
    try {
      await pb.collection('st_schools').update(currentSchool.id, brandData, { $autoCancel: false });
      await setCurrentSchool(currentSchool.id);
      toast.success('School branding updated successfully');
    } catch (err) {
      const errorMsg = getErrorMessage(err);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveInstitution = async () => {
    setLoading(true);
    try {
      await pb.collection('st_schools').update(
        currentSchool.id,
        {
          emis_number: institutionData.emis_number,
          uneb_centre_number: institutionData.uneb_centre_number,
          ownership: institutionData.ownership,
          school_level: institutionData.school_level,
          phone: institutionData.phone,
          address: institutionData.address,
          gps_latitude: institutionData.gps_latitude === '' ? null : Number(institutionData.gps_latitude),
          gps_longitude: institutionData.gps_longitude === '' ? null : Number(institutionData.gps_longitude),
          founded_year: institutionData.founded_year === '' ? null : Number(institutionData.founded_year),
        },
        { $autoCancel: false }
      );
      await setCurrentSchool(currentSchool.id);
      toast.success('Institution profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleLegacyMigration = async () => {
    if (!confirm('Are you sure you want to trigger the legacy data migration? This will assign the default Sankara school to all existing orphaned records.')) return;
    
    setMigrating(true);
    try {
      const response = await apiServerClient.fetch('/migrate-legacy-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await response.json();
      
      if (data.success) {
        const counts = data.data?.migratedRecords || data.migratedRecords || {};
        const logCount = counts.lesson_logs || 0;
        const hwCount = counts.homework || 0;
        const assessCount = counts.assessments || 0;
        toast.success(`Migration completed! Updated ${logCount} logs, ${hwCount} homework, ${assessCount} assessments.`);
      } else {
        const errorMsg = getErrorMessage(data.error);
        toast.error(errorMsg);
      }
    } catch (err) {
      const errorMsg = getErrorMessage(err);
      console.error('Migration error:', err);
      toast.error(errorMsg);
    } finally {
      setMigrating(false);
    }
  };

  return (
    <>
      <Helmet><title>School Settings - SyllaTrack</title></Helmet>

      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
              
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-foreground tracking-tight flex items-center gap-3 mb-2">
                    <Settings2 className="w-8 h-8 text-school-primary" />
                    Administration Console
                  </h1>
                  <p className="text-muted-foreground text-balance">Manage configuration for {currentSchool?.name}.</p>
                </div>
                <Button variant="outline" onClick={handleLegacyMigration} disabled={migrating}>
                  <DatabaseBackup className="w-4 h-4 mr-2 text-school-primary" />
                  {migrating ? 'Migrating Data...' : 'Run Legacy Data Migration'}
                </Button>
              </div>

              <Tabs defaultValue="branding" className="w-full">
                <TabsList className="bg-muted/30 border border-border p-1 mb-6 flex-wrap h-auto gap-1 justify-start">
                  <TabsTrigger value="branding" className="data-[state=active]:bg-card data-[state=active]:shadow-sm"><Building className="w-4 h-4 mr-2" /> Branding</TabsTrigger>
                  <TabsTrigger value="institution" className="data-[state=active]:bg-card data-[state=active]:shadow-sm"><Building2 className="w-4 h-4 mr-2" /> Institution</TabsTrigger>
                  <TabsTrigger value="classes" className="data-[state=active]:bg-card data-[state=active]:shadow-sm"><Layers className="w-4 h-4 mr-2" /> Classes</TabsTrigger>
                  <TabsTrigger value="subjects" className="data-[state=active]:bg-card data-[state=active]:shadow-sm"><BookOpen className="w-4 h-4 mr-2" /> Subjects</TabsTrigger>
                  <TabsTrigger value="calendar" className="data-[state=active]:bg-card data-[state=active]:shadow-sm"><CalendarIcon className="w-4 h-4 mr-2" /> Calendar</TabsTrigger>
                  <TabsTrigger value="timetable" className="data-[state=active]:bg-card data-[state=active]:shadow-sm"><Clock className="w-4 h-4 mr-2" /> Timetable</TabsTrigger>
                  <TabsTrigger value="assessment" className="data-[state=active]:bg-card data-[state=active]:shadow-sm"><Scale className="w-4 h-4 mr-2" /> Assessment</TabsTrigger>
                  <TabsTrigger value="curriculum" className="data-[state=active]:bg-card data-[state=active]:shadow-sm"><Network className="w-4 h-4 mr-2" /> Curriculum</TabsTrigger>
                </TabsList>
                
                <div className="mt-6">
                  <TabsContent value="institution" className="m-0 focus-visible:outline-none">
                    <Card className="bg-card border-border shadow-sm">
                      <CardHeader className="border-b border-border bg-muted/10 pb-4">
                        <CardTitle className="flex items-center gap-2">
                          <Building2 className="w-5 h-5 text-primary" />
                          Institution Profile
                        </CardTitle>
                        <CardDescription>
                          Official school identifiers used for reporting and exports. These mirror
                          the institution particulars an EMIS return expects, while staying optional.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="emis_number">EMIS Number</Label>
                            <Input
                              id="emis_number"
                              value={institutionData.emis_number}
                              onChange={(event) => setInstitutionData({ ...institutionData, emis_number: event.target.value })}
                              className="bg-background font-mono"
                              placeholder="e.g. 12345"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="uneb_centre_number">UNEB Centre Number</Label>
                            <Input
                              id="uneb_centre_number"
                              value={institutionData.uneb_centre_number}
                              onChange={(event) => setInstitutionData({ ...institutionData, uneb_centre_number: event.target.value })}
                              className="bg-background font-mono"
                              placeholder="e.g. U0123"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label>Ownership</Label>
                            <Select
                              value={institutionData.ownership || 'unset'}
                              onValueChange={(value) => setInstitutionData({ ...institutionData, ownership: value === 'unset' ? '' : value })}
                            >
                              <SelectTrigger className="bg-background"><SelectValue placeholder="Select ownership" /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="unset">Not set</SelectItem>
                                {['Government', 'Government-aided', 'Private', 'Community'].map((option) => (
                                  <SelectItem key={option} value={option}>{option}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>School Level</Label>
                            <Select
                              value={institutionData.school_level || 'unset'}
                              onValueChange={(value) => setInstitutionData({ ...institutionData, school_level: value === 'unset' ? '' : value })}
                            >
                              <SelectTrigger className="bg-background"><SelectValue placeholder="Select level" /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="unset">Not set</SelectItem>
                                {['Primary', 'Secondary', 'Combined'].map((option) => (
                                  <SelectItem key={option} value={option}>{option}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="phone">Phone</Label>
                            <Input
                              id="phone"
                              value={institutionData.phone}
                              onChange={(event) => setInstitutionData({ ...institutionData, phone: event.target.value })}
                              className="bg-background"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="founded_year">Founded year</Label>
                            <Input
                              id="founded_year"
                              type="number"
                              min="1900"
                              max="2100"
                              value={institutionData.founded_year}
                              onChange={(event) => setInstitutionData({ ...institutionData, founded_year: event.target.value })}
                              className="bg-background"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="address">Address</Label>
                            <Input
                              id="address"
                              value={institutionData.address}
                              onChange={(event) => setInstitutionData({ ...institutionData, address: event.target.value })}
                              className="bg-background"
                              placeholder="e.g. Plot 12, Kampala Road"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="gps_latitude">GPS latitude</Label>
                            <Input
                              id="gps_latitude"
                              type="number"
                              step="0.000001"
                              value={institutionData.gps_latitude}
                              onChange={(event) => setInstitutionData({ ...institutionData, gps_latitude: event.target.value })}
                              className="bg-background font-mono"
                              placeholder="0.347600"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="gps_longitude">GPS longitude</Label>
                            <Input
                              id="gps_longitude"
                              type="number"
                              step="0.000001"
                              value={institutionData.gps_longitude}
                              onChange={(event) => setInstitutionData({ ...institutionData, gps_longitude: event.target.value })}
                              className="bg-background font-mono"
                              placeholder="32.582500"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <Button onClick={handleSaveInstitution} disabled={loading}>
                            <Save className="w-4 h-4 mr-2" /> Save institution profile
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Branding Tab */}
                  <TabsContent value="branding" className="m-0 focus-visible:outline-none">
                    <Card className="bg-card border-border shadow-sm">
                      <CardHeader className="border-b border-border bg-muted/10 pb-4">
                        <CardTitle>Brand Identity</CardTitle>
                        <CardDescription>Visual identity used across the platform and exported reports.</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-6 max-w-2xl">
                        <div className="space-y-2">
                          <Label>School Name</Label>
                          <Input value={brandData.name} onChange={e => setBrandData({...brandData, name: e.target.value})} className="bg-background" />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label>Primary Brand Color</Label>
                            <div className="flex gap-2 items-center p-1 border border-border rounded-md bg-background">
                              <Input type="color" value={brandData.primary_color} onChange={e => setBrandData({...brandData, primary_color: e.target.value})} className="w-10 h-10 p-0 border-0 cursor-pointer" />
                              <span className="font-mono text-sm text-muted-foreground px-2">{brandData.primary_color}</span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label>Secondary/Dark Color</Label>
                            <div className="flex gap-2 items-center p-1 border border-border rounded-md bg-background">
                              <Input type="color" value={brandData.secondary_color} onChange={e => setBrandData({...brandData, secondary_color: e.target.value})} className="w-10 h-10 p-0 border-0 cursor-pointer" />
                              <span className="font-mono text-sm text-muted-foreground px-2">{brandData.secondary_color}</span>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Official Motto</Label>
                          <Input value={brandData.motto} onChange={e => setBrandData({...brandData, motto: e.target.value})} className="bg-background" placeholder="e.g. Excellence in all we do" />
                        </div>
                        <div className="pt-4 border-t border-border">
                          <Button onClick={handleSaveBranding} disabled={loading} className="bg-school-primary hover:opacity-90 text-primary-foreground">
                            <Save className="w-4 h-4 mr-2" /> {loading ? 'Saving...' : 'Save Changes'}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  
                  {/* Placeholders for other tabs to meet requirements within limits */}
                  <TabsContent value="classes" className="m-0 focus-visible:outline-none">
                    <ClassTeacherPanel />
                  </TabsContent>
                  <TabsContent value="subjects" className="m-0 focus-visible:outline-none">
                     <Card className="bg-card border-border shadow-sm">
                      <CardHeader><CardTitle>Subject Catalog</CardTitle></CardHeader>
                      <CardContent className="h-48 flex items-center justify-center bg-muted/10 border-t border-border"><p className="text-muted-foreground">Subject configuration panel</p></CardContent>
                    </Card>
                  </TabsContent>
                  <TabsContent value="calendar" className="m-0 focus-visible:outline-none space-y-6">
                    <AcademicYearManager />
                    <CalendarEditor />
                  </TabsContent>
                  <TabsContent value="assessment" className="m-0 focus-visible:outline-none">
                    <AssessmentWeightsPanel />
                  </TabsContent>
                  <TabsContent value="timetable" className="m-0 focus-visible:outline-none">
                    <Card className="bg-card border-border shadow-sm">
                      <CardHeader className="border-b border-border bg-muted/10 pb-4">
                        <CardTitle className="flex items-center gap-2">
                          <Clock className="w-5 h-5 text-primary" />
                          Weekly Timetable
                        </CardTitle>
                        <CardDescription>
                          The timetable decides how many periods each class and subject gets per week,
                          which the pacing and alert calculations use.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="rounded-lg border border-border bg-background p-4">
                            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Scheduled slots</p>
                            <p className="text-2xl font-bold text-foreground">{timetableStats.filled}</p>
                            <p className="text-xs text-muted-foreground">of {timetableStats.total} across {timetableStats.classes} classes</p>
                          </div>
                          <div className="rounded-lg border border-border bg-background p-4">
                            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Periods per day</p>
                            <p className="text-2xl font-bold text-foreground">{timetableStats.settings?.periods_per_day ?? '—'}</p>
                            <p className="text-xs text-muted-foreground">{timetableStats.settings?.period_duration_mins ?? '—'} minutes each</p>
                          </div>
                          <div className="rounded-lg border border-border bg-background p-4">
                            <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">School hours</p>
                            <p className="text-2xl font-bold text-foreground">{timetableStats.settings?.school_hours_start || '—'}–{timetableStats.settings?.school_hours_end || '—'}</p>
                            <p className="text-xs text-muted-foreground">{(timetableStats.settings?.school_days || []).join(', ') || '—'}</p>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg border border-dashed border-border bg-muted/10">
                          <div>
                            <p className="font-medium text-foreground">Plan the week</p>
                            <p className="text-sm text-muted-foreground">
                              Assign subjects to each period per class. Teachers see it read-only.
                            </p>
                          </div>
                          <Button asChild>
                            <Link to="/timetable"><Clock className="w-4 h-4 mr-2" /> Open timetable planner</Link>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  <TabsContent value="curriculum" className="m-0 focus-visible:outline-none">
                     <Card className="bg-card border-border shadow-sm">
                      <CardHeader><CardTitle>Curriculum Management</CardTitle></CardHeader>
                      <CardContent className="h-48 flex items-center justify-center bg-muted/10 border-t border-border"><p className="text-muted-foreground">Curriculum import and switching panel</p></CardContent>
                    </Card>
                  </TabsContent>

                </div>
              </Tabs>

            </div>
          </main>
        </div>
      </div>
    </>
  );
};

export default SchoolSettingsPage;