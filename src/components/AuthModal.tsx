import React, { useEffect, useState } from 'react';
import { LogOut, ShieldCheck, X } from 'lucide-react';
import type { UserAccount } from '../types';

interface AuthModalProps {
  open: boolean;
  user: UserAccount | null;
  onClose: () => void;
  onAuthenticated: (token: string, user: UserAccount) => void;
  onLogout: () => void;
  onOpenAdminDashboard: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  user,
  onClose,
  onAuthenticated,
  onLogout,
  onOpenAdminDashboard,
}) => {
  const [adminClaimRequired, setAdminClaimRequired] = useState(false);
  const [envPasscodeConfigured, setEnvPasscodeConfigured] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    fetch('/api/auth/bootstrap-status')
      .then((r) => r.json())
      .then((d) => {
        setAdminClaimRequired(Boolean(d.adminClaimRequired));
        setEnvPasscodeConfigured(Boolean(d.envPasscodeConfigured));
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (adminClaimRequired) {
        const res = await fetch('/api/auth/admin-claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name || 'HEAVEN ONE Admin', email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Could not claim admin access.');
          return;
        }
        onAuthenticated(data.token, data.user);
        onClose();
        onOpenAdminDashboard();
        return;
      }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(envPasscodeConfigured ? { passcode } : { email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Admin verification failed.');
        return;
      }
      if (data.user?.role !== 'admin') {
        setError('This account does not have admin privileges.');
        return;
      }
      onAuthenticated(data.token, data.user);
      onClose();
      onOpenAdminDashboard();
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Admin Console Access"
    >
      <div className="fixed inset-0 bg-black/80 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-md border border-zinc-800 bg-[#0d0d10] p-6 sm:p-7 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-sm bg-white p-0.5 shrink-0">
              <img
                src="./assets/aistudio/image_e49812c9.png"
                alt="HEAVEN ONE"
                className="h-full w-full object-contain"
              />
            </span>
            <h2 className="font-display text-xl font-semibold text-white">
              Admin Operations Access
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center border border-zinc-800 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {user?.role === 'admin' ? (
          <div className="mt-5 space-y-5">
            <div className="border border-zinc-800 bg-[#111114] p-4 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">{user.name}</span>
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#d4af37]">
                  Admin
                </span>
              </div>
              <p className="text-xs text-zinc-400">{user.email}</p>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdminDashboard();
              }}
              className="flex h-11 w-full items-center justify-center gap-2 bg-[#d4af37] text-xs font-semibold uppercase tracking-wider text-[#09090b] hover:bg-[#f4f4f0]"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Open Admin Inventory &amp; Analytics</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="flex h-10 w-full items-center justify-center gap-2 border border-zinc-800 text-xs font-medium text-zinc-300 hover:border-zinc-600 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Lock Console</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleAdminAuth} className="mt-5 space-y-4">
            {adminClaimRequired ? (
              <>
                <div className="border border-[#d4af37]/40 bg-[#d4af37]/10 p-3 text-xs text-zinc-200 leading-relaxed">
                  First-time store setup: claim the primary Admin account below to unlock inventory
                  control, drop publishing, and sales analytics.
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Admin Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="HEAVEN ONE Founder"
                    className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Admin Email</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="founder@heavenone.bd"
                    className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Admin Password (min 8 chars)
                  </label>
                  <input
                    required
                    type="password"
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </>
            ) : envPasscodeConfigured ? (
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Admin Passcode</label>
                <input
                  required
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Admin Email</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Admin Password</label>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-10 w-full border border-zinc-800 bg-zinc-950 px-3 text-sm text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </>
            )}

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="flex h-11 w-full items-center justify-center gap-2 bg-[#d4af37] text-xs font-semibold uppercase tracking-wider text-[#09090b] hover:bg-[#f4f4f0]"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                {loading
                  ? 'Verifying...'
                  : adminClaimRequired
                  ? 'Claim Admin & Open Console'
                  : 'Open Admin Console'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
