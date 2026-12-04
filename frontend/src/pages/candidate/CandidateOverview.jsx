import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  FileText,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  ArrowRight,
  UserCheck,
} from 'lucide-react';
import StatCard from '../../components/common/StatCard';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import api from '../../api/axios';

export default function CandidateOverview() {
  const { user } = useSelector((state) => state.auth);
  const [loading, setLoading] = useState(true);
  const [completion, setCompletion] = useState(0);
  const [applications, setApplications] = useState([]);
  const [savedCount, setSavedCount] = useState(0);
  const [interviews, setInterviews] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/candidates/profile'),
      api.get('/applications/my'),
      api.get('/jobs/saved/my'),
      api.get('/interviews/my', { params: { upcoming: 'true' } }),
    ])
      .then(([profRes, appRes, savedRes, ivRes]) => {
        setCompletion(profRes.data.data.completionPercentage || 0);
        setApplications(appRes.data.data.applications || []);
        setSavedCount(savedRes.data.data.savedJobs?.length || 0);
        setInterviews(ivRes.data.data.interviews || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const shortlistedOrSelected = applications.filter((a) =>
    ['Shortlisted', 'Interview Scheduled', 'Selected'].includes(a.status)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user?.name}</h1>
          <p className="text-sm text-slate-500">
            Track your profile readiness, applications, and upcoming interviews
          </p>
        </div>
        <Link
          to="/jobs"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Browse Jobs <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Profile Completion Banner */}
      <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Profile Completion</h2>
              <p className="text-xs text-slate-500">
                Complete your skills, education, projects, and PDF resume to stand out
              </p>
            </div>
          </div>
          <span className="text-lg font-extrabold text-indigo-600">{completion}%</span>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${completion}%` }}
          />
        </div>
        {completion < 100 && (
          <Link
            to="/candidate/profile"
            className="mt-3 inline-block text-xs font-semibold text-indigo-600 hover:underline"
          >
            Update Profile &amp; Resume &rarr;
          </Link>
        )}
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Applications Sent"
          value={applications.length}
          icon={FileText}
          accent="indigo"
        />
        <StatCard
          title="Active Pipeline"
          value={shortlistedOrSelected}
          subtitle="Shortlisted / Interview / Selected"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Upcoming Interviews"
          value={interviews.length}
          icon={CalendarClock}
          accent="purple"
        />
        <StatCard
          title="Saved Jobs"
          value={savedCount}
          icon={Bookmark}
          accent="amber"
        />
      </div>

      {/* Recent Applications & Upcoming Interviews */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Applications</h2>
            <Link to="/candidate/applications" className="text-xs font-semibold text-indigo-600">
              View all
            </Link>
          </div>
          {applications.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">You haven&apos;t applied to any jobs yet.</p>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 4).map((app) => (
                <div
                  key={app._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {app.jobId?.title}
                    </p>
                    <p className="text-xs text-slate-500">{app.companyId?.name}</p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Upcoming Interviews</h2>
            <Link to="/candidate/interviews" className="text-xs font-semibold text-indigo-600">
              View schedule
            </Link>
          </div>
          {interviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">No upcoming interviews scheduled.</p>
          ) : (
            <div className="space-y-3">
              {interviews.slice(0, 4).map((iv) => (
                <div
                  key={iv._id}
                  className="rounded-xl border border-slate-100 p-3 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">
                      {iv.jobId?.title} — {iv.roundTitle}
                    </p>
                    <StatusBadge status={iv.status} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {new Date(iv.date).toLocaleDateString()} at {iv.time} ({iv.interviewType})
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
