import React, { useState } from 'react';
import { Cloud, CloudOff, RefreshCw, LogOut, X, CheckCircle2, AlertCircle, Shield } from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';

export const AuthSyncModal: React.FC = () => {
  const {
    authModalOpen,
    setAuthModalOpen,
    cloudUser,
    syncStatus,
    profile,
    loginAccount,
    registerAccount,
    logoutAccount,
    syncProfileNow,
  } = useCosmoverse();

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [callsign, setCallsign] = useState(profile.callsign);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const res =
        mode === 'login'
          ? await loginAccount(email.trim(), password)
          : await registerAccount(email.trim(), password, callsign.trim() || profile.callsign);
      if (!res.ok) {
        setError(res.error || 'Authentication failed.');
      } else {
        setEmail('');
        setPassword('');
        setInfo(mode === 'login' ? 'Signed in and profile restored.' : 'Account created and synced.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleManualSync = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    const res = await syncProfileNow();
    setBusy(false);
    if (!res.ok) setError(res.error || 'Sync failed.');
    else setInfo('Latest exploration progress synced.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="COSMOVERSE Cloud Sync & Account"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6"
      onClick={() => setAuthModalOpen(false)}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl border border-slate-700/90 bg-[#090f1e] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {cloudUser ? (
              <Cloud className="h-5 w-5 text-emerald-400" />
            ) : (
              <CloudOff className="h-5 w-5 text-slate-400" />
            )}
            <div>
              <h2 className="font-display text-lg font-bold text-white">Cloud Sync &amp; Account</h2>
              <p className="font-mono text-[11px] text-slate-400">
                {cloudUser ? `Status: ${syncStatus}` : 'Guest Local-First Mode'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close account modal"
            className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {cloudUser ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>{cloudUser.callsign}</span>
                </div>
                <p className="mt-1 font-mono text-xs text-slate-300">{cloudUser.email}</p>
                <p className="mt-2 font-mono text-[11px] text-slate-400">
                  Last synced:{' '}
                  {cloudUser.lastSyncedAt
                    ? new Date(cloudUser.lastSyncedAt).toLocaleString()
                    : 'Pending first sync'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg border border-slate-800 bg-[#050811] p-2.5">
                  <div className="font-mono text-base font-bold text-cyan-300 tabular-nums">{profile.xp}</div>
                  <div className="text-[10px] text-slate-400">XP</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#050811] p-2.5">
                  <div className="font-mono text-base font-bold text-white tabular-nums">
                    {profile.creations.length}
                  </div>
                  <div className="text-[10px] text-slate-400">Worlds</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#050811] p-2.5">
                  <div className="font-mono text-base font-bold text-white tabular-nums">
                    {profile.journal.length}
                  </div>
                  <div className="text-[10px] text-slate-400">Logs</div>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-md border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}
              {info && <p className="text-xs text-emerald-300">{info}</p>}

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleManualSync()}
                  disabled={busy}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy || syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  Sync Now
                </button>
                <button
                  type="button"
                  onClick={() => void logoutAccount()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-rose-400/50 hover:text-rose-200 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 rounded-md border border-slate-800 bg-[#050811] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`rounded py-1.5 font-medium cursor-pointer transition-colors ${
                    mode === 'register' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`rounded py-1.5 font-medium cursor-pointer transition-colors ${
                    mode === 'login' ? 'bg-cyan-400 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
              </div>

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-xs">
                {mode === 'register' && (
                  <div>
                    <label className="mb-1 block text-slate-400">Astronaut Callsign</label>
                    <input
                      type="text"
                      value={callsign}
                      onChange={(e) => setCallsign(e.target.value)}
                      maxLength={28}
                      placeholder="Explorer-01"
                      className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-slate-400">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="astronaut@example.com"
                    className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-slate-400">
                    Password {mode === 'register' ? '(min 8 characters)' : ''}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={mode === 'register' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-md border border-slate-700 bg-[#050811] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-md border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-md bg-cyan-400 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {busy
                    ? 'Connecting...'
                    : mode === 'register'
                      ? 'Create Account & Sync Progress'
                      : 'Sign In & Restore Progress'}
                </button>
              </form>

              <p className="flex items-start gap-2 rounded-lg border border-slate-800 bg-[#050811] p-3 text-[11px] leading-relaxed text-slate-400">
                <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                <span>
                  Passwords are hashed with salted scrypt and protected with HttpOnly HMAC-signed sessions. You can keep using COSMOVERSE locally without an account anytime.
                </span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
