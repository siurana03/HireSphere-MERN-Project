import { useEffect, useState } from 'react';
import { Users, Building2, Briefcase, FileText, Flag, CalendarCheck2 } from 'lucide-react';
import StatCard from '../../components/common/StatCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api, { extractErrorMessage } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function AdminOverview() {
  const toast = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/analytics')
      .then((res) => setAnalytics(res.data.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading platform analytics..." />;

  const totals = analytics?.totals || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Analytics</h1>
        <p className="text-sm text-slate-500">
          System-wide metrics aggregated across users, companies, jobs, and applications
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Total Users" value={totals.totalUsers || 0} icon={Users} accent="indigo" />
        <StatCard
          title="Registered Companies"
          value={totals.totalCompanies || 0}
          icon={Building2}
          accent="sky"
        />
        <StatCard title="Job Postings" value={totals.totalJobs || 0} icon={Briefcase} accent="emerald" />
        <StatCard
          title="Total Applications"
          value={totals.totalApplications || 0}
          icon={FileText}
          accent="purple"
        />
        <StatCard
          title="Interviews Conducted"
          value={totals.totalInterviews || 0}
          icon={CalendarCheck2}
          accent="amber"
        />
        <StatCard
          title="Pending Reports"
          value={totals.pendingReports || 0}
          icon={Flag}
          accent="rose"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-3">Users by Role</h2>
          <div className="space-y-2 text-sm">
            {Object.entries(analytics?.usersByRole || {}).map(([role, count]) => (
              <div key={role} className="flex justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                <span className="font-medium capitalize text-slate-700">{role}</span>
                <span className="font-bold text-slate-900">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-3">Company Verification Status</h2>
          <div className="space-y-2 text-sm">
            {Object.entries(analytics?.companiesByStatus || {}).map(([status, count]) => (
              <div key={status} className="flex justify-between rounded-xl bg-slate-50 px-4 py-2.5">
                <span className="font-medium capitalize text-slate-700">{status}</span>
                <span className="font-bold text-slate-900">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
