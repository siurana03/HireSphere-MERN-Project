import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Download, Calendar, MessageSquare } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api, { extractErrorMessage, getAssetUrl } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

const STATUS_OPTIONS = [
  '',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

export default function CandidateApplicationsPage() {
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get('/applications/my', { params: statusFilter ? { status: statusFilter } : {} })
      .then((res) => setApplications(res.data.data.applications || []))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  const handleDownloadOffer = async (appId, title) => {
    try {
      const res = await api.get(`/applications/${appId}/offer-letter`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Offer_Letter_${title.replace(/\s+/g, '_')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Failed to download offer letter.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
          <p className="text-sm text-slate-500">
            Track status history, recruiter feedback, and offer letters
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.filter(Boolean).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading applications..." />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications found"
          description="Explore open jobs and submit your first application."
          action={
            <Link
              to="/jobs"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Find Jobs
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link
                    to={`/jobs/${app.jobId?._id}`}
                    className="text-lg font-bold text-slate-900 hover:text-indigo-600"
                  >
                    {app.jobId?.title}
                  </Link>
                  <p className="text-sm text-slate-500">
                    {app.companyId?.name} &bull; {app.jobId?.location} &bull; Applied{' '}
                    {new Date(app.appliedAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <StatusBadge status={app.status} />
                  {app.status === 'Selected' && (
                    <button
                      type="button"
                      onClick={() => handleDownloadOffer(app._id, app.jobId?.title || 'Offer')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Download className="w-3.5 h-3.5" /> Offer Letter PDF
                    </button>
                  )}
                </div>
              </div>

              {app.candidateFeedback && (
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-sm text-indigo-950 flex items-start gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold uppercase text-indigo-700">Recruiter Feedback</p>
                    <p className="mt-0.5">{app.candidateFeedback}</p>
                  </div>
                </div>
              )}

              {/* Status History */}
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Status Timeline
                </p>
                <div className="flex flex-wrap gap-2">
                  {(app.statusHistory || []).map((h, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                    >
                      <span className="font-semibold text-slate-800">{h.status}</span>
                      <span className="text-slate-400 ml-1.5">
                        ({new Date(h.changedAt).toLocaleDateString()})
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {app.interviews?.length > 0 && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Scheduled Interviews
                  </p>
                  {app.interviews.map((iv) => (
                    <div
                      key={iv._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-purple-50/60 border border-purple-100 px-3.5 py-2 text-xs"
                    >
                      <span className="inline-flex items-center gap-1.5 font-semibold text-purple-900">
                        <Calendar className="w-3.5 h-3.5" />
                        {iv.roundTitle} — {new Date(iv.date).toLocaleDateString()} at {iv.time} (
                        {iv.interviewType})
                      </span>
                      <StatusBadge status={iv.status} />
                    </div>
                  ))}
                </div>
              )}

              <div className="text-xs text-slate-500">
                Submitted Resume:{' '}
                <a
                  href={getAssetUrl(app.resume?.path)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-600 hover:underline font-medium"
                >
                  {app.resume?.originalName}
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
