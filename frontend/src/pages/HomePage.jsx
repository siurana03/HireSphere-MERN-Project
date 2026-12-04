import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Briefcase,
  Search,
  Users,
  CalendarCheck2,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import JobCard from '../components/jobs/JobCard';
import api from '../api/axios';

export default function HomePage() {
  const { user } = useSelector((state) => state.auth);
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/jobs', { params: { limit: 6 } })
      .then((res) => {
        if (active) setFeaturedJobs(res.data.data.jobs || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const dashboardRoute =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'recruiter'
      ? '/recruiter'
      : '/candidate';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 border border-indigo-400/30 px-3.5 py-1 text-xs font-semibold text-indigo-200">
              Full-Cycle Applicant Tracking System
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Connect Talent with Opportunity on{' '}
              <span className="text-indigo-400">HireSphere</span>
            </h1>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed">
              Manage the complete recruitment lifecycle in one unified MERN platform—from
              candidate profiles and smart job discovery to shortlisting, interview
              scheduling, structured scorecards, and offer generation.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-400 shadow-lg transition-colors"
              >
                <Search className="w-4 h-4" /> Explore Open Jobs
              </Link>
              {user ? (
                <Link
                  to={dashboardRoute}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  Go to Dashboard <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  Create Free Account <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Role Workflow Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">For Job Seekers</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Build resume profile with completion tracker
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                View transparent skill overlap & save jobs
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Track pipeline status, interviews & offer PDFs
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">For Recruiters</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Publish jobs & manage company branding
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Filter applicants, add internal notes & shortlist
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Schedule multi-round interviews & 100-pt scorecards
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">For Administrators</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Verify company registrations & moderate jobs
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Manage user accounts & review reported items
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                Monitor platform-wide analytics & audit logs
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Latest Jobs */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 flex-1">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Latest Open Positions</h2>
            <p className="text-sm text-slate-500">Fresh opportunities posted by verified employers</p>
          </div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all jobs <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              />
            ))}
          </div>
        ) : featuredJobs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Briefcase className="mx-auto w-8 h-8 text-slate-400" />
            <p className="mt-3 text-sm text-slate-600">
              No active jobs posted yet. Recruiters can sign up to publish openings!
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featuredJobs.map((job) => (
              <JobCard key={job._id} job={job} />
            ))}
          </div>
        )}
      </section>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        HireSphere Applicant Tracking System &bull; Built with React, Node.js, Express &amp; MongoDB
      </footer>
    </div>
  );
}
