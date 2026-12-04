import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  CalendarPlus,
  User,
  MessageSquarePlus,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import api, { extractErrorMessage, getAssetUrl } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';

const STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

export default function RecruiterApplicantsPage() {
  const { jobId } = useParams();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [experienceFilter, setExperienceFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  const debouncedSkill = useDebounce(skillFilter, 300);
  const debouncedSearch = useDebounce(searchFilter, 300);

  // Modals
  const [selectedApp, setSelectedApp] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [interviewForm, setInterviewForm] = useState({
    roundNumber: 1,
    roundTitle: 'Technical Round 1',
    interviewerName: '',
    date: '',
    time: '11:00',
    interviewType: 'Online',
    meetingLink: '',
    location: '',
    notes: '',
  });

  const [noteInput, setNoteInput] = useState('');
  const [feedbackToCandidate, setFeedbackToCandidate] = useState('');

  const loadApplications = () => {
    setLoading(true);
    api
      .get(`/applications/job/${jobId}`, {
        params: {
          status: statusFilter,
          skill: debouncedSkill,
          experience: experienceFilter,
          search: debouncedSearch,
        },
      })
      .then((res) => {
        setJob(res.data.data.job);
        setApplications(res.data.data.applications || []);
      })
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadApplications();
  }, [jobId, statusFilter, debouncedSkill, experienceFilter, debouncedSearch]);

  const handleStatusChange = async (appId, nextStatus, feedback = undefined) => {
    try {
      const res = await api.patch(`/applications/${appId}/status`, {
        status: nextStatus,
        ...(feedback !== undefined ? { candidateFeedback: feedback } : {}),
      });
      toast.success(res.data.message);
      loadApplications();
      if (selectedApp?._id === appId) {
        setSelectedApp((prev) => ({ ...prev, status: nextStatus }));
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteInput.trim() || !selectedApp) return;
    try {
      const res = await api.post(`/applications/${selectedApp._id}/notes`, { note: noteInput });
      toast.success('Internal note saved.');
      setNoteInput('');
      setSelectedApp((prev) => ({ ...prev, internalNotes: res.data.data.internalNotes }));
      loadApplications();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!selectedApp) return;
    try {
      const res = await api.post('/interviews', {
        applicationId: selectedApp._id,
        ...interviewForm,
      });
      toast.success(res.data.message);
      setScheduleModalOpen(false);
      loadApplications();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const openApplicantModal = (app) => {
    setSelectedApp(app);
    setFeedbackToCandidate(app.candidateFeedback || '');
    setProfileModalOpen(true);
  };

  const openScheduleModal = (app) => {
    setSelectedApp(app);
    setInterviewForm({
      roundNumber: (app.interviews?.length || 0) + 1,
      roundTitle: `Round ${(app.interviews?.length || 0) + 1}`,
      interviewerName: '',
      date: '',
      time: '11:00',
      interviewType: 'Online',
      meetingLink: '',
      location: '',
      notes: '',
    });
    setScheduleModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/recruiter/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 mb-2"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Jobs
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">
          Applicants {job ? `for ${job.title}` : ''}
        </h1>
        <p className="text-sm text-slate-500">
          Filter candidates, review resumes, add internal notes, and schedule interviews
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="text"
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder="Search name or email..."
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
        />
        <input
          type="text"
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          placeholder="Filter by skill (e.g. React)"
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
        />
        <select
          value={experienceFilter}
          onChange={(e) => setExperienceFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white"
        >
          <option value="">All Experience</option>
          <option value="fresher">Fresher (No Prior Exp)</option>
          <option value="experienced">Has Work Experience</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white"
        >
          <option value="">All Pipeline Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading applicants..." />
      ) : applications.length === 0 ? (
        <EmptyState
          title="No matching applicants"
          description="No candidates matched your filters or none have applied yet."
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div
              key={app._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-lg font-bold text-slate-900">
                      {app.candidateId?.name}
                    </h3>
                    <StatusBadge status={app.status} />
                    {app.skillMatch && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        <Sparkles className="w-3 h-3" /> {app.skillMatch.matchPercentage}% skill match
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {app.candidateId?.email} &bull; {app.candidateProfile?.headline || 'Candidate'} &bull;
                    Applied {new Date(app.appliedAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={app.status}
                    onChange={(e) => handleStatusChange(app._id, e.target.value)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => openApplicantModal(app)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <User className="w-3.5 h-3.5" /> Review Profile
                  </button>

                  <a
                    href={getAssetUrl(app.resume?.path)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                  >
                    <FileText className="w-3.5 h-3.5" /> Resume
                  </a>

                  {app.status !== 'Rejected' && (
                    <button
                      type="button"
                      onClick={() => openScheduleModal(app)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" /> Schedule Interview
                    </button>
                  )}
                </div>
              </div>

              {app.candidateProfile?.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {app.candidateProfile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Candidate Full Review Modal */}
      <Modal
        isOpen={profileModalOpen && Boolean(selectedApp)}
        onClose={() => setProfileModalOpen(false)}
        title={`Candidate Review: ${selectedApp?.candidateId?.name || ''}`}
        maxWidth="max-w-2xl"
      >
        {selectedApp && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
              <div>
                <p className="font-bold text-slate-900">{selectedApp.candidateId?.name}</p>
                <p className="text-xs text-slate-500">{selectedApp.candidateId?.email}</p>
                {selectedApp.candidateProfile?.location && (
                  <p className="text-xs text-slate-500">{selectedApp.candidateProfile.location}</p>
                )}
              </div>
              <a
                href={getAssetUrl(selectedApp.resume?.path)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                Open PDF Resume <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {selectedApp.coverLetter && (
              <div>
                <p className="text-xs font-bold uppercase text-slate-400 mb-1">Cover Letter</p>
                <p className="rounded-xl border border-slate-200 p-3 text-slate-700">
                  {selectedApp.coverLetter}
                </p>
              </div>
            )}

            {selectedApp.candidateProfile?.education?.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase text-slate-400 mb-1">Education</p>
                <div className="space-y-2">
                  {selectedApp.candidateProfile.education.map((edu, i) => (
                    <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <p className="font-semibold text-slate-900">
                        {edu.degree} — {edu.institution}
                      </p>
                      <p className="text-xs text-slate-500">
                        {edu.startYear} - {edu.endYear} {edu.grade ? `| ${edu.grade}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedApp.candidateProfile?.experience?.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase text-slate-400 mb-1">Work Experience</p>
                <div className="space-y-2">
                  {selectedApp.candidateProfile.experience.map((exp, i) => (
                    <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <p className="font-semibold text-slate-900">
                        {exp.title} at {exp.company}
                      </p>
                      <p className="text-xs text-slate-500">{exp.startDate}</p>
                      {exp.description && <p className="text-xs text-slate-600 mt-1">{exp.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Feedback to Candidate */}
            <div className="border-t border-slate-100 pt-4 space-y-2">
              <p className="text-xs font-bold uppercase text-slate-400">
                Candidate-Visible Feedback
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={feedbackToCandidate}
                  onChange={(e) => setFeedbackToCandidate(e.target.value)}
                  placeholder="Optional feedback shared with the candidate..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleStatusChange(selectedApp._id, selectedApp.status, feedbackToCandidate)
                  }
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Feedback
                </button>
              </div>
            </div>

            {/* Internal Recruiter Notes */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-xs font-bold uppercase text-slate-400">
                Internal Recruiter Notes (Private)
              </p>
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add an internal note..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
              <div className="space-y-2">
                {(selectedApp.internalNotes || []).map((n, idx) => (
                  <div key={idx} className="rounded-xl bg-amber-50/70 border border-amber-100 p-3 text-xs">
                    <p className="text-slate-800">{n.note}</p>
                    <p className="text-slate-400 mt-1">
                      By {n.addedBy?.name || 'Recruiter'} &bull;{' '}
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {selectedApp.feedbacks?.length > 0 && (
              <div className="border-t border-slate-100 pt-4 space-y-2">
                <p className="text-xs font-bold uppercase text-slate-400">Interview Evaluation History</p>
                {selectedApp.feedbacks.map((fb) => (
                  <div key={fb._id} className="rounded-xl border border-slate-200 p-3 text-xs">
                    <div className="flex justify-between font-bold text-slate-900">
                      <span>Recommendation: {fb.recommendation}</span>
                      <span>Score: {fb.totalScore}/100</span>
                    </div>
                    <p className="mt-1 text-slate-600">{fb.comments}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Schedule Interview Modal */}
      <Modal
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title={`Schedule Interview: ${selectedApp?.candidateId?.name || ''}`}
      >
        <form onSubmit={handleScheduleInterview} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Round #</label>
              <input
                type="number"
                min="1"
                required
                value={interviewForm.roundNumber}
                onChange={(e) =>
                  setInterviewForm({ ...interviewForm, roundNumber: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Round Title</label>
              <input
                type="text"
                required
                value={interviewForm.roundTitle}
                onChange={(e) =>
                  setInterviewForm({ ...interviewForm, roundTitle: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date</label>
              <input
                type="date"
                required
                value={interviewForm.date}
                onChange={(e) => setInterviewForm({ ...interviewForm, date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Time</label>
              <input
                type="time"
                required
                value={interviewForm.time}
                onChange={(e) => setInterviewForm({ ...interviewForm, time: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Interview Type
              </label>
              <select
                value={interviewForm.interviewType}
                onChange={(e) =>
                  setInterviewForm({ ...interviewForm, interviewType: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Online">Online</option>
                <option value="In-Person">In-Person</option>
                <option value="Phone">Phone</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Interviewer Name
              </label>
              <input
                type="text"
                placeholder="Optional (defaults to you)"
                value={interviewForm.interviewerName}
                onChange={(e) =>
                  setInterviewForm({ ...interviewForm, interviewerName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {interviewForm.interviewType === 'Online' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Meeting Link
              </label>
              <input
                type="url"
                required
                placeholder="https://meet.google.com/..."
                value={interviewForm.meetingLink}
                onChange={(e) =>
                  setInterviewForm({ ...interviewForm, meetingLink: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}

          {interviewForm.interviewType === 'In-Person' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Office Location
              </label>
              <input
                type="text"
                required
                placeholder="Office address / room"
                value={interviewForm.location}
                onChange={(e) =>
                  setInterviewForm({ ...interviewForm, location: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
            <textarea
              rows={2}
              value={interviewForm.notes}
              onChange={(e) => setInterviewForm({ ...interviewForm, notes: e.target.value })}
              placeholder="Topics to prepare or instructions..."
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setScheduleModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white"
            >
              Schedule Interview
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
