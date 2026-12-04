import { useEffect, useState } from 'react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import api, { extractErrorMessage } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function AdminJobsPage() {
  const toast = useToast();
  const [jobs, setJobs] = useState([]);
  const [approvalFilter, setApprovalFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadJobs = () => {
    setLoading(true);
    api
      .get('/admin/jobs', { params: approvalFilter ? { approvalStatus: approvalFilter } : {} })
      .then((res) => setJobs(res.data.data.jobs || []))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadJobs();
  }, [approvalFilter]);

  const handleModerate = async (jobId, approvalStatus) => {
    try {
      const res = await api.patch(`/admin/jobs/${jobId}/moderate`, { approvalStatus });
      toast.success(res.data.message);
      loadJobs();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (jobId) => {
    if (!window.confirm('Permanently remove this job posting?')) return;
    try {
      const res = await api.delete(`/jobs/${jobId}`);
      toast.success(res.data.message);
      loadJobs();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Job Posting',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.title}</p>
          <p className="text-xs text-slate-500">
            {row.companyId?.name} &bull; {row.location}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Open Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'approvalStatus',
      label: 'Moderation',
      render: (row) => <StatusBadge status={row.approvalStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {row.approvalStatus !== 'approved' && (
            <button
              type="button"
              onClick={() => handleModerate(row._id, 'approved')}
              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
            >
              Approve
            </button>
          )}
          {row.approvalStatus !== 'rejected' && (
            <button
              type="button"
              onClick={() => handleModerate(row._id, 'rejected')}
              className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white"
            >
              Reject
            </button>
          )}
          <button
            type="button"
            onClick={() => handleDelete(row._id)}
            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
          >
            Remove
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Job Moderation</h1>
          <p className="text-sm text-slate-500">Monitor, approve, reject, or remove job postings</p>
        </div>
        <select
          value={approvalFilter}
          onChange={(e) => setApprovalFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Moderation States</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading jobs..." />
      ) : (
        <DataTable columns={columns} data={jobs} emptyMessage="No job postings found." />
      )}
    </div>
  );
}
