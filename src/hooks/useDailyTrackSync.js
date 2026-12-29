import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { migrateLocalToCloud, pullCloudToLocal } from '../lib/syncService';

export function useDailyTrackSync() {
  const [user, setUser] = useState(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        setSyncing(true);
        await migrateLocalToCloud(currentUser.id);
        await pullCloudToLocal(currentUser.id);
        setSyncing(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        setSyncing(true);
        await migrateLocalToCloud(currentUser.id);
        await pullCloudToLocal(currentUser.id);
        setSyncing(false);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  return { user, syncing, isSupabaseConfigured };
}
