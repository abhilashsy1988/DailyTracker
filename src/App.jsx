import React, { useState } from 'react';
import { useDailyTrackSync } from './hooks/useDailyTrackSync';
import SyncStatusBadge from './components/SyncStatusBadge';
import OtpAuthModal from './components/OtpAuthModal';

export default function App() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const { user, syncing, isSupabaseConfigured } = useDailyTrackSync();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <h1 className="text-lg font-bold text-white">DailyTrack</h1>
        <SyncStatusBadge
          user={user}
          syncing={syncing}
          onClick={() => setAuthModalOpen(true)}
        />
      </header>

      <main className="max-w-3xl mx-auto p-4 space-y-4">
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <h2 className="text-sm font-semibold text-slate-200">Cloud Sync Status</h2>
          <p className="mt-1 text-xs text-slate-400">
            {isSupabaseConfigured
              ? 'Supabase client configured. Local entries mirror to Postgres when signed in.'
              : 'Running in local-only mode. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable cloud sync.'}
          </p>
        </section>
      </main>

      <OtpAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        syncing={syncing}
        isSupabaseConfigured={isSupabaseConfigured}
      />
    </div>
  );
}
