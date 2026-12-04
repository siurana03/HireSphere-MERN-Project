import { useEffect, useState } from 'react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import api, { extractErrorMessage } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function AdminCompaniesPage() {
  const toast = useToast();
  const [companies, setCompanies] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [targetCompany, setTargetCompany] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadCompanies = () => {
    setLoading(true);
    api
      .get('/admin/companies', { params: filter ? { verificationStatus: filter } : {} })
      .then((res) => setCompanies(res.data.data.companies || []))
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCompanies();
  }, [filter]);

  const handleVerify = async (companyId, verificationStatus, reason = '') => {
    try {
      const res = await api.patch(`/admin/companies/${companyId}/verify`, {
        verificationStatus,
        rejectionReason: reason,
      });
      toast.success(res.data.message);
      setRejectModalOpen(false);
      setRejectionReason('');
      loadCompanies();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Company',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.name}</p>
          <p className="text-xs text-slate-500">
            {row.industry} &bull; {row.location}
          </p>
        </div>
      ),
    },
    {
      key: 'recruiter',
      label: 'Recruiter',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{row.recruiterId?.name}</p>
          <p className="text-slate-500">{row.recruiterId?.email}</p>
        </div>
      ),
    },
    {
      key: 'verificationStatus',
      label: 'Verification',
      render: (row) => <StatusBadge status={row.verificationStatus} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex gap-2">
          {row.verificationStatus !== 'approved' && (
            <button
              type="button"
              onClick={() => handleVerify(row._id, 'approved')}
              className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Approve
            </button>
          )}
          {row.verificationStatus !== 'rejected' && (
            <button
              type="button"
              onClick={() => {
                setTargetCompany(row);
                setRejectModalOpen(true);
              }}
              className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Reject
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company Verification</h1>
          <p className="text-sm text-slate-500">Approve or reject employer company registrations</p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading companies..." />
      ) : (
        <DataTable columns={columns} data={companies} emptyMessage="No companies found." />
      )}

      <Modal
        isOpen={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={`Reject Company: ${targetCompany?.name || ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleVerify(targetCompany._id, 'rejected', rejectionReason);
          }}
          className="space-y-4"
        >
          <textarea
            rows={3}
            required
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Specify the reason for rejection..."
            className="w-full rounded-xl border border-slate-300 p-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
