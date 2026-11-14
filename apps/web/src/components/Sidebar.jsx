import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, BookOpen, ClipboardCheck, FileText, Bell, Menu, X, Settings, Network, Users, Clock, CalendarCheck, UsersRound, BarChart3, Flame, Megaphone, Link2, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import AcademicPeriodPicker from '@/components/AcademicPeriodPicker';
import VerifyEmailBanner from '@/components/VerifyEmailBanner';

const Sidebar = () => {
  const location = useLocation();
  const { currentUser, currentSchool } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['director', 'hod'] },
    { path: '/students', label: 'Students', icon: Users, roles: ['director', 'hod', 'teacher'] },
    { path: '/staff', label: 'Staff', icon: UsersRound, roles: ['director'] },
    { path: '/parent-links', label: 'Parent Links', icon: Link2, roles: ['director', 'hod'] },
    { path: '/announcements', label: 'Announcements', icon: Megaphone, roles: ['director', 'hod'] },
    { path: '/curriculum-overview', label: 'Curriculum Hub', icon: Network, roles: ['director', 'hod', 'teacher'] },
    { path: '/reports', label: 'Reports', icon: BarChart3, roles: ['director', 'hod'] },
    { path: '/analytics', label: 'Analytics', icon: Activity, roles: ['director', 'hod'] },
    { path: '/mastery', label: 'Mastery', icon: Flame, roles: ['director', 'hod', 'teacher'] },
    { path: '/report-cards', label: 'Report Cards', icon: FileText, roles: ['director', 'hod', 'teacher'] },
    { path: '/timetable', label: 'Timetable', icon: Clock, roles: ['director', 'hod', 'teacher'] },
    { path: '/attendance', label: 'Attendance', icon: CalendarCheck, roles: ['director', 'hod', 'teacher'] },
    { path: '/lesson-log', label: 'Lesson Log', icon: BookOpen, roles: ['director', 'hod', 'teacher'] },
    { path: '/assessments', label: 'Assessments', icon: ClipboardCheck, roles: ['director', 'hod', 'teacher'] },
    { path: '/homework', label: 'Homework', icon: FileText, roles: ['director', 'hod', 'teacher'] },
    { path: '/alerts', label: 'Alerts', icon: Bell, roles: ['director', 'hod', 'teacher'] },
    { path: '/notifications', label: 'Notifications', icon: Bell, roles: ['director', 'hod', 'teacher'] },
    { path: '/school-admin', label: 'School Settings', icon: Settings, roles: ['director'] }
  ];

  const filteredNavItems = navItems.filter(item => item.roles.includes(currentUser?.role));
  const isActive = (path) => location.pathname === path;

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 lg:hidden bg-card border border-border"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </Button>

      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-card border-r border-border transform transition-transform duration-200 ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex flex-col h-full pt-20 lg:pt-6">
          <div className="px-6 mb-8 hidden lg:block">
            <div className="flex items-center gap-3 text-xl font-bold tracking-tight text-foreground">
              <div className="w-10 h-10 rounded-xl bg-school-primary flex items-center justify-center text-primary-foreground shadow-sm">
                {currentSchool?.name?.charAt(0) || 'S'}
              </div>
              <div className="flex flex-col">
                <span className="text-base truncate w-40">{currentSchool?.name || 'SyllaTrack'}</span>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">Platform</span>
              </div>
            </div>
          </div>
          
          <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto">
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 ${
                    active ? 'bg-primary text-primary-foreground font-medium shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'text-primary-foreground' : 'opacity-70'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <VerifyEmailBanner />
          <AcademicPeriodPicker />
        </div>
      </aside>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden backdrop-blur-sm" onClick={() => setIsOpen(false)} />
      )}
    </>
  );
};

export default Sidebar;