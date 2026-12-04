import { useEffect, useState } from 'react';
import { CalendarClock, ClipboardCheck, XCircle, Edit } from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import api, { extractErrorMessage } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function RecruiterInterviewsPage() {
  const toast = useToast();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedInterview, setSelectedInterview] = useState(null);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleForm, setRescheduleForm] = useState({ date: '', time: '', meetingLink: '' });

  const [evalOpen, setEvalOpen] = useState(false);
  const [evalForm, setEvalForm] = useState({
    technicalKnowledge: 24,
    problemSolving: 20,
    communication: 16,
    practicalSkills: 12,
    confidenceApproach: 8,
    comments: '',
    recommendation: 'Hire',
    finalDecision: 'Pending',
    shareWithCandidate: true,
  });

  const loadInterviews = () => {
    setLoading(true);
    api
      .get('/interviews/my')
      .then((res) => setInterviews(res.data.data.interviews || []))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInterviews();
  }, []);

  const totalScore =
    Number(evalForm.technicalKnowledge || 0) +
    Number(evalForm.problemSolving || 0) +
    Number(evalForm.communication || 0) +
    Number(evalForm.practicalSkills || 0) +
    Number(evalForm.confidenceApproach || 0);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this interview?')) return;
    try {
      const res = await api.patch(`/interviews/${id}/cancel`);
      toast.success(res.data.message);
      loadInterviews();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const openReschedule = (iv) => {
    setSelectedInterview(iv);
    setRescheduleForm({
      date: iv.date ? new Date(iv.date).toISOString().split('T')[0] : '',
      time: iv.time || '11:00',
      meetingLink: iv.meetingLink || '',
    });
    setRescheduleOpen(true);
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/interviews/${selectedInterview._id}`, rescheduleForm);
      toast.success(res.data.message);
      setRescheduleOpen(false);
      loadInterviews();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const openEvaluation = (iv) => {
    setSelectedInterview(iv);
    setEvalOpen(true);
  };

  const handleEvalSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/feedback', {
        interviewId: selectedInterview._id,
        ratings: {
          technicalKnowledge: Number(evalForm.technicalKnowledge),
          problemSolving: Number(evalForm.problemSolving),
          communication: Number(evalForm.communication),
          practicalSkills: Number(evalForm.practicalSkills),
          confidenceApproach: Number(evalForm.confidenceApproach),
        },
        comments: evalForm.comments,
        recommendation: evalForm.recommendation,
        finalDecision: evalForm.finalDecision,
        shareWithCandidate: evalForm.shareWithCandidate,
      });
      toast.success(res.data.message);
      setEvalOpen(false);
      loadInterviews();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Interviews &amp; Evaluations</h1>
        <p className="text-sm text-slate-500">
          Manage scheduled interviews, reschedule rounds, and submit 100-point scorecards
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading interviews..." />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled yet"
          description="Schedule interviews from any job's Applicants list."
        />
      ) : (
        <div className="space-y-4">
          {interviews.map((iv) => (
            <div
              key={iv._id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase text-indigo-600">
                    Round {iv.roundNumber}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    {iv.candidateId?.name} &bull; {iv.jobId?.title}
                  </h3>
                  <StatusBadge status={iv.status} />
                </div>
                <p className="text-xs text-slate-500">
                  {iv.roundTitle} &bull; {new Date(iv.date).toLocaleDateString()} at {iv.time} (
                  {iv.interviewType})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {iv.status !== 'Cancelled' && (
                  <>
                    <button
                      type="button"
                      onClick={() => openEvaluation(iv)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" /> Evaluate Scorecard
                    </button>
                    <button
                      type="button"
                      onClick={() => openReschedule(iv)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit className="w-3.5 h-3.5" /> Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancel(iv._id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reschedule Modal */}
      <Modal
        isOpen={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        title="Reschedule Interview"
      >
        <form onSubmit={handleRescheduleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">New Date</label>
              <input
                type="date"
                required
                value={rescheduleForm.date}
                onChange={(e) => setRescheduleForm({ ...rescheduleForm, date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">New Time</label>
              <input
                type="time"
                required
                value={rescheduleForm.time}
                onChange={(e) => setRescheduleForm({ ...rescheduleForm, time: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Meeting Link (if Online)
            </label>
            <input
              type="url"
              value={rescheduleForm.meetingLink}
              onChange={(e) =>
                setRescheduleForm({ ...rescheduleForm, meetingLink: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRescheduleOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Close
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Save Schedule
            </button>
          </div>
        </form>
      </Modal>

      {/* Evaluation Scorecard Modal */}
      <Modal
        isOpen={evalOpen}
        onClose={() => setEvalOpen(false)}
        title={`Interview Scorecard: ${selectedInterview?.candidateId?.name || ''}`}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleEvalSubmit} className="space-y-4">
          <div className="flex items-center justify-between rounded-xl bg-indigo-50 px-4 py-3">
            <span className="text-sm font-bold text-indigo-950">Total Scorecard</span>
            <span className="text-xl font-extrabold text-indigo-700">{totalScore} / 100</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Technical Knowledge (0 - 30)
              </label>
              <input
                type="number"
                min="0"
                max="30"
                required
                value={evalForm.technicalKnowledge}
                onChange={(e) =>
                  setEvalForm({ ...evalForm, technicalKnowledge: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Problem Solving (0 - 25)
              </label>
              <input
                type="number"
                min="0"
                max="25"
                required
                value={evalForm.problemSolving}
                onChange={(e) => setEvalForm({ ...evalForm, problemSolving: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Communication (0 - 20)
              </label>
              <input
                type="number"
                min="0"
                max="20"
                required
                value={evalForm.communication}
                onChange={(e) => setEvalForm({ ...evalForm, communication: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Practical Skills (0 - 15)
              </label>
              <input
                type="number"
                min="0"
                max="15"
                required
                value={evalForm.practicalSkills}
                onChange={(e) => setEvalForm({ ...evalForm, practicalSkills: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Confidence &amp; Approach (0 - 10)
              </label>
              <input
                type="number"
                min="0"
                max="10"
                required
                value={evalForm.confidenceApproach}
                onChange={(e) =>
                  setEvalForm({ ...evalForm, confidenceApproach: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Recommendation
              </label>
              <select
                value={evalForm.recommendation}
                onChange={(e) => setEvalForm({ ...evalForm, recommendation: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Strong Hire">Strong Hire</option>
                <option value="Hire">Hire</option>
                <option value="Hold">Hold</option>
                <option value="No Hire">No Hire</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Final Hiring Decision
              </label>
              <select
                value={evalForm.finalDecision}
                onChange={(e) => setEvalForm({ ...evalForm, finalDecision: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Pending">Keep In Review (Pending)</option>
                <option value="Selected">Select / Hire Candidate</option>
                <option value="Rejected">Reject Candidate</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Evaluation Remarks
            </label>
            <textarea
              rows={3}
              required
              value={evalForm.comments}
              onChange={(e) => setEvalForm({ ...evalForm, comments: e.target.value })}
              placeholder="Detailed interview remarks..."
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={evalForm.shareWithCandidate}
              onChange={(e) =>
                setEvalForm({ ...evalForm, shareWithCandidate: e.target.checked })
              }
            />
            Share evaluation remarks as candidate feedback
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEvalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white"
            >
              Submit Evaluation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
