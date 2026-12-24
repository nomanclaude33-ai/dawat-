import React, { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { PRIMARY_ADMIN_EMAIL } from '../../lib/firebase';

interface AdminLoginPageProps {
  onSuccess: () => void;
  onBackHome: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onSuccess,
  onBackHome,
}) => {
  const { adminSession, signInCustomer, setPasscodeAdminSession, user } = useStore();
  const [authStatus, setAuthStatus] = useState<{
    envPasscodeConfigured: boolean;
    claimed: boolean;
    backendAvailable: boolean;
  }>({ envPasscodeConfigured: false, claimed: false, backendAvailable: true });
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (adminSession.isAuthenticated) {
      onSuccess();
    }
  }, [adminSession.isAuthenticated, onSuccess]);

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then(async (r) => {
        const ct = r.headers.get('content-type') || '';
        if (!r.ok || !ct.includes('application/json')) {
          setAuthStatus((prev) => ({ ...prev, backendAvailable: false }));
          return;
        }
        const d = await r.json();
        setAuthStatus({
          envPasscodeConfigured: Boolean(d.envPasscodeConfigured),
          claimed: Boolean(d.claimed),
          backendAvailable: true,
        });
      })
      .catch(() => {
        setAuthStatus((prev) => ({ ...prev, backendAvailable: false }));
      });
  }, []);

  const showClaimMode = !authStatus.envPasscodeConfigured && !authStatus.claimed;

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = showClaimMode
        ? '/api/admin/claim-passcode'
        : '/api/admin/passcode-login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        setError(
          'Passcode login requires the Node.js backend server (/api/*). On static hosts like Netlify, please use Google Admin Sign-In above.'
        );
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
      } else {
        setPasscodeAdminSession(data.token, data.email);
        onSuccess();
      }
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#242424] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FFF9F0] rounded-2xl border border-[#D6A84B]/40 p-7 sm:p-8 shadow-2xl space-y-6">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#701C2C] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Customer Website</span>
        </button>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[#701C2C]">
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs font-semibold tracking-wide">Protected Portal</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-[#242424]">
            Dawat Hub Admin
          </h1>
          <p className="text-sm text-[#6B6258]">
            Sign in to manage orders, menu items, payments, and restaurant operations.
          </p>
        </div>

        {/* Google Sign-in (primary Firebase Auth path) */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={signInCustomer}
            className="w-full py-3 px-4 rounded-lg bg-[#701C2C] text-[#FFF9F0] text-sm font-semibold hover:bg-[#521320] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>Continue with Google Admin</span>
          </button>
          <p className="text-[11px] text-[#6B6258] text-center">
            Authorized owner account: <span className="font-mono">{PRIMARY_ADMIN_EMAIL}</span>
          </p>
          {user && !adminSession.isAuthenticated && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              Signed in as <strong>{user.email}</strong>, which is not listed as an
              administrator.
            </div>
          )}
        </div>

        <div className="relative flex items-center gap-3 py-1">
          <div className="h-px bg-[#E7DCCB] flex-1" />
          <span className="text-[11px] text-[#8A7F73]">or staff passcode</span>
          <div className="h-px bg-[#E7DCCB] flex-1" />
        </div>

        {/* Server-verified passcode / first-run setup */}
        {!authStatus.backendAvailable ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 space-y-1.5 leading-relaxed">
            <p className="font-semibold">Staff passcode login unavailable on static hosting</p>
            <p>
              This host does not run the backend API server (<code>/api/*</code>). Use{' '}
              <strong>Continue with Google Admin</strong> above (ensure this domain is added under{' '}
              Firebase Authentication → Authorized domains), or host the full-stack server for
              passcode login, checkout validation, and Razorpay.
            </p>
          </div>
        ) : (
          <form onSubmit={handlePasscodeSubmit} className="space-y-3">
            <label
              htmlFor="admin-passcode-input"
              className="block text-xs font-semibold text-[#443C36]"
            >
              {showClaimMode
                ? 'First-Run Setup: Create Admin Passcode'
                : 'Staff Admin Passcode'}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-[#8A7F73] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-passcode-input"
                type="password"
                required
                minLength={6}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={showClaimMode ? 'Choose at least 6 characters' : 'Enter passcode'}
                className="w-full rounded-lg border border-[#E7DCCB] bg-white pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A84B]"
              />
            </div>
            {showClaimMode && (
              <p className="text-[11px] text-[#6B6258]">
                No passcode is configured yet. Create a one-time server-hashed passcode to
                unlock the admin workspace.
              </p>
            )}
            {error && <p className="text-xs text-[#701C2C]">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg border border-[#701C2C] text-[#701C2C] text-sm font-semibold hover:bg-[#701C2C] hover:text-white transition-colors cursor-pointer"
            >
              {loading
                ? 'Verifying...'
                : showClaimMode
                ? 'Set Admin Passcode & Enter'
                : 'Sign in with Passcode'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
