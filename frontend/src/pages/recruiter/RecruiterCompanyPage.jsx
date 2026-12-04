import { useEffect, useState } from 'react';
import { Building2, Upload } from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import api, { extractErrorMessage, getAssetUrl } from '../../api/axios';
import { useToast } from '../../context/ToastContext';

export default function RecruiterCompanyPage() {
  const toast = useToast();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    industry: '',
    location: '',
    website: '',
    size: '11-50',
    description: '',
  });
  const [logoFile, setLogoFile] = useState(null);

  const loadCompany = () => {
    setLoading(true);
    api
      .get('/companies/my')
      .then((res) => {
        const c = res.data.data.company;
        setCompany(c);
        if (c) {
          setForm({
            name: c.name || '',
            industry: c.industry || '',
            location: c.location || '',
            website: c.website || '',
            size: c.size || '11-50',
            description: c.description || '',
          });
        }
      })
      .catch((err) => toast.error(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCompany();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (logoFile) formData.append('logo', logoFile);

      const res = company
        ? await api.put('/companies/my', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
        : await api.post('/companies', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });

      toast.success(res.data.message);
      setCompany(res.data.data.company);
      setLogoFile(null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading company profile..." />;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company Profile</h1>
          <p className="text-sm text-slate-500">
            Maintain your organization profile visible to candidates
          </p>
        </div>
        {company && <StatusBadge status={company.verificationStatus} />}
      </div>

      {company?.verificationStatus === 'rejected' && company.rejectionReason && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <strong>Rejection Reason:</strong> {company.rejectionReason}. Updating your profile will
          resubmit it for admin verification.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
      >
        <div className="flex items-center gap-4">
          {company?.logo ? (
            <img
              src={getAssetUrl(company.logo)}
              alt={company.name}
              className="h-16 w-16 rounded-xl object-cover border border-slate-200"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Building2 className="w-7 h-7" />
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-slate-900">Company Logo</p>
            <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" /> {logoFile ? logoFile.name : 'Choose Logo Image'}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files[0] || null)}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Company Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Industry</label>
            <input
              type="text"
              required
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              placeholder="e.g. FinTech, Software, Healthcare"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Headquarters Location</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g. Bengaluru, India"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Company Size</label>
            <select
              value={form.size}
              onChange={(e) => setForm({ ...form, size: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm bg-white"
            >
              <option value="1-10">1-10 employees</option>
              <option value="11-50">11-50 employees</option>
              <option value="51-200">51-200 employees</option>
              <option value="201-500">201-500 employees</option>
              <option value="500+">500+ employees</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Website URL</label>
          <input
            type="url"
            value={form.website}
            onChange={(e) => setForm({ ...form, website: e.target.value })}
            placeholder="https://company.com"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Company Description</label>
          <textarea
            rows={4}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Tell candidates about your mission, culture, and products..."
            className="w-full rounded-xl border border-slate-300 p-3 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? 'Saving...' : company ? 'Update Company Profile' : 'Register Company'}
        </button>
      </form>
    </div>
  );
}
