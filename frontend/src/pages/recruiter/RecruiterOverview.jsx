import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Users,
  CalendarClock,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DataTable from '../../components/common/DataTable';
import api, { extractErrorMessage } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function RecruiterOverview() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/recruiter')
      .then((res) => setData(res.data.data))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading recruitment analytics..." />;

  const summary = data?.summary || {};
  const stageCounts = data?.stageCounts || {};
  const company = data?.company;

  const jobColumns = [
    {
      key: 'title',
      label: 'Job Title',
      render: (row) => (
        <Link
          to={`/recruiter/jobs/${row.jobId}/applicants`}
          className="font-semibold text-indigo-600 hover:underline"
        >
          {row.title}
        </Link>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    { key: 'totalApplications', label: 'Applications' },
    { key: 'shortlisted', label: 'Shortlisted' },
    { key: 'selected', label: 'Selected' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Recruiter Overview</h1>
          <p className="text-sm text-slate-500">
            Live hiring pipeline metrics powered by MongoDB aggregations
          </p>
        </div>
        <Link
          to="/recruiter/jobs"
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Manage Job Postings
        </Link>
      </div>

      {/* Company Verification Notice */}
      {!company ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>You haven&apos;t registered your company profile yet. Register it to start posting jobs.</span>
          </div>
          <Link
            to="/recruiter/company"
            className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            Register Company
          </Link>
        </div>
      ) : company.verificationStatus !== 'approved' ? (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            Company <strong>{company.name}</strong> verification status:{' '}
            <strong className="capitalize">{company.verificationStatus}</strong>. Jobs posted while
            pending require administrator approval before appearing publicly.
          </span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Open Jobs"
          value={summary.activeJobs || 0}
          subtitle={`${summary.totalJobs || 0} total jobs`}
          icon={Briefcase}
          accent="indigo"
        />
        <StatCard
          title="Total Applications"
          value={summary.totalApplications || 0}
          icon={Users}
          accent="sky"
        />
        <StatCard
          title="Selection Rate"
          value={`${summary.selectionRate || 0}%`}
          subtitle={`${summary.selectedCount || 0} hired`}
          icon={TrendingUp}
          accent="emerald"
        />
        <StatCard
          title="Upcoming Interviews"
          value={summary.upcomingInterviewsCount || 0}
          icon={CalendarClock}
          accent="purple"
        />
      </div>

      {/* Pipeline Funnel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-4">Hiring Pipeline Breakdown</h2>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Object.entries(stageCounts).map(([stage, count]) => (
            <div
              key={stage}
              className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-center"
            >
              <p className="text-2xl font-extrabold text-slate-900">{count}</p>
              <p className="mt-1 text-xs font-semibold text-slate-600">{stage}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Applications Per Job Table */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Applications by Job Posting</h2>
        <DataTable
          columns={jobColumns}
          data={data?.applicationsPerJob || []}
          emptyMessage="No applications received yet."
        />
      </div>
    </div>
  );
}
