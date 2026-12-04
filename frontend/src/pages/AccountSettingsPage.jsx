import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import api, { extractErrorMessage } from '../api/axios';
import { useToast } from '../context/ToastContext';
import { logout, updateUserField } from '../redux/slices/authSlice';

export default function AccountSettingsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useSelector((state) => state.auth);

  const [name, setName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { name };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      const res = await api.put('/auth/me', payload);
      dispatch(updateUserField(res.data.data.user));
      setCurrentPassword('');
      setNewPassword('');
      toast.success(res.data.message);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!window.confirm('Are you sure you want to deactivate your account?')) return;
    try {
      await api.patch('/auth/deactivate');
      toast.info('Your account has been deactivated.');
      dispatch(logout());
      navigate('/login');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Account Settings</h1>
        <p className="text-sm text-slate-500">Manage your display name, password, and account status</p>
      </div>

      <form onSubmit={handleUpdate} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
          <input
            type="email"
            disabled
            value={user?.email || ''}
            className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-3">
          <p className="text-sm font-bold text-slate-900">Change Password (Optional)</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="password"
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="password"
              minLength={6}
              placeholder="New Password (min 6 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Update Account'}
        </button>
      </form>

      {user?.role !== 'admin' && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-6">
          <h2 className="text-base font-bold text-rose-900">Deactivate Account</h2>
          <p className="mt-1 text-xs text-rose-700">
            Deactivating your account signs you out and prevents future logins until reactivated by an admin.
          </p>
          <button
            type="button"
            onClick={handleDeactivate}
            className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Deactivate My Account
          </button>
        </div>
      )}
    </div>
  );
}
