import { useEffect, useState } from 'react';
import { CalendarClock, Video, MapPin, Phone } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api, { extractErrorMessage } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function CandidateInterviewsPage() {
  const toast = useToast();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/interviews/my')
      .then((res) => setInterviews(res.data.data.interviews || []))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Interviews</h1>
        <p className="text-sm text-slate-500">View your upcoming and completed interview schedule</p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading interviews..." />
      ) : interviews.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled"
          description="When a recruiter schedules an interview for your application, details will appear here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {interviews.map((iv) => (
            <div
              key={iv._id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase text-indigo-600">
                    Round {iv.roundNumber} &bull; {iv.roundTitle}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">
                    {iv.jobId?.title}
                  </h3>
                  <p className="text-xs text-slate-500">{iv.jobId?.companyId?.name}</p>
                </div>
                <StatusBadge status={iv.status} />
              </div>

              <div className="rounded-xl bg-slate-50 p-3 text-sm space-y-1.5 text-slate-700">
                <p>
                  <span className="font-semibold">Date &amp; Time:</span>{' '}
                  {new Date(iv.date).toLocaleDateString()} at {iv.time}
                </p>
                <p>
                  <span className="font-semibold">Interviewer:</span> {iv.interviewerName}
                </p>
                <p className="flex items-center gap-1.5">
                  {iv.interviewType === 'Online' && <Video className="w-4 h-4 text-indigo-600" />}
                  {iv.interviewType === 'In-Person' && <MapPin className="w-4 h-4 text-indigo-600" />}
                  {iv.interviewType === 'Phone' && <Phone className="w-4 h-4 text-indigo-600" />}
                  <span className="font-semibold">{iv.interviewType}:</span>{' '}
                  {iv.interviewType === 'Online' && iv.meetingLink ? (
                    <a
                      href={iv.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-600 underline break-all"
                    >
                      Join Meeting
                    </a>
                  ) : (
                    iv.location || 'Details provided by recruiter'
                  )}
                </p>
                {iv.notes && (
                  <p className="text-xs text-slate-500 pt-1">Note: {iv.notes}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
