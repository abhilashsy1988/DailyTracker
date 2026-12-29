import React from 'react';

export default function SyncStatusBadge({ user, syncing, onClick }) {
  let label = 'Local only';
  let dotClass = 'bg-slate-400';
  let pillClass = 'border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700';

  if (syncing) {
    label = 'Syncing…';
    dotClass = 'bg-amber-400 animate-pulse';
    pillClass = 'border-amber-500/40 bg-amber-500/10 text-amber-200';
  } else if (user) {
    label = 'Synced';
    dotClass = 'bg-emerald-400';
    pillClass = 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20';
  }

  return (
    <button
      type="button"
      onClick={onClick}
      title={
        user
          ? `Signed in as ${user.email}. Click to manage Cloud Sync.`
          : 'Data is saved on this device only. Click to sign in for Cloud Sync.'
      }
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${pillClass}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotClass}`} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
