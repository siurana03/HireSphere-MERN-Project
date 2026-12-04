import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import JobCard from '../../components/jobs/JobCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import api, { extractErrorMessage } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function CandidateSavedJobsPage() {
  const toast = useToast();
  const [savedItems, setSavedItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSaved = () => {
    setLoading(true);
    api
      .get('/jobs/saved/my')
      .then((res) => setSavedItems(res.data.data.savedJobs || []))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSaved();
  }, []);

  const handleUnsave = async (jobId) => {
    try {
      const res = await api.post(`/jobs/${jobId}/save`);
      toast.success(res.data.message);
      setSavedItems((prev) => prev.filter((item) => item.jobId._id !== jobId));
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Saved Jobs</h1>
        <p className="text-sm text-slate-500">Jobs bookmarked in your wishlist</p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading saved jobs..." />
      ) : savedItems.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Bookmark interesting jobs while browsing to revisit them later."
          action={
            <Link
              to="/jobs"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Browse Open Jobs
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {savedItems.map((item) => (
            <JobCard
              key={item._id}
              job={{ ...item.jobId, isSaved: true }}
              showSave
              onToggleSave={handleUnsave}
            />
          ))}
        </div>
      )}
    </div>
  );
}
