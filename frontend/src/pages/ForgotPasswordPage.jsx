import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Mail } from 'lucide-react';
import api, { extractErrorMessage } from '../api/axios';
import { useToast } from '../context/ToastContext';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resetLink, setResetLink] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setResetLink('');
    try {
      const res = await api.post('/auth/forgot-password', { email });
      toast.success(res.data.message);
      if (res.data.data?.resetToken) {
        setResetLink(`/reset-password/${res.data.data.resetToken}`);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link to="/" className="flex items-center justify-center gap-2 mb-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Briefcase className="w-5 h-5" />
          </div>
          <span className="text-xl font-bold text-slate-900">HireSphere</span>
        </Link>

        <h1 className="text-xl font-bold text-center text-slate-900">Forgot Password</h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          Enter your registered email to receive a password reset link
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {submitting ? 'Sending...' : 'Request Reset Link'}
          </button>
        </form>

        {resetLink && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
            <p className="font-semibold">Development Reset Link:</p>
            <Link to={resetLink} className="mt-1 block underline font-medium break-all">
              Click here to reset your password
            </Link>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-indigo-600">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
