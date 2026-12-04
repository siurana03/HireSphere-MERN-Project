import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard,
  UserCircle,
  Bookmark,
  FileText,
  CalendarClock,
  Bell,
  Settings,
  Building2,
  Briefcase,
  Users,
  Flag,
} from 'lucide-react';

import { fetchCurrentUser } from './redux/slices/authSlice';
import ProtectedRoute from './components/common/ProtectedRoute';
import DashboardLayout from './components/common/DashboardLayout';

import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import JobsPage from './pages/JobsPage';
import JobDetailPage from './pages/JobDetailPage';
import CompaniesPage from './pages/CompaniesPage';
import NotificationsPage from './pages/NotificationsPage';
import AccountSettingsPage from './pages/AccountSettingsPage';

import CandidateOverview from './pages/candidate/CandidateOverview';
import CandidateProfilePage from './pages/candidate/CandidateProfilePage';
import CandidateSavedJobsPage from './pages/candidate/CandidateSavedJobsPage';
import CandidateApplicationsPage from './pages/candidate/CandidateApplicationsPage';
import CandidateInterviewsPage from './pages/candidate/CandidateInterviewsPage';

import RecruiterOverview from './pages/recruiter/RecruiterOverview';
import RecruiterCompanyPage from './pages/recruiter/RecruiterCompanyPage';
import RecruiterJobsPage from './pages/recruiter/RecruiterJobsPage';
import RecruiterApplicantsPage from './pages/recruiter/RecruiterApplicantsPage';
import RecruiterInterviewsPage from './pages/recruiter/RecruiterInterviewsPage';

import AdminOverview from './pages/admin/AdminOverview';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminCompaniesPage from './pages/admin/AdminCompaniesPage';
import AdminJobsPage from './pages/admin/AdminJobsPage';
import AdminReportsLogsPage from './pages/admin/AdminReportsLogsPage';

const CANDIDATE_NAV = [
  { to: '/candidate', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/candidate/profile', label: 'Profile & Resume', icon: UserCircle },
  { to: '/candidate/saved', label: 'Saved Jobs', icon: Bookmark },
  { to: '/candidate/applications', label: 'My Applications', icon: FileText },
  { to: '/candidate/interviews', label: 'Interviews', icon: CalendarClock },
  { to: '/candidate/notifications', label: 'Notifications', icon: Bell },
  { to: '/candidate/settings', label: 'Account Settings', icon: Settings },
];

const RECRUITER_NAV = [
  { to: '/recruiter', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
  { to: '/recruiter/jobs', label: 'Manage Jobs', icon: Briefcase },
  { to: '/recruiter/interviews', label: 'Interviews & Reviews', icon: CalendarClock },
  { to: '/recruiter/notifications', label: 'Notifications', icon: Bell },
  { to: '/recruiter/settings', label: 'Account Settings', icon: Settings },
];

const ADMIN_NAV = [
  { to: '/admin', label: 'Platform Analytics', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Manage Users', icon: Users },
  { to: '/admin/companies', label: 'Verify Companies', icon: Building2 },
  { to: '/admin/jobs', label: 'Moderate Jobs', icon: Briefcase },
  { to: '/admin/reports', label: 'Reports & Logs', icon: Flag },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/settings', label: 'Account Settings', icon: Settings },
];

export default function App() {
  const dispatch = useDispatch();
  const { token } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch, token]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/companies" element={<CompaniesPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

        {/* Candidate Protected Nested Routes */}
        <Route element={<ProtectedRoute allowedRoles={['candidate']} />}>
          <Route
            path="/candidate"
            element={<DashboardLayout title="Candidate Portal" navItems={CANDIDATE_NAV} />}
          >
            <Route index element={<CandidateOverview />} />
            <Route path="profile" element={<CandidateProfilePage />} />
            <Route path="saved" element={<CandidateSavedJobsPage />} />
            <Route path="applications" element={<CandidateApplicationsPage />} />
            <Route path="interviews" element={<CandidateInterviewsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<AccountSettingsPage />} />
          </Route>
        </Route>

        {/* Recruiter Protected Nested Routes */}
        <Route element={<ProtectedRoute allowedRoles={['recruiter']} />}>
          <Route
            path="/recruiter"
            element={<DashboardLayout title="Recruiter ATS" navItems={RECRUITER_NAV} />}
          >
            <Route index element={<RecruiterOverview />} />
            <Route path="company" element={<RecruiterCompanyPage />} />
            <Route path="jobs" element={<RecruiterJobsPage />} />
            <Route path="jobs/:jobId/applicants" element={<RecruiterApplicantsPage />} />
            <Route path="interviews" element={<RecruiterInterviewsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<AccountSettingsPage />} />
          </Route>
        </Route>

        {/* Admin Protected Nested Routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route
            path="/admin"
            element={<DashboardLayout title="Admin Console" navItems={ADMIN_NAV} />}
          >
            <Route index element={<AdminOverview />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="companies" element={<AdminCompaniesPage />} />
            <Route path="jobs" element={<AdminJobsPage />} />
            <Route path="reports" element={<AdminReportsLogsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<AccountSettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
