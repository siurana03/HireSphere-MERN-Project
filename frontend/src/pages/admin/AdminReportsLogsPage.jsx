import { useEffect, useState } from 'react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import api, { extractErrorMessage } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function AdminReportsLogsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('reports');
  const [reports, setReports] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    Promise.all([api.get('/reports'), api.get('/admin/logs')])
      .then(([repRes, logRes]) => {
        setReports(repRes.data.data.reports || []);
        setLogs(logRes.data.data.logs || []);
      })
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateReport = async (id, status) => {
    try {
      const res = await api.patch(`/reports/${id}`, { status });
      toast.success(res.data.message);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const reportColumns = [
    {
      key: 'target',
      label: 'Reported Item',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900 capitalize">
            {row.targetType}: {row.targetDetails?.title || row.targetDetails?.name || row.targetId}
          </p>
          <p className="text-xs text-slate-500">By {row.reporterId?.name}</p>
        </div>
      ),
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-800">{row.reason}</p>
          {row.description && <p className="text-slate-500">{row.description}</p>}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <select
          value={row.status}
          onChange={(e) => handleUpdateReport(row._id, e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
        >
          <option value="pending">Pending</option>
          <option value="reviewed">Reviewed</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
      ),
    },
  ];

  const logColumns = [
    {
      key: 'timestamp',
      label: 'Time',
      render: (row) => (
        <span className="text-xs text-slate-500">
          {new Date(row.timestamp).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'user',
      label: 'Actor',
      render: (row) => (
        <span className="text-xs font-semibold text-slate-800">
          {row.userId?.name || 'System'} ({row.userId?.role || '-'})
        </span>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      render: (row) => (
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono text-slate-700">
          {row.action}
        </span>
      ),
    },
    {
      key: 'details',
      label: 'Details',
      render: (row) => <span className="text-xs text-slate-600">{row.details}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports &amp; Activity Logs</h1>
          <p className="text-sm text-slate-500">Review flagged content and monitor platform activity</p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
              tab === 'reports' ? 'bg-indigo-600 text-white' : 'text-slate-600'
            }`}
          >
            Reports ({reports.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('logs')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
              tab === 'logs' ? 'bg-indigo-600 text-white' : 'text-slate-600'
            }`}
          >
            Activity Logs ({logs.length})
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading reports and logs..." />
      ) : tab === 'reports' ? (
        <DataTable columns={reportColumns} data={reports} emptyMessage="No reports submitted." />
      ) : (
        <DataTable columns={logColumns} data={logs} emptyMessage="No activity logs recorded." />
      )}
    </div>
  );
}
