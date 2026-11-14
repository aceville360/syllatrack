import React from 'react';
import { Route, Routes, BrowserRouter as Router, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ParentAuthProvider } from './contexts/ParentAuthContext';
import ParentProtectedRoute from './components/ParentProtectedRoute.jsx';
import { AcademicProvider } from './contexts/AcademicContext';
import { Toaster } from '@/components/ui/sonner';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import HomePage from './pages/HomePage.jsx';
import SchoolSignupPage from './pages/SchoolSignupPage.jsx';
import SchoolSetupWizard from './pages/SchoolSetupWizard.jsx';
import SchoolSettingsPage from './pages/SchoolSettingsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';
import StaffPage from './pages/StaffPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';
import MasteryPage from './pages/MasteryPage.jsx';
import ReportCardsPage from './pages/ReportCardsPage.jsx';
import PortalReportCardPage from './pages/PortalReportCardPage.jsx';
import BatchReportCardsPage from './pages/BatchReportCardsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import CurriculumOverviewPage from './pages/CurriculumOverviewPage.jsx';
import LessonLogPage from './pages/LessonLogPage.jsx';
import ModuleAssessmentsPage from './pages/ModuleAssessmentsPage.jsx';
import HomeworkTrackerPage from './pages/HomeworkTrackerPage.jsx';
import AlertsPage from './pages/AlertsPage.jsx';
import StudentsPage from './pages/StudentsPage.jsx';
import StudentProfilePage from './pages/StudentProfilePage.jsx';
import TimetablePage from './pages/TimetablePage.jsx';
import AttendancePage from './pages/AttendancePage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import NotificationCenter from './pages/NotificationCenter.jsx';
import ParentLinksPage from './pages/ParentLinksPage.jsx';
import AnnouncementsPage from './pages/AnnouncementsPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import ParentLoginPage from './pages/parent/ParentLoginPage.jsx';
import ParentRegisterPage from './pages/parent/ParentRegisterPage.jsx';
import ParentVerifyPage from './pages/parent/ParentVerifyPage.jsx';
import ParentForgotPasswordPage from './pages/parent/ParentForgotPasswordPage.jsx';
import ParentResetPasswordPage from './pages/parent/ParentResetPasswordPage.jsx';
import ParentPortalPage from './pages/parent/ParentPortalPage.jsx';
import PrivacyPolicyPage from './pages/legal/PrivacyPolicyPage.jsx';
import TermsPage from './pages/legal/TermsPage.jsx';
import DataProcessingPage from './pages/legal/DataProcessingPage.jsx';

const RootRoute = () => {
  const { isAuthenticated, currentUser } = useAuth();
  if (isAuthenticated) {
    if (currentUser?.role === 'director' || currentUser?.role === 'hod') {
      return <Navigate to="/dashboard" replace />;
    }
    return <Navigate to="/lesson-log" replace />;
  }
  return <HomePage />;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <AcademicProvider>
          <ParentAuthProvider>
          <Toaster />
          <Routes>
            <Route path="/" element={<RootRoute />} />
            <Route path="/school-signup" element={<SchoolSignupPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/parent/login" element={<ParentLoginPage />} />
            <Route path="/parent/register" element={<ParentRegisterPage />} />
            <Route path="/parent/verify" element={<ParentVerifyPage />} />
            <Route path="/parent/forgot-password" element={<ParentForgotPasswordPage />} />
            <Route path="/parent/reset-password" element={<ParentResetPasswordPage />} />
            <Route path="/parent" element={<ParentProtectedRoute><ParentPortalPage /></ParentProtectedRoute>} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/data-processing" element={<DataProcessingPage />} />
            <Route path="/portal/report-card/:token" element={<PortalReportCardPage />} />

            <Route path="/school-setup-wizard" element={<ProtectedRoute allowedRoles={['director']}><SchoolSetupWizard /></ProtectedRoute>} />
            <Route path="/school-admin" element={<ProtectedRoute allowedRoles={['director']}><SchoolSettingsPage /></ProtectedRoute>} />

            <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['director', 'hod']}><DashboardPage /></ProtectedRoute>} />
            <Route path="/curriculum-overview" element={<ProtectedRoute><CurriculumOverviewPage /></ProtectedRoute>} />
            <Route path="/lesson-log" element={<ProtectedRoute><LessonLogPage /></ProtectedRoute>} />
            <Route path="/assessments" element={<ProtectedRoute><ModuleAssessmentsPage /></ProtectedRoute>} />
            <Route path="/homework" element={<ProtectedRoute><HomeworkTrackerPage /></ProtectedRoute>} />
            <Route path="/students" element={<ProtectedRoute><StudentsPage /></ProtectedRoute>} />
            <Route path="/staff" element={<ProtectedRoute allowedRoles={['director']}><StaffPage /></ProtectedRoute>} />
            <Route path="/parent-links" element={<ProtectedRoute allowedRoles={['director', 'hod']}><ParentLinksPage /></ProtectedRoute>} />
            <Route path="/announcements" element={<ProtectedRoute allowedRoles={['director', 'hod']}><AnnouncementsPage /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute allowedRoles={['director', 'hod']}><ReportsPage /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute allowedRoles={['director', 'hod']}><AnalyticsPage /></ProtectedRoute>} />
            <Route path="/mastery" element={<ProtectedRoute><MasteryPage /></ProtectedRoute>} />
            <Route path="/report-cards" element={<ProtectedRoute allowedRoles={['director', 'hod', 'teacher']}><ReportCardsPage /></ProtectedRoute>} />
            <Route path="/report-cards/batch" element={<ProtectedRoute allowedRoles={['director', 'hod', 'teacher']}><BatchReportCardsPage /></ProtectedRoute>} />
            <Route path="/students/:id" element={<ProtectedRoute><StudentProfilePage /></ProtectedRoute>} />
            <Route path="/timetable" element={<ProtectedRoute><TimetablePage /></ProtectedRoute>} />
            <Route path="/attendance" element={<ProtectedRoute><AttendancePage /></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute><AlertsPage /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><NotificationCenter /></ProtectedRoute>} />
            <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
          </Routes>
          </ParentAuthProvider>
        </AcademicProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;