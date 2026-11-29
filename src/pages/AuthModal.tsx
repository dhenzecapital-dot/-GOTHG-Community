import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { apiFetch, setAuthToken } from '../lib/api';
import { ORG_INFO } from '../shared/constants';
import { EmblemImage } from '../components/BrandMark';
import type { AuthUserSummary } from '../components/HeaderFooter';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: AuthUserSummary) => void;
}

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'register' | 'claim' | 'reset'>('login');
  const [superAdminClaimed, setSuperAdminClaimed] = useState<boolean>(true);
  const [envPasscodeRequired, setEnvPasscodeRequired] = useState<boolean>(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [accountType, setAccountType] = useState<'member' | 'student' | 'volunteer'>('member');
  const [privacyConsent, setPrivacyConsent] = useState(false);

  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [stagingNotice, setStagingNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    apiFetch<{ superAdminClaimed: boolean; envAdminPasscodeConfigured: boolean }>('/api/auth/bootstrap-status')
      .then((res) => {
        setSuperAdminClaimed(res.superAdminClaimed);
        setEnvPasscodeRequired(res.envAdminPasscodeConfigured);
        if (!res.superAdminClaimed) {
          setTab('claim');
        }
      })
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{
        token?: string;
        user?: AuthUserSummary;
        mfaRequired?: boolean;
        message?: string;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, mfaCode: mfaRequired ? mfaCode : undefined }),
      });

      if (res.mfaRequired) {
        setMfaRequired(true);
        setStagingNotice(res.message || 'Enter your multi-factor security code.');
        return;
      }

      if (res.token && res.user) {
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{
        token: string;
        user: AuthUserSummary;
        emailVerificationStatus: string;
        stagingVerificationCode?: string;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password, privacyConsent, accountType }),
      });
      setAuthToken(res.token);
      if (res.stagingVerificationCode) {
        setStagingNotice(
          `Account created (${res.emailVerificationStatus}). Staging verification code: ${res.stagingVerificationCode}`,
        );
      }
      onAuthenticated(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleClaimSuperAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUserSummary }>('/api/auth/claim-super-admin', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password, adminPasscode }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Claim failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; stagingResetToken?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setStagingNotice(
        res.stagingResetToken
          ? `${res.message} Token: ${res.stagingResetToken}`
          : res.message,
      );
    } catch (err: any) {
      setError(err.message || 'Reset request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, token: resetToken, newPassword }),
      });
      setStagingNotice('Password updated. You may now sign in.');
      setTab('login');
    } catch (err: any) {
      setError(err.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D58]/65 p-3 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#D4AF37]/45 bg-[#FCFBF5]/95 p-4 shadow-2xl backdrop-blur-md sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="gold-hairline absolute inset-x-6 top-0 opacity-80 sm:inset-x-8" />
        <div className="flex items-start justify-between gap-3 border-b border-[#D4AF37]/25 pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <EmblemImage sizeClass="h-10 w-10 sm:h-11 sm:w-11" />
            <div className="min-w-0">
              <h2 id="auth-modal-title" className="font-serif text-lg font-semibold leading-snug text-[#0B6B2B] sm:text-xl">
                {ORG_INFO.platformName}
              </h2>
              <p className="text-xs text-[#0C2D58]/70">
                {ORG_INFO.legalName} · Reg. No. {ORG_INFO.regNumber} · {ORG_INFO.purposeStatement}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portal dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#0C2D58]/60 hover:bg-[#0C2D58]/5 hover:text-[#0C2D58]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1 rounded-lg bg-[#0C2D58]/5 p-1 text-xs font-medium">
          {!superAdminClaimed && (
            <button
              type="button"
              onClick={() => {
                setTab('claim');
                setError(null);
              }}
              className={`flex-1 rounded-md px-2.5 py-2 whitespace-nowrap ${
                tab === 'claim' ? 'bg-[#0B6B2B] text-white' : 'text-[#0C2D58]'
              }`}
            >
              Setup Admin
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`flex-1 rounded-md px-2.5 py-2 whitespace-nowrap ${
              tab === 'login' ? 'bg-white text-[#0B6B2B] shadow-xs' : 'text-[#0C2D58]/80'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`flex-1 rounded-md px-2.5 py-2 whitespace-nowrap ${
              tab === 'register' ? 'bg-white text-[#0B6B2B] shadow-xs' : 'text-[#0C2D58]/80'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('reset');
              setError(null);
            }}
            className={`flex-1 rounded-md px-2.5 py-2 whitespace-nowrap ${
              tab === 'reset' ? 'bg-white text-[#0B6B2B] shadow-xs' : 'text-[#0C2D58]/80'
            }`}
          >
            Recovery
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}
        {stagingNotice && (
          <div className="mt-4 rounded-lg border border-[#D4AF37]/50 bg-[#F9F5E6] px-3 py-2 text-xs text-[#0C2D58]">
            {stagingNotice}
          </div>
        )}

        {tab === 'claim' && !superAdminClaimed && (
          <form onSubmit={handleClaimSuperAdmin} className="mt-4 space-y-3">
            <div className="flex items-start gap-2 rounded-lg border border-[#0B6B2B]/20 bg-[#0B6B2B]/5 p-3 text-xs text-[#0B6B2B]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                First-run initialization: Claim the initial <strong>Super Administrator</strong> account. This one-time
                setup locks permanently once completed.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Authorized Officer Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
                placeholder="e.g., Rev. Maria Santos"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Administrator Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
                placeholder="admin@gothgchurchincorporated.com"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Password (min 8 characters)</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            {envPasscodeRequired && (
              <div>
                <label className="block text-xs font-medium text-[#0C2D58]">Configured Admin Setup Passcode</label>
                <input
                  type="password"
                  required
                  value={adminPasscode}
                  onChange={(e) => setAdminPasscode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0B6B2B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E] disabled:opacity-60"
            >
              {loading ? 'Initializing...' : 'Claim Super Administrator Account'}
            </button>
          </form>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
                placeholder="member@gothgchurchincorporated.com"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            {mfaRequired && (
              <div>
                <label className="block text-xs font-medium text-[#0C2D58]">MFA Security Code</label>
                <input
                  type="text"
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
                  placeholder="Enter your 6+ character MFA code"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0B6B2B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E] disabled:opacity-60"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Community Participation Role</label>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as 'member' | 'student' | 'volunteer')}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
              >
                <option value="member">Church Member</option>
                <option value="student">Education & Training Student</option>
                <option value="volunteer">Community Volunteer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Password (min 8 characters)</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-[#0C2D58]/80">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => setPrivacyConsent(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I consent to the collection and processing of my registration details under the GOTHG Privacy Policy
                and the Philippine Data Privacy Act of 2012 (RA 10173).
              </span>
            </label>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0B6B2B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E] disabled:opacity-60"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        {tab === 'reset' && (
          <form onSubmit={handleCompleteReset} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Account Email</label>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleRequestReset}
                  className="min-h-10 shrink-0 rounded-lg border border-[#0B6B2B] px-3 py-2 text-xs font-semibold text-[#0B6B2B] hover:bg-[#0B6B2B]/5"
                >
                  Request Token
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">Reset Token</label>
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0C2D58]">New Password (min 8 characters)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#0C2D58]/20 bg-white px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#0B6B2B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#074C1E] disabled:opacity-60"
            >
              Reset Password
            </button>
          </form>
        )}
        <p className="mt-4 border-t border-[#D4AF37]/20 pt-3 text-center text-[11px] text-[#0C2D58]/70">
          Need portal assistance?{' '}
          <a href={ORG_INFO.emailMailto} className="font-medium text-[#0B6B2B] hover:underline">
            {ORG_INFO.email}
          </a>{' '}
          ·{' '}
          <a href={ORG_INFO.mobilePhoneTel} className="font-mono text-[#0C2D58] hover:underline">
            {ORG_INFO.mobilePhone}
          </a>
        </p>
      </div>
    </div>
  );
}
