import React, { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export default function OtpAuthModal({ isOpen, onClose, user, syncing, onAuthSuccess }) {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [step, setStep] = useState('email');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      return;
    }

    setLoading(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
      },
    });
    setLoading(false);

    if (otpError) {
      setError(otpError.message);
      return;
    }

    setStep('verify');
    setMessage('Code sent. Enter the OTP from your email (or open the link on this device).');
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type: 'email',
    });
    setLoading(false);

    if (verifyError) {
      setError(verifyError.message);
      return;
    }

    onAuthSuccess?.(data.user);
    setStep('email');
    setToken('');
    onClose();
  };

  const handleSignOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setLoading(false);
    setStep('email');
    setToken('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-slate-900 p-5 text-slate-100 shadow-xl border border-slate-800">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">DailyTrack Cloud Sync</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white text-sm px-2 py-1"
          >
            Close
          </button>
        </div>

        {user ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-800/80 p-3 text-sm">
              <p className="text-slate-400 text-xs">Signed in as</p>
              <p className="font-medium break-all">{user.email}</p>
              <p className="mt-1 text-xs text-emerald-400">
                {syncing ? 'Syncing local entries to Supabase…' : 'Cloud sync active'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={loading}
              className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2.5 text-sm font-medium"
            >
              {loading ? 'Signing out…' : 'Sign Out'}
            </button>
          </div>
        ) : step === 'email' ? (
          <form onSubmit={handleSendOtp} className="space-y-3">
            <p className="text-xs text-slate-400">
              Your local entries stay saved on this device. Sign in to back them up to Supabase.
            </p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl bg-slate-800 border border-slate-700 px-3 py-2.5 text-sm focus:outline-none focus:border-sky-400"
            />
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 py-2.5 text-sm font-medium text-slate-950"
            >
              {loading ? 'Sending OTP…' : 'Send Email OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3">
            {message && <p className="text-xs text-emerald-400">{message}</p>}
            <input
              type="text"
              inputMode="numeric"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Enter 6-digit OTP code"
              className="w-full rounded-xl bg-slate-800 border border-slate-700 px-3 py-2.5 text-sm tracking-widest focus:outline-none focus:border-sky-400"
            />
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 py-2.5 text-sm font-medium text-slate-950"
            >
              {loading ? 'Verifying…' : 'Verify & Sync'}
            </button>
            <button
              type="button"
              onClick={() => setStep('email')}
              className="w-full text-xs text-slate-400 hover:text-slate-200 py-1"
            >
              Use a different email
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
