import { supabase, isSupabaseConfigured } from './supabase';

const STORAGE_KEYS = {
  providers: 'dailytrack_providers',
  entries: 'dailytrack_entries',
  bills: 'dailytrack_bills',
  migratedFlag: (userId) => `dailytrack_migrated_${userId}`,
};

const readLocal = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
};

const writeLocal = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

export async function migrateLocalToCloud(userId) {
  if (!isSupabaseConfigured || !userId) return;
  if (localStorage.getItem(STORAGE_KEYS.migratedFlag(userId)) === 'true') return;

  const localProviders = readLocal(STORAGE_KEYS.providers).map((p) => ({
    ...p,
    id: String(p.id || crypto.randomUUID()),
    user_id: userId,
    updated_at: new Date().toISOString(),
  }));

  const localEntries = readLocal(STORAGE_KEYS.entries).map((e) => ({
    ...e,
    id: String(e.id || crypto.randomUUID()),
    user_id: userId,
    updated_at: new Date().toISOString(),
  }));

  const localBills = readLocal(STORAGE_KEYS.bills).map((b) => ({
    ...b,
    id: String(b.id || crypto.randomUUID()),
    user_id: userId,
    updated_at: new Date().toISOString(),
  }));

  if (localProviders.length) {
    await supabase.from('providers').upsert(localProviders, { onConflict: 'id' });
  }
  if (localEntries.length) {
    await supabase.from('daily_entries').upsert(localEntries, { onConflict: 'id' });
  }
  if (localBills.length) {
    await supabase.from('utility_bills').upsert(localBills, { onConflict: 'id' });
  }

  localStorage.setItem(STORAGE_KEYS.migratedFlag(userId), 'true');
}

export async function pullCloudToLocal(userId) {
  if (!isSupabaseConfigured || !userId) {
    return {
      providers: readLocal(STORAGE_KEYS.providers),
      entries: readLocal(STORAGE_KEYS.entries),
      bills: readLocal(STORAGE_KEYS.bills),
    };
  }

  const [providersRes, entriesRes, billsRes] = await Promise.all([
    supabase.from('providers').select('*').order('created_at', { ascending: true }),
    supabase.from('daily_entries').select('*').order('entry_date', { ascending: false }),
    supabase.from('utility_bills').select('*').order('billing_month', { ascending: false }),
  ]);

  const providers = providersRes.data || [];
  const entries = entriesRes.data || [];
  const bills = billsRes.data || [];

  writeLocal(STORAGE_KEYS.providers, providers);
  writeLocal(STORAGE_KEYS.entries, entries);
  writeLocal(STORAGE_KEYS.bills, bills);

  return { providers, entries, bills };
}

export async function saveDailyEntry(entry, userId) {
  const normalized = {
    ...entry,
    id: String(entry.id || crypto.randomUUID()),
    updated_at: new Date().toISOString(),
  };

  const current = readLocal(STORAGE_KEYS.entries);
  const next = [normalized, ...current.filter((item) => item.id !== normalized.id)];
  writeLocal(STORAGE_KEYS.entries, next);

  if (isSupabaseConfigured && userId) {
    const { error } = await supabase
      .from('daily_entries')
      .upsert({ ...normalized, user_id: userId }, { onConflict: 'id' });
    if (error) console.error('Supabase entry sync failed:', error.message);
  }

  return next;
}
