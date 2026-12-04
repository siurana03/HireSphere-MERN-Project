import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  MapPin,
  Briefcase,
  Clock,
  Users,
  Calendar,
  Building2,
  Bookmark,
  CheckCircle2,
  Sparkles,
  Flag,
  Globe,
  ArrowLeft,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Modal from '../components/common/Modal';
import StatusBadge from '../components/common/StatusBadge';
import api, { extractErrorMessage, getAssetUrl } from '../api/axios';
import { useToast } from '../context/ToastContext';

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useSelector((state) => state.auth);

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [candidateProfile, setCandidateProfile] = useState(null);

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [useSavedResume, setUseSavedResume] = useState(true);
  const [resumeFile, setResumeFile] = useState(null);
  const [submittingApp, setSubmittingApp] = useState(false);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading job details');
  const [reportDescription, setReportDescription] = useState('');

  const loadJob = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/jobs/${id}`);
      setJob(res.data.data.job);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Job not found'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJob();
    if (user?.role === 'candidate') {
      api
        .get('/candidates/profile')
        .then((res) => setCandidateProfile(res.data.data.profile))
        .catch(() => {});
    }
  }, [id, user?._id]);

  const handleToggleSave = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    try {
      const res = await api.post(`/jobs/${id}/save`);
      setJob((prev) => ({ ...prev, isSaved: res.data.data.isSaved }));
      toast.success(res.data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setSubmittingApp(true);
    try {
      const formData = new FormData();
      formData.append('jobId', job._id);
      formData.append('coverLetter', coverLetter);
      formData.append('useSavedResume', String(useSavedResume));
      if (!useSavedResume && resumeFile) {
        formData.append('resume', resumeFile);
      }

      const res = await api.post('/applications', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(res.data.message);
      setApplyModalOpen(false);
      await loadJob();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/reports', {
        targetType: 'job',
        targetId: job._id,
        reason: reportReason,
        description: reportDescription,
      });
      toast.success(res.data.message);
      setReportModalOpen(false);
      setReportDescription('');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <LoadingSpinner label="Loading job details..." />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <p className="text-slate-600">Job not found.</p>
          <Link to="/jobs" className="mt-4 inline-block text-indigo-600 font-semibold">
            &larr; Back to Jobs
          </Link>
        </div>
      </div>
    );
  }

  const isExpired = new Date(job.deadline) < new Date();
  const canApply = job.status === 'open' && !isExpired && !job.hasApplied;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 mb-5"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Jobs
        </Link>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Job Details */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  {job.companyId?.logo ? (
                    <img
                      src={getAssetUrl(job.companyId.logo)}
                      alt={job.companyId.name}
                      className="h-14 w-14 rounded-xl object-cover border border-slate-100"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Building2 className="w-7 h-7" />
                    </div>
                  )}
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900">{job.title}</h1>
                    <p className="text-sm font-medium text-slate-600 mt-0.5">
                      {job.companyId?.name} &bull; {job.companyId?.industry}
                    </p>
                  </div>
                </div>
                <StatusBadge status={isExpired ? 'closed' : job.status} />
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" /> {job.location}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-slate-400" /> {job.jobType}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> {job.experienceLevel}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                  <Users className="w-3.5 h-3.5 text-slate-400" /> {job.vacancyCount} Vacancies
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Apply by{' '}
                  {new Date(job.deadline).toLocaleDateString()}
                </span>
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
                <p className="text-xs uppercase font-semibold text-slate-400">Compensation</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">
                  {job.salaryMax > 0
                    ? `${job.salaryCurrency} ${job.salaryMin.toLocaleString()} - ${job.salaryMax.toLocaleString()}`
                    : 'Not disclosed'}
                </p>
              </div>

              <div className="mt-6 space-y-5 text-sm text-slate-700 leading-relaxed">
                <div>
                  <h2 className="text-base font-bold text-slate-900 mb-2">Job Description</h2>
                  <p className="whitespace-pre-line">{job.description}</p>
                </div>

                {job.responsibilities && (
                  <div>
                    <h2 className="text-base font-bold text-slate-900 mb-2">Responsibilities</h2>
                    <p className="whitespace-pre-line">{job.responsibilities}</p>
                  </div>
                )}

                {job.qualifications && (
                  <div>
                    <h2 className="text-base font-bold text-slate-900 mb-2">Qualifications</h2>
                    <p className="whitespace-pre-line">{job.qualifications}</p>
                  </div>
                )}

                <div>
                  <h2 className="text-base font-bold text-slate-900 mb-2">Required Skills</h2>
                  <div className="flex flex-wrap gap-2">
                    {(job.requiredSkills || []).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Action & Info Column */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
              {user?.role === 'candidate' ? (
                <>
                  {job.hasApplied ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                      <CheckCircle2 className="mx-auto w-6 h-6 text-emerald-600" />
                      <p className="mt-1.5 text-sm font-bold text-emerald-900">
                        Already Applied
                      </p>
                      <p className="text-xs text-emerald-700 mt-0.5">
                        Current Status: {job.existingApplication?.status}
                      </p>
                      <Link
                        to="/candidate/applications"
                        className="mt-3 inline-block text-xs font-semibold text-emerald-800 underline"
                      >
                        Track Application &rarr;
                      </Link>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canApply}
                      onClick={() => setApplyModalOpen(true)}
                      className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed"
                    >
                      {isExpired
                        ? 'Application Deadline Passed'
                        : job.status === 'closed'
                        ? 'Job Closed'
                        : 'Apply Now'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleSave}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Bookmark className={`w-4 h-4 ${job.isSaved ? 'fill-indigo-600 text-indigo-600' : ''}`} />
                    {job.isSaved ? 'Saved in Wishlist' : 'Save Job'}
                  </button>
                </>
              ) : !user ? (
                <Link
                  to="/login"
                  className="block w-full text-center rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Sign In as Candidate to Apply
                </Link>
              ) : (
                <p className="text-xs text-slate-500 text-center">
                  Signed in as {user.role}. Switch to a candidate account to apply.
                </p>
              )}

              {user && (
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 pt-2 text-xs font-medium text-slate-500 hover:text-rose-600"
                >
                  <Flag className="w-3.5 h-3.5" /> Report this job posting
                </button>
              )}
            </div>

            {/* Transparent Skill Match Card */}
            {job.skillMatch && (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-950">
                    <Sparkles className="w-4 h-4 text-indigo-600" /> Skill Overlap
                  </span>
                  <span className="text-lg font-extrabold text-indigo-700">
                    {job.skillMatch.matchPercentage}%
                  </span>
                </div>

                {job.skillMatch.matchedSkills.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-emerald-800">Matched Skills:</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {job.skillMatch.matchedSkills.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {job.skillMatch.missingSkills.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold text-amber-800">Missing Skills:</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {job.skillMatch.missingSkills.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <p className="mt-3 text-[11px] text-slate-500 italic">
                  {job.skillMatch.disclaimer}
                </p>
              </div>
            )}

            {/* Company Info Card */}
            {job.companyId && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">About {job.companyId.name}</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {job.companyId.description}
                </p>
                <div className="mt-3 space-y-1 text-xs text-slate-500">
                  <p>Location: {job.companyId.location}</p>
                  <p>Size: {job.companyId.size} employees</p>
                  {job.companyId.website && (
                    <a
                      href={job.companyId.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                    >
                      <Globe className="w-3.5 h-3.5" /> Visit Website
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      <Modal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title={`Apply for ${job.title}`}
      >
        <form onSubmit={handleApplySubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-slate-800">Resume (PDF)</label>

            {candidateProfile?.resume?.path && (
              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="resumeChoice"
                  checked={useSavedResume}
                  onChange={() => setUseSavedResume(true)}
                />
                <div className="text-sm">
                  <p className="font-medium text-slate-900">Use saved profile resume</p>
                  <p className="text-xs text-slate-500">{candidateProfile.resume.originalName}</p>
                </div>
              </label>
            )}

            <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer hover:bg-slate-50">
              <input
                type="radio"
                name="resumeChoice"
                checked={!useSavedResume || !candidateProfile?.resume?.path}
                onChange={() => setUseSavedResume(false)}
              />
              <span className="text-sm font-medium text-slate-900">Upload a new PDF resume</span>
            </label>

            {(!useSavedResume || !candidateProfile?.resume?.path) && (
              <input
                type="file"
                accept="application/pdf,.pdf"
                required={!useSavedResume || !candidateProfile?.resume?.path}
                onChange={(e) => setResumeFile(e.target.files[0] || null)}
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-indigo-700"
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              Cover Letter / Note (Optional)
            </label>
            <textarea
              rows={4}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Briefly introduce yourself and why you are a good fit..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setApplyModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingApp}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submittingApp ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Report Modal */}
      <Modal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Report Job Posting"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Reason</label>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="Misleading job details">Misleading job details</option>
              <option value="Spam or scam posting">Spam or scam posting</option>
              <option value="Inappropriate content">Inappropriate content</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Details</label>
            <textarea
              rows={3}
              value={reportDescription}
              onChange={(e) => setReportDescription(e.target.value)}
              placeholder="Provide any context for administrators..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Submit Report
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
