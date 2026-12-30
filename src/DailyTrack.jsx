import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from './lib/supabase.js';
import {
  LayoutDashboard, PlusCircle, Milk, Shirt, Users, Coffee, Receipt,
  Wallet, BarChart3, Settings, Sun, Moon, Home, Building2, Check,
  X, MessageCircle, MessageSquare, Phone, Edit3, Save, IndianRupee,
  Download, RotateCcw, AlertCircle, Calendar, ArrowUpRight, Trash2, LogOut, ShieldCheck
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell
} from 'recharts';

const STORAGE_KEY = 'dailytrack_state_v1';

const DEFAULT_STATE = {
  auth: { isLoggedIn: false, name: '', email: '', phone: '', provider: '' },
  mode: 'household',
  darkMode: false,
  budgets: { householdMonthly: 15000, officeMonthly: 25000, officeTeaDaily: 600 },
  subscription: {
    plan: 'free',
    priceInr: 10,
    billingCycle: 'monthly',
    status: 'inactive',
    startedAt: null,
    renewsAt: null,
    merchantUpiId: 'yourmerchant@upi',
    lastRef: '',
  },
  providers: [
    { id: 'p1', mode: 'household', name: 'Ramesh Dairy', service: 'Milk', phone: '9876543210', upiId: 'rameshdairy@upi', rate: 60, active: true },
    { id: 'p2', mode: 'household', name: 'Mohan Ironing', service: 'Ironing', phone: '9876543211', upiId: 'mohanironing@upi', rate: 8, active: true },
    { id: 'p3', mode: 'household', name: 'Sunita Tai', service: 'Maid', phone: '9876543212', upiId: 'sunitatai@upi', rate: 2500, active: true },
    { id: 'p4', mode: 'office', name: 'Sharma Tea Stall', service: 'Tea/Coffee', phone: '9876543213', upiId: 'sharmatea@upi', rate: 12, active: true },
  ],
  milkEntries: [
    { id: 'm1', date: '2026-12-25', slot: 'Morning', type: 'Cow Milk', qty: 2, rate: 60, status: 'Received', providerId: 'p1' },
    { id: 'm2', date: '2026-12-26', slot: 'Morning', type: 'Cow Milk', qty: 2, rate: 60, status: 'Received', providerId: 'p1' },
    { id: 'm3', date: '2026-12-27', slot: 'Morning', type: 'Buffalo Milk', qty: 1.5, rate: 70, status: 'Received', providerId: 'p1' },
  ],
  ironingEntries: [
    { id: 'i1', date: '2026-12-26', category: 'Shirt', given: 5, returned: 3, rate: 8, providerId: 'p2' },
    { id: 'i2', date: '2026-12-27', category: 'Trouser', given: 2, returned: 0, rate: 12, providerId: 'p2' },
  ],
  maidAttendance: [
    { id: 'a1', date: '2026-12-26', providerId: 'p3', status: 'Present' },
    { id: 'a2', date: '2026-12-27', providerId: 'p3', status: 'Present' },
  ],
  officeOrders: [
    { id: 'o1', date: '2026-12-27', item: 'Tea', qty: 10, rate: 12, department: 'Engineering', note: 'Morning standup', providerId: 'p4' },
    { id: 'o2', date: '2026-12-27', item: 'Coffee', qty: 5, rate: 15, department: 'Sales', note: 'Client call', providerId: 'p4' },
  ],
  utilityBills: [
    { id: 'b1', mode: 'household', category: 'Electricity', provider: 'MSEDCL', amount: 1850, dueDate: '2026-12-30', status: 'Unpaid' },
    { id: 'b2', mode: 'household', category: 'Broadband', provider: 'Airtel Xstream', amount: 999, dueDate: '2026-12-28', status: 'Paid' },
    { id: 'b3', mode: 'office', category: 'Office Internet', provider: 'JioFiber Business', amount: 2499, dueDate: '2026-12-31', status: 'Unpaid' },
  ],
  payments: [
    { id: 'pay1', mode: 'household', date: '2026-12-26', providerId: 'p1', amount: 120, method: 'UPI', ref: 'UPI-884122', note: 'Milk settlement' },
    { id: 'pay2', mode: 'office', date: '2026-12-27', providerId: 'p4', amount: 100, method: 'Cash', ref: 'CASH-01', note: 'Partial tea bill' },
  ],
};

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'];

const formatINR = (num) => `₹${Number(num || 0).toLocaleString('en-IN')}`;
const todayStr = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
};

const openWhatsApp = (phone, message) => {
  const clean = (phone || '').replace(/\D/g, '');
  if (!clean) return;
  const full = clean.length === 10 ? `91${clean}` : clean;
  window.open(`https://wa.me/${full}?text=${encodeURIComponent(message)}`, '_blank');
};

const openSms = (phone, message) => {
  const clean = (phone || '').replace(/\D/g, '');
  if (!clean) return;
  window.open(`sms:${clean}?body=${encodeURIComponent(message)}`, '_self');
};

const openUpiPayment = ({ upiId, name, amount, note }) => {
  const params = new URLSearchParams({
    pa: (upiId || '').trim(),
    pn: name || 'Vendor',
    am: String(Number(amount || 0).toFixed(2)),
    cu: 'INR',
    tn: note || 'DailyTrack Payment',
  });
  const link = document.createElement('a');
  link.href = `upi://pay?${params.toString()}`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export default function DailyTrack() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_STATE;
    } catch {
      return DEFAULT_STATE;
    }
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toast, setToast] = useState('');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const isDark = state.darkMode;
  const isHousehold = state.mode === 'household';

  const stats = useMemo(() => {
    const milkTotal = state.milkEntries
      .filter((m) => m.status !== 'Missed')
      .reduce((acc, m) => acc + m.qty * m.rate, 0);
    const ironingTotal = state.ironingEntries.reduce((acc, i) => acc + i.given * i.rate, 0);
    const pendingClothes = state.ironingEntries.reduce((acc, i) => acc + Math.max(0, i.given - i.returned), 0);
    const officeTeaTotal = state.officeOrders.reduce((acc, o) => acc + o.qty * o.rate, 0);
    const officeCups = state.officeOrders.reduce((acc, o) => acc + Number(o.qty), 0);

    const providerExpense = (p) => {
      if (p.service === 'Milk') return state.milkEntries.filter((m) => m.providerId === p.id && m.status !== 'Missed').reduce((s, m) => s + m.qty * m.rate, 0);
      if (p.service === 'Ironing') return state.ironingEntries.filter((i) => i.providerId === p.id).reduce((s, i) => s + i.given * i.rate, 0);
      if (p.service === 'Tea/Coffee') return state.officeOrders.filter((o) => o.providerId === p.id).reduce((s, o) => s + o.qty * o.rate, 0);
      return (state.serviceEntries || []).filter((x) => x.providerId === p.id).reduce((sum, x) => sum + x.qty * x.rate, 0);
    };

    const providerPaid = (pId) => state.payments.filter((pay) => pay.providerId === pId).reduce((s, pay) => s + Number(pay.amount), 0);

    const totalOutstanding = state.providers
      .filter((p) => p.mode === state.mode)
      .reduce((acc, p) => acc + Math.max(0, providerExpense(p) - providerPaid(p.id)), 0);

    return { milkTotal, ironingTotal, pendingClothes, officeTeaTotal, officeCups, providerExpense, providerPaid, totalOutstanding };
  }, [state]);

  const role = state.auth?.role;
  const isVendor = role === 'vendor';
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'daily', label: 'Daily Entries', icon: PlusCircle },
    { id: 'services', label: 'Services', icon: Milk },
    { id: 'providers', label: 'Providers', icon: Users },
    { id: 'office', label: 'Office Orders', icon: Coffee },
    { id: 'vendor', label: 'My Customers', icon: Users },
    { id: 'myvendors', label: 'My Vendors', icon: Users },
    { id: 'bills', label: 'Utility Bills', icon: Receipt },
    { id: 'payments', label: 'Payments', icon: Wallet },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ].filter((item) => (isVendor ? ['dashboard', 'vendor', 'settings'].includes(item.id) : item.id !== 'vendor'));

  const cardClass = isDark
    ? 'bg-slate-800 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const isLoggedIn = Boolean(state.auth?.isLoggedIn);
  const [recovering, setRecovering] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      const user = session?.user;
      setState((s) => ({
        ...s,
        auth: user
          ? { isLoggedIn: true, userId: user.id, role: user.user_metadata?.role || '', name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User', email: user.email || '', phone: '', provider: 'email' }
          : { isLoggedIn: false, name: '', email: '', phone: '', provider: '' },
      }));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => { setActiveTab('dashboard'); }, [state.auth?.userId, state.auth?.role]);

  const saveRole = async (value) => {
    const { error } = await supabase.auth.updateUser({ data: { role: value } });
    if (error) showToast(error.message);
  };

  if (recovering) {
    return (
      <form
        className="max-w-sm mx-auto p-6 space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const { error } = await supabase.auth.updateUser({ password: newPassword });
          if (error) showToast(error.message);
          else setRecovering(false);
        }}
      >
        <h1 className="font-bold text-lg">Set a new password</h1>
        <input type="password" minLength={6} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="border rounded-lg p-2 w-full" />
        <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold">Save Password</button>
        {toast && <p className="text-sm text-rose-500">{toast}</p>}
      </form>
    );
  }

  if (!isLoggedIn) {
    return (
      <LoginView
        isDark={isDark}
        onToggleDark={() => setState((s) => ({ ...s, darkMode: !s.darkMode }))}
        onLogin={({ name, email, phone, provider }) => {
          setState((s) => ({
            ...s,
            auth: { isLoggedIn: true, name: name || 'User', email: email || '', phone: phone || '', provider: provider || 'email' },
          }));
          showToast(`Welcome, ${name || 'User'}!`);
        }}
      />
    );
  }

  if (!role) {
    return (
      <div className="max-w-sm mx-auto p-6 space-y-3">
        <h1 className="font-bold text-lg">How will you use DailyTrack?</h1>
        <button type="button" onClick={() => saveRole('customer')} className="w-full p-3 rounded-xl bg-blue-600 text-white font-semibold">I am a Customer</button>
        <button type="button" onClick={() => saveRole('vendor')} className="w-full p-3 rounded-xl bg-emerald-600 text-white font-semibold">I am a Vendor</button>
        {toast && <p className="text-sm text-rose-500">{toast}</p>}
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col md:flex-row ${isDark ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Sidebar */}
      <aside className={`w-full md:w-64 border-b md:border-b-0 md:border-r flex-shrink-0 ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="p-4 flex items-center justify-between border-b border-slate-200/20">
          <div className="flex items-center gap-2 font-bold text-lg text-blue-600">
            <Wallet className="w-6 h-6" />
            <span>DailyTrack</span>
          </div>
          <button
            onClick={() => setState((s) => ({ ...s, darkMode: !s.darkMode }))}
            className={`p-2 rounded-lg ${isDark ? 'bg-slate-800 text-amber-400' : 'bg-slate-100 text-slate-600'}`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {!isVendor && (
        <>
        {/* Mode Switcher */}
        <div className="p-3">
          <div className={`grid grid-cols-2 p-1 rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
            <button
              onClick={() => setState((s) => ({ ...s, mode: 'household' }))}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition ${isHousehold ? 'bg-blue-600 text-white shadow' : 'text-slate-500'}`}
            >
              <Home className="w-3.5 h-3.5" /> Household
            </button>
            <button
              onClick={() => setState((s) => ({ ...s, mode: 'office' }))}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition ${!isHousehold ? 'bg-blue-600 text-white shadow' : 'text-slate-500'}`}
            >
              <Building2 className="w-3.5 h-3.5" /> Office
            </button>
          </div>
        </div>
        </>
        )}

        <nav className="px-3 pb-4 flex md:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : isDark
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-200/20 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">{state.auth?.name || 'User'}</p>
            <p className="text-[11px] text-slate-500 truncate">{state.auth?.email || (state.auth?.phone ? `+91 ${state.auth.phone}` : '')}</p>
          </div>
          <button
            onClick={async () => {
              try {
                await supabase.auth.signOut();
              } catch {}
              setState((s) => ({ ...s, auth: { isLoggedIn: false, name: '', email: '', phone: '', provider: '' } }));
              showToast('Logged out successfully');
            }}
            title="Logout"
            className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 flex-shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        {toast && (
          <div className="fixed bottom-4 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2">
            <Check className="w-4 h-4" /> {toast}
          </div>
        )}

        {activeTab === 'dashboard' && isVendor && (
          <VendorDashboard state={state} cardClass={cardClass} onOpen={() => setActiveTab('vendor')} />
        )}

        {activeTab === 'dashboard' && !isVendor && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold">{isHousehold ? 'Household Dashboard' : 'Office Dashboard'}</h1>
              <p className="text-sm text-slate-500">Live summary of your recurring services, consumption & dues</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {isHousehold ? (
                <>
                  <StatCard title="Milk Expense" value={formatINR(stats.milkTotal)} sub="Recorded deliveries" cardClass={cardClass} />
                  <StatCard title="Ironing Expense" value={formatINR(stats.ironingTotal)} sub={`${stats.pendingClothes} clothes pending`} cardClass={cardClass} />
                  <StatCard title="Outstanding Dues" value={formatINR(stats.totalOutstanding)} sub="Payable to providers" cardClass={cardClass} highlight />
                  <StatCard title="Unpaid Bills" value={formatINR(state.utilityBills.filter((b) => b.mode === 'household' && b.status === 'Unpaid').reduce((s, b) => s + b.amount, 0))} sub="Upcoming utilities" cardClass={cardClass} />
                </>
              ) : (
                <>
                  <StatCard title="Tea & Coffee Expense" value={formatINR(stats.officeTeaTotal)} sub={`${stats.officeCups} total cups`} cardClass={cardClass} />
                  <StatCard title="Vendor Outstanding" value={formatINR(stats.totalOutstanding)} sub="Pending vendor dues" cardClass={cardClass} highlight />
                  <StatCard title="Office Bills Due" value={formatINR(state.utilityBills.filter((b) => b.mode === 'office' && b.status === 'Unpaid').reduce((s, b) => s + b.amount, 0))} sub="Internet & utilities" cardClass={cardClass} />
                  <StatCard title="Monthly Budget" value={formatINR(state.budgets.officeMonthly)} sub="Configured limit" cardClass={cardClass} />
                </>
              )}
            </div>
            <VendorDues state={state} cardClass={cardClass} onOpen={() => setActiveTab('myvendors')} />
          </div>
        )}

        {activeTab === 'daily' && (
          <DailyEntriesView state={state} setState={setState} cardClass={cardClass} showToast={showToast} />
        )}

        {activeTab === 'services' && (
          <ServicesView state={state} cardClass={cardClass} />
        )}

        {activeTab === 'providers' && (
          <ProvidersView state={state} setState={setState} stats={stats} cardClass={cardClass} showToast={showToast} />
        )}

        {activeTab === 'office' && (
          <OfficeOrdersView state={state} setState={setState} cardClass={cardClass} showToast={showToast} />
        )}

        {activeTab === 'vendor' && (
          <VendorView state={state} setState={setState} cardClass={cardClass} showToast={showToast} />
        )}

        {activeTab === 'myvendors' && (
          <MyVendorsView state={state} cardClass={cardClass} showToast={showToast} />
        )}

        {activeTab === 'bills' && (
          <UtilityBillsView state={state} setState={setState} cardClass={cardClass} showToast={showToast} />
        )}

        {activeTab === 'payments' && (
          <PaymentsView state={state} setState={setState} cardClass={cardClass} showToast={showToast} />
        )}

        {activeTab === 'reports' && (
          <ReportsView state={state} stats={stats} cardClass={cardClass} />
        )}

        {activeTab === 'settings' && (
          <button type="button" onClick={() => saveRole(isVendor ? 'customer' : 'vendor')} className="mb-4 text-sm font-semibold text-blue-600">
            Switch to {isVendor ? 'Customer' : 'Vendor'} account
          </button>
        )}

        {activeTab === 'settings' && (
          <SettingsView state={state} setState={setState} DEFAULT_STATE={DEFAULT_STATE} cardClass={cardClass} showToast={showToast} />
        )}
      </main>
    </div>
  );
}

function StatCard({ title, value, sub, cardClass, highlight }) {
  return (
    <div className={`p-5 rounded-2xl border ${cardClass}`}>
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{title}</p>
      <p className={`text-2xl font-bold mt-1 ${highlight ? 'text-rose-500' : ''}`}>{value}</p>
      <p className="text-xs text-slate-400 mt-1">{sub}</p>
    </div>
  );
}

function OtherServiceEntry({ state, setState, cardClass, showToast }) {
  const [form, setForm] = useState({ service: '', date: todayStr(), providerId: '', status: 'Present', qty: 1, rate: '' });
  const checked = state.providers.filter((p) => p.mode === state.mode && p.showInDaily !== false && !['Milk', 'Ironing', 'Tea/Coffee'].includes(p.service));
  const services = [...new Set(checked.map((p) => p.service))];
  const service = services.includes(form.service) ? form.service : services[0] || '';
  const isMaid = service === 'Maid';
  const providers = checked.filter((p) => p.service === service);
  const provider = providers.find((p) => p.id === form.providerId) || providers[0];
  const rate = form.rate === '' ? provider?.rate ?? '' : form.rate;
  const nameOf = (id) => state.providers.find((p) => p.id === id)?.name || 'Unknown';
  const inMode = (x) => state.providers.find((p) => p.id === x.providerId)?.mode === state.mode;

  const entries = [
    ...(state.maidAttendance || []).filter(inMode).map((x) => ({ ...x, key: 'maidAttendance', label: `Maid: ${x.status}` })),
    ...(state.serviceEntries || []).filter(inMode).map((x) => ({ ...x, key: 'serviceEntries', label: `${x.service}: ${x.qty} × ${formatINR(x.rate)} = ${formatINR(x.qty * x.rate)}` })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);

  const handleSave = (e) => {
    e.preventDefault();
    if (!provider) {
      showToast('Tick a provider in the Providers tab first');
      return;
    }
    if (!form.date || (!isMaid && !(Number(form.qty) > 0 && Number(rate) > 0))) {
      showToast('Enter date, quantity and rate');
      return;
    }
    const key = isMaid ? 'maidAttendance' : 'serviceEntries';
    const base = { id: `s_${Date.now()}`, date: form.date, providerId: provider.id };
    const entry = isMaid ? { ...base, status: form.status } : { ...base, service, qty: Number(form.qty), rate: Number(rate) };
    setState((s) => {
      // one attendance record per maid per day
      const old = (s[key] || []).filter((x) => !(isMaid && x.date === entry.date && x.providerId === entry.providerId));
      return { ...s, [key]: [entry, ...old] };
    });
    showToast(`${service} entry saved`);
  };

  const field = 'border rounded-lg p-2 text-sm text-slate-900';

  return (
    <form onSubmit={handleSave} className={`p-5 rounded-2xl border space-y-4 ${cardClass}`}>
      <h2 className="font-bold flex items-center gap-2"><PlusCircle className="w-5 h-5 text-emerald-600" /> Maid, Water Can & Other Services</h2>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <select aria-label="Service" value={service} onChange={(e) => setForm({ ...form, service: e.target.value, providerId: '', rate: '' })} className={field}>
          {services.length === 0 && <option value="">Tick a provider first</option>}
          {services.map((x) => <option key={x}>{x}</option>)}
        </select>
        <input aria-label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={field} />
        <select aria-label="Provider" value={provider?.id || ''} onChange={(e) => setForm({ ...form, providerId: e.target.value, rate: '' })} className={field}>
          {providers.length === 0 && <option value="">No provider yet</option>}
          {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {isMaid ? (
          <select aria-label="Attendance" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={field}>
            <option>Present</option><option>Absent</option><option>Half Day</option>
          </select>
        ) : (
          <>
            <input aria-label="Quantity" type="number" min="0" step="any" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} placeholder="Qty" className={field} />
            <input aria-label="Rate" type="number" min="0" step="any" value={rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} placeholder="Rate (₹)" className={field} />
          </>
        )}
      </div>
      <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold">Save Entry</button>
      {entries.map((x) => (
        <div key={x.id} className="flex justify-between gap-3 text-sm border-t border-slate-200/30 pt-2">
          <span>{x.date} • {nameOf(x.providerId)} • {x.label}</span>
          <button type="button" onClick={() => setState((s) => ({ ...s, [x.key]: s[x.key].filter((y) => y.id !== x.id) }))} className="text-xs text-rose-500 font-semibold">Delete</button>
        </div>
      ))}
    </form>
  );
}

function DailyEntriesView({ state, setState, cardClass, showToast }) {
  const milkProvider = state.providers.find((p) => p.service === 'Milk' && p.mode === state.mode && p.showInDaily !== false);
  const ironProvider = state.providers.find((p) => p.service === 'Ironing' && p.mode === state.mode && p.showInDaily !== false);
  const [milk, setMilk] = useState({ date: todayStr(), slot: 'Morning', type: 'Cow Milk', qty: 2, rate: 60, status: 'Received', notify: 'both' });
  const [lastMilkMsg, setLastMilkMsg] = useState(null);
  const [iron, setIron] = useState({ date: todayStr(), category: 'Shirt', given: 5, returned: 0, rate: 8, notify: 'both' });
  const [lastIronMsg, setLastIronMsg] = useState(null);

  const handleMilkSave = (e) => {
    e.preventDefault();
    const entry = { ...milk, id: `m_${Date.now()}`, qty: Number(milk.qty), rate: Number(milk.rate), providerId: milkProvider?.id || 'p1' };
    setState((s) => ({ ...s, milkEntries: [entry, ...s.milkEntries] }));
    const msg = `Milk Entry (${entry.date} - ${entry.slot}): ${entry.qty} L ${entry.type}, Status: ${entry.status}, Amt: ₹${entry.qty * entry.rate}`;
    setLastMilkMsg({ phone: milkProvider?.phone || '', msg });
    if (milk.notify === 'whatsapp' || milk.notify === 'both') openWhatsApp(milkProvider?.phone, msg);
    if (milk.notify === 'sms' || milk.notify === 'both') openSms(milkProvider?.phone, msg);
    showToast('Milk delivery recorded!');
  };

  const handleIronSave = (e) => {
    e.preventDefault();
    const entry = { ...iron, id: `i_${Date.now()}`, given: Number(iron.given), returned: Number(iron.returned), rate: Number(iron.rate), providerId: ironProvider?.id || 'p2' };
    setState((s) => ({ ...s, ironingEntries: [entry, ...s.ironingEntries] }));
    const msg = `Ironing Entry (${entry.date}): ${entry.given} ${entry.category}(s) handed over @ ₹${entry.rate}/pc = ₹${entry.given * entry.rate}`;
    setLastIronMsg({ phone: ironProvider?.phone || '', msg });
    if (iron.notify === 'whatsapp' || iron.notify === 'both') openWhatsApp(ironProvider?.phone, msg);
    if (iron.notify === 'sms' || iron.notify === 'both') openSms(ironProvider?.phone, msg);
    showToast('Ironing entry recorded!');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Smart Daily Entry</h1>

      <OtherServiceEntry state={state} setState={setState} cardClass={cardClass} showToast={showToast} />

      {/* Milk Form */}
      {milkProvider && (
      <form onSubmit={handleMilkSave} className={`p-5 rounded-2xl border space-y-4 ${cardClass}`}>
        <h2 className="font-bold flex items-center gap-2"><Milk className="w-5 h-5 text-blue-600" /> Milk Delivery</h2>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          <input type="date" value={milk.date} onChange={(e) => setMilk({ ...milk, date: e.target.value })} className="border rounded-lg p-2 text-sm text-slate-900" />
          <select value={milk.slot} onChange={(e) => setMilk({ ...milk, slot: e.target.value })} className="border rounded-lg p-2 text-sm text-slate-900">
            <option>Morning</option><option>Evening</option>
          </select>
          <select value={milk.type} onChange={(e) => setMilk({ ...milk, type: e.target.value })} className="border rounded-lg p-2 text-sm text-slate-900">
            <option>Cow Milk</option><option>Buffalo Milk</option><option>Toned</option>
          </select>
          <input type="number" step="0.5" value={milk.qty} onChange={(e) => setMilk({ ...milk, qty: e.target.value })} placeholder="Qty (L)" className="border rounded-lg p-2 text-sm text-slate-900" />
          <input type="number" value={milk.rate} onChange={(e) => setMilk({ ...milk, rate: e.target.value })} placeholder="Rate (₹)" className="border rounded-lg p-2 text-sm text-slate-900" />
          <select value={milk.status} onChange={(e) => setMilk({ ...milk, status: e.target.value })} className="border rounded-lg p-2 text-sm text-slate-900">
            <option>Received</option><option>Missed</option><option>Extra</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select value={milk.notify} onChange={(e) => setMilk({ ...milk, notify: e.target.value })} className="border rounded-lg p-2 text-xs text-slate-900">
            <option value="both">Notify: WhatsApp & SMS</option>
            <option value="whatsapp">Notify: WhatsApp only</option>
            <option value="sms">Notify: SMS only</option>
            <option value="none">Do not notify</option>
          </select>
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold">Save Milk Entry</button>
        </div>
        {lastMilkMsg && (
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => openWhatsApp(lastMilkMsg.phone, lastMilkMsg.msg)} className="text-xs px-3 py-1.5 bg-emerald-600 text-white rounded-lg flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp Again</button>
            <button type="button" onClick={() => openSms(lastMilkMsg.phone, lastMilkMsg.msg)} className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> Send SMS</button>
          </div>
        )}
      </form>
      )}

      {/* Ironing Form */}
      {ironProvider && (
      <form onSubmit={handleIronSave} className={`p-5 rounded-2xl border space-y-4 ${cardClass}`}>
        <h2 className="font-bold flex items-center gap-2"><Shirt className="w-5 h-5 text-indigo-600" /> Hand Over Ironing</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <input type="date" value={iron.date} onChange={(e) => setIron({ ...iron, date: e.target.value })} className="border rounded-lg p-2 text-sm text-slate-900" />
          <select value={iron.category} onChange={(e) => setIron({ ...iron, category: e.target.value })} className="border rounded-lg p-2 text-sm text-slate-900">
            <option>Shirt</option><option>Trouser</option><option>Jeans</option><option>T-shirt</option><option>Kurta</option><option>Saree</option><option>Bedsheet</option><option>Other</option>
          </select>
          <input type="number" value={iron.given} onChange={(e) => setIron({ ...iron, given: e.target.value })} placeholder="Given" className="border rounded-lg p-2 text-sm text-slate-900" />
          <input type="number" value={iron.returned} onChange={(e) => setIron({ ...iron, returned: e.target.value })} placeholder="Returned" className="border rounded-lg p-2 text-sm text-slate-900" />
          <input type="number" value={iron.rate} onChange={(e) => setIron({ ...iron, rate: e.target.value })} placeholder="Rate (₹)" className="border rounded-lg p-2 text-sm text-slate-900" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <select value={iron.notify} onChange={(e) => setIron({ ...iron, notify: e.target.value })} className="border rounded-lg p-2 text-xs text-slate-900">
            <option value="both">Notify: WhatsApp & SMS</option>
            <option value="whatsapp">Notify: WhatsApp only</option>
            <option value="sms">Notify: SMS only</option>
            <option value="none">Do not notify</option>
          </select>
          <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold">Save Ironing Entry</button>
        </div>
        {lastIronMsg && (
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => openWhatsApp(lastIronMsg.phone, lastIronMsg.msg)} className="text-xs px-3 py-1.5 bg-emerald-600 text-white rounded-lg flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> WhatsApp Again</button>
            <button type="button" onClick={() => openSms(lastIronMsg.phone, lastIronMsg.msg)} className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> Send SMS</button>
          </div>
        )}

        {/* Cloth Pickup Intimation */}
        <div className="pt-3 border-t border-slate-200/30 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Cloth Pickup Intimation</p>
            <p className="text-xs text-slate-400">Notify {ironProvider?.name || 'ironing vendor'} to come pick up clothes for ironing</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const msg = `Hi ${ironProvider?.name || 'Sir'}, please come to pick up clothes for ironing today (${iron.date}). Approx ${iron.given} ${iron.category}(s). Thank you!`;
                openWhatsApp(ironProvider?.phone, msg);
                showToast('Opening WhatsApp pickup request');
              }}
              className="text-xs px-3 py-1.5 bg-emerald-600 text-white rounded-lg flex items-center gap-1 font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Pickup WhatsApp
            </button>
            <button
              type="button"
              onClick={() => {
                const msg = `Hi ${ironProvider?.name || 'Sir'}, please come to pick up clothes for ironing today (${iron.date}). Approx ${iron.given} ${iron.category}(s). Thank you!`;
                openSms(ironProvider?.phone, msg);
                showToast('Opening SMS pickup request');
              }}
              className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg flex items-center gap-1 font-semibold"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Pickup SMS
            </button>
          </div>
        </div>
      </form>
      )}
    </div>
  );
}

function ServicesView({ state, cardClass }) {
  const milkProvider = state.providers.find((p) => p.service === 'Milk');
  const ironProvider = state.providers.find((p) => p.service === 'Ironing');
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Services Statement</h1>
      <div className={`p-5 rounded-2xl border overflow-x-auto ${cardClass}`}>
        <h2 className="font-bold mb-3">Milk Tracker</h2>
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200/30 text-slate-500">
            <tr><th className="py-2">Date</th><th>Slot</th><th>Type</th><th>Qty</th><th>Rate</th><th>Amount</th><th>Status</th><th>Notify</th></tr>
          </thead>
          <tbody>
            {state.milkEntries.map((m) => {
              const amt = m.status === 'Missed' ? 0 : m.qty * m.rate;
              const msg = `Milk (${m.date} ${m.slot}): ${m.qty}L ${m.type}, ${m.status}, ₹${amt}`;
              return (
                <tr key={m.id} className="border-b border-slate-200/20">
                  <td className="py-2">{m.date}</td><td>{m.slot}</td><td>{m.type}</td><td>{m.qty} L</td><td>₹{m.rate}</td><td className="font-semibold">₹{amt}</td><td>{m.status}</td>
                  <td className="flex gap-1 py-2">
                    <button onClick={() => openWhatsApp(milkProvider?.phone, msg)} className="p-1.5 bg-emerald-600 text-white rounded"><MessageCircle className="w-3.5 h-3.5" /></button>
                    <button onClick={() => openSms(milkProvider?.phone, msg)} className="p-1.5 bg-blue-600 text-white rounded"><MessageSquare className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className={`p-5 rounded-2xl border overflow-x-auto ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="font-bold">Ironing / Press Tracker</h2>
          <div className="flex gap-2">
            <button
              onClick={() => openWhatsApp(ironProvider?.phone, `Hi ${ironProvider?.name || 'Sir'}, please come to pick up clothes for ironing today (${todayStr()}). Thank you!`)}
              className="text-xs px-2.5 py-1.5 bg-emerald-600 text-white rounded-lg flex items-center gap-1 font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Request Pickup (WA)
            </button>
            <button
              onClick={() => openSms(ironProvider?.phone, `Hi ${ironProvider?.name || 'Sir'}, please come to pick up clothes for ironing today (${todayStr()}). Thank you!`)}
              className="text-xs px-2.5 py-1.5 bg-blue-600 text-white rounded-lg flex items-center gap-1 font-semibold"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Request Pickup (SMS)
            </button>
          </div>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200/30 text-slate-500">
            <tr><th className="py-2">Date</th><th>Category</th><th>Given</th><th>Returned</th><th>Pending</th><th>Amount</th><th>Notify</th></tr>
          </thead>
          <tbody>
            {state.ironingEntries.map((i) => {
              const pending = Math.max(0, i.given - i.returned);
              const amt = i.given * i.rate;
              const msg = `Ironing (${i.date}): ${i.category} Given ${i.given}, Pending ${pending}, ₹${amt}`;
              return (
                <tr key={i.id} className="border-b border-slate-200/20">
                  <td className="py-2">{i.date}</td><td>{i.category}</td><td>{i.given}</td><td>{i.returned}</td><td className="text-amber-500 font-semibold">{pending}</td><td className="font-semibold">₹{amt}</td>
                  <td className="flex gap-1 py-2">
                    <button onClick={() => openWhatsApp(ironProvider?.phone, msg)} className="p-1.5 bg-emerald-600 text-white rounded"><MessageCircle className="w-3.5 h-3.5" /></button>
                    <button onClick={() => openSms(ironProvider?.phone, msg)} className="p-1.5 bg-blue-600 text-white rounded"><MessageSquare className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProvidersView({ state, setState, stats, cardClass, showToast }) {
  const [editingId, setEditingId] = useState(null);
  const [editPhone, setEditPhone] = useState('');
  const [editUpi, setEditUpi] = useState('');
  const [payingId, setPayingId] = useState(null);
  const [payAmt, setPayAmt] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProvider, setNewProvider] = useState({
    name: '',
    service: state.mode === 'office' ? 'Tea/Coffee' : 'Milk',
    phone: '',
    upiId: '',
    rate: '',
  });

  const visible = state.providers.filter((p) => p.mode === state.mode);

  const handleAddProvider = (e) => {
    e.preventDefault();
    if (!newProvider.name.trim()) return;
    const providerObj = {
      id: `p_${Date.now()}`,
      mode: state.mode,
      name: newProvider.name.trim(),
      service: newProvider.service.trim() || 'Other',
      phone: newProvider.phone.replace(/\D/g, ''),
      upiId: newProvider.upiId.trim(),
      rate: Number(newProvider.rate) || 0,
      active: true,
      showInDaily: newProvider.showInDaily !== false,
    };
    setState((s) => ({ ...s, providers: [providerObj, ...s.providers] }));
    setNewProvider({
      name: '',
      service: state.mode === 'office' ? 'Tea/Coffee' : 'Milk',
      phone: '',
      upiId: '',
      rate: '',
    });
    setShowAddForm(false);
    showToast(`${providerObj.name} added to providers!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Service Providers</h1>
          <p className="text-sm text-slate-500">Manage vendors, UPI IDs & dues for {state.mode === 'household' ? 'Household' : 'Office'} mode</p>
        </div>
        <button
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
          {showAddForm ? 'Cancel' : 'Add Provider'}
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddProvider} className={`p-5 rounded-2xl border space-y-4 ${cardClass}`}>
          <h2 className="font-bold text-base">Add New Service Provider</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Provider Name *</label>
              <input
                type="text"
                required
                value={newProvider.name}
                onChange={(e) => setNewProvider({ ...newProvider, name: e.target.value })}
                placeholder="e.g. Joshi Water Supply"
                className="w-full border rounded-lg p-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Service Type</label>
              <select
                value={newProvider.service}
                onChange={(e) => setNewProvider({ ...newProvider, service: e.target.value })}
                className="w-full border rounded-lg p-2 text-sm text-slate-900"
              >
                <option>Milk</option>
                <option>Ironing</option>
                <option>Maid</option>
                <option>Tea/Coffee</option>
                <option>Water Can</option>
                <option>Newspaper</option>
                <option>Car Wash</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Phone Number</label>
              <input
                type="tel"
                maxLength={10}
                value={newProvider.phone}
                onChange={(e) => setNewProvider({ ...newProvider, phone: e.target.value.replace(/\D/g, '') })}
                placeholder="9876543210"
                className="w-full border rounded-lg p-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">UPI ID</label>
              <input
                type="text"
                value={newProvider.upiId}
                onChange={(e) => setNewProvider({ ...newProvider, upiId: e.target.value })}
                placeholder="vendor@upi"
                className="w-full border rounded-lg p-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Default Rate (₹)</label>
              <input
                type="number"
                value={newProvider.rate}
                onChange={(e) => setNewProvider({ ...newProvider, rate: e.target.value })}
                placeholder="e.g. 50"
                className="w-full border rounded-lg p-2 text-sm text-slate-900"
              />
            </div>
          </div>
          {newProvider.service !== 'Tea/Coffee' && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={newProvider.showInDaily !== false}
                onChange={(e) => setNewProvider({ ...newProvider, showInDaily: e.target.checked })}
              />
              Add to Smart Daily Entry
            </label>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700"
            >
              <Save className="w-4 h-4" /> Save Provider
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((p) => {
          const due = Math.max(0, stats.providerExpense(p) - stats.providerPaid(p.id));
          return (
            <div key={p.id} className={`p-5 rounded-2xl border space-y-3 ${cardClass}`}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-lg">{p.name}</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">{p.service}</span>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Outstanding</p>
                  <p className={`font-bold ${due > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{formatINR(due)}</p>
                </div>
              </div>

              {p.service !== 'Tea/Coffee' && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={p.showInDaily !== false}
                    onChange={(e) => setState((s) => ({
                      ...s,
                      providers: s.providers.map((item) => item.id === p.id ? { ...item, showInDaily: e.target.checked } : item),
                    }))}
                  />
                  Add to Smart Daily Entry
                </label>
              )}

              {editingId === p.id ? (
                <div className="space-y-2">
                  <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="Phone" className="w-full border rounded-lg p-2 text-sm text-slate-900" />
                  <input value={editUpi} onChange={(e) => setEditUpi(e.target.value)} placeholder="UPI ID (e.g. name@upi)" className="w-full border rounded-lg p-2 text-sm text-slate-900" />
                  <button
                    onClick={() => {
                      setState((s) => ({
                        ...s,
                        providers: s.providers.map((item) => item.id === p.id ? { ...item, phone: editPhone, upiId: editUpi } : item),
                      }));
                      setEditingId(null);
                      showToast('Vendor details saved');
                    }}
                    className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <div className="text-sm text-slate-500 flex items-center justify-between">
                  <div>
                    <p className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {p.phone || 'No phone'}</p>
                    <p className="text-xs mt-0.5">UPI: {p.upiId || 'Not set'}</p>
                  </div>
                  <button onClick={() => { setEditingId(p.id); setEditPhone(p.phone || ''); setEditUpi(p.upiId || ''); }} className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"><Edit3 className="w-4 h-4" /></button>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => openUpiPayment({ upiId: p.upiId, name: p.name, amount: due || p.rate, note: `DailyTrack - ${p.service}` })}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold"
                >
                  Pay via BHIM / UPI
                </button>
                <button
                  onClick={() => { setPayingId(payingId === p.id ? null : p.id); setPayAmt(String(due || p.rate)); }}
                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold"
                >
                  Record Payment
                </button>
              </div>

              {payingId === p.id && (
                <div className="flex gap-2 pt-2">
                  <input type="number" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} className="border rounded-lg p-1.5 text-sm w-28 text-slate-900" />
                  <button
                    onClick={() => {
                      const amt = Number(payAmt);
                      if (!amt) return;
                      setState((s) => ({
                        ...s,
                        payments: [{ id: `pay_${Date.now()}`, mode: s.mode, date: todayStr(), providerId: p.id, amount: amt, method: 'UPI', ref: `UPI-${Date.now().toString().slice(-6)}`, note: 'Quick pay' }, ...s.payments],
                      }));
                      setPayingId(null);
                      showToast(`Paid ₹${amt} to ${p.name}`);
                    }}
                    className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold"
                  >
                    Confirm
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RoleChoice({ role, onChange }) {
  return (
    <div role="radiogroup" aria-label="Account type" className="grid grid-cols-2 gap-2">
      {[['customer', 'Customer'], ['vendor', 'Vendor']].map(([value, label]) => (
        <button key={value} type="button" role="radio" aria-checked={role === value} onClick={() => onChange(value)} className={`py-2 rounded-xl border text-sm font-semibold ${role === value ? 'bg-blue-600 text-white border-blue-600' : 'text-slate-500'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

const balanceOf = (rows) => rows.reduce((sum, r) => sum + (r.type === 'order' ? r.qty * r.rate : -r.amount), 0);

function VendorDashboard({ state, cardClass, onOpen }) {
  const { customers, records, error } = useSharedData(state.auth?.userId);
  const mine = customers.filter((c) => c.vendor_id === state.auth?.userId);
  const ids = new Set(mine.map((c) => c.id));
  const rows = records.filter((r) => ids.has(r.customer_id));
  const today = todayStr();
  const sum = (list) => list.reduce((total, r) => total + r.qty * r.rate, 0);
  const orders = rows.filter((r) => r.type === 'order');
  const dues = mine.map((c) => ({ ...c, due: balanceOf(rows.filter((r) => r.customer_id === c.id)) })).filter((c) => c.due > 0).sort((a, b) => b.due - a.due);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Vendor Dashboard</h1>
      {error && <p className="text-sm text-rose-500">{error}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Customers" value={mine.length} sub="Added by you" cardClass={cardClass} />
        <StatCard title="Today's Orders" value={formatINR(sum(orders.filter((r) => r.date === today)))} sub={`${orders.filter((r) => r.date === today).length} entries`} cardClass={cardClass} />
        <StatCard title="This Month's Sales" value={formatINR(sum(orders.filter((r) => r.date.startsWith(today.slice(0, 7)))))} sub="Orders marked" cardClass={cardClass} />
        <StatCard title="To Collect" value={formatINR(dues.reduce((total, c) => total + c.due, 0))} sub={`${dues.length} customers`} cardClass={cardClass} highlight />
      </div>
      <div className={`p-5 rounded-2xl border space-y-2 ${cardClass}`}>
        <h2 className="font-bold">Pending payments</h2>
        {dues.length === 0 && <p className="text-sm text-slate-500">Nothing pending.</p>}
        {dues.map((c) => <p key={c.id} className="flex justify-between text-sm"><span>{c.name}</span><span>{formatINR(c.due)}</span></p>)}
        <button type="button" onClick={onOpen} className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold">Mark Orders</button>
      </div>
    </div>
  );
}

function VendorDues({ state, cardClass, onOpen }) {
  const { customers, records, error } = useSharedData(state.auth?.userId);
  const ids = new Set(customers.filter((c) => c.customer_user_id === state.auth?.userId).map((c) => c.id));
  return (
    <div className={`p-5 rounded-2xl border ${cardClass}`}>
      <p className="font-bold">Due to linked vendors: {formatINR(balanceOf(records.filter((r) => ids.has(r.customer_id))))}</p>
      {error && <p className="text-sm text-rose-500">{error}</p>}
      <button type="button" onClick={onOpen} className="text-sm font-semibold text-blue-600">View My Vendors</button>
    </div>
  );
}

function useSharedData(userId) {
  const [data, setData] = useState({ customers: [], records: [], error: '' });
  const reload = async () => {
    const [c, r] = await Promise.all([
      supabase.from('vendor_customers').select('*').order('created_at'),
      supabase.from('vendor_records').select('*').order('date', { ascending: false }),
    ]);
    const error = c.error || r.error;
    setData({ customers: c.data || [], records: r.data || [], error: error ? `Could not load: ${error.message}` : '' });
  };
  useEffect(() => { reload(); }, [userId]);
  return { ...data, reload };
}

function MyVendorsView({ state, cardClass, showToast }) {
  const [code, setCode] = useState('');
  const { customers, records, error, reload } = useSharedData(state.auth?.userId);
  const links = customers.filter((c) => c.customer_user_id === state.auth?.userId);

  const join = async (e) => {
    e.preventDefault();
    const { data, error: err } = await supabase.rpc('claim_vendor_invite', { code });
    if (err || !data) return showToast(err?.message || 'Code is invalid or already used');
    setCode('');
    await reload();
    showToast('Vendor added');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Vendors</h1>
      {error && <p className="text-sm text-rose-500">{error}</p>}
      <form onSubmit={join} className={`p-5 rounded-2xl border flex gap-3 ${cardClass}`}>
        <input aria-label="Invite code" placeholder="Invite code from vendor" value={code} onChange={(e) => setCode(e.target.value)} className="border rounded-lg p-2 text-sm text-slate-900 w-full" />
        <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold">Join</button>
      </form>
      <button type="button" onClick={reload} className="text-sm text-blue-600 font-semibold">Refresh</button>
      {links.map((v) => {
        const rows = records.filter((r) => r.customer_id === v.id);
        const due = rows.reduce((sum, r) => sum + (r.type === 'order' ? r.qty * r.rate : -r.amount), 0);
        return (
          <div key={v.id} className={`p-5 rounded-2xl border space-y-2 ${cardClass}`}>
            <h2 className="font-bold">{v.vendor_name || 'Vendor'} • Due {formatINR(due)}</h2>
            {rows.map((r) => (
              <p key={r.id} className="text-sm border-t border-slate-200/30 pt-2">
                {r.date} • {r.type === 'order' ? `${r.item || 'Order'}: ${r.qty} × ${formatINR(r.rate)} = ${formatINR(r.qty * r.rate)}` : `Paid ${formatINR(r.amount)}`}
              </p>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function VendorView({ state, setState, cardClass, showToast }) {
  const emptyCustomer = { name: '', phone: '', item: '', rate: '' };
  const [customer, setCustomer] = useState(emptyCustomer);
  const [selectedId, setSelectedId] = useState('');
  const [order, setOrder] = useState({ date: todayStr(), qty: 1, rate: '' });
  const [paid, setPaid] = useState('');

  const { customers: allCustomers, records, error, reload } = useSharedData(state.auth?.userId);
  const customers = allCustomers.filter((c) => c.vendor_id === state.auth?.userId);
  const selected = customers.find((c) => c.id === selectedId) || customers[0];
  const balance = (id) => records.filter((r) => r.customer_id === id).reduce((sum, r) => sum + (r.type === 'order' ? r.qty * r.rate : -r.amount), 0);
  const history = records.filter((r) => r.customer_id === selected?.id).sort((a, b) => b.date.localeCompare(a.date));
  const field = 'border rounded-lg p-2 text-sm text-slate-900 w-full';
  const button = 'px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold';

  const addCustomer = async (e) => {
    e.preventDefault();
    if (!customer.name.trim()) return;
    const { data, error: err } = await supabase.from('vendor_customers')
      .insert({ ...customer, name: customer.name.trim(), rate: Number(customer.rate) || 0, vendor_name: state.auth.name })
      .select().single();
    if (err) return showToast(err.message);
    await reload();
    setSelectedId(data.id);
    setOrder({ ...order, rate: '' });
    setCustomer(emptyCustomer);
    showToast('Customer added');
  };

  const addRecord = async (record, message) => {
    const { error: err } = await supabase.from('vendor_records').insert({ customer_id: selected.id, ...record });
    if (err) return showToast(err.message);
    await reload();
    showToast(message);
  };

  const removeRecord = async (id) => {
    const { error: err } = await supabase.from('vendor_records').delete().eq('id', id);
    if (err) return showToast(err.message);
    await reload();
  };

  const addOrder = (e) => {
    e.preventDefault();
    const qty = Number(order.qty);
    const rate = Number(order.rate === '' ? selected.rate : order.rate);
    if (!order.date || !(qty > 0) || !(rate > 0)) return showToast('Enter date, quantity and rate');
    addRecord({ type: 'order', date: order.date, item: selected.item, qty, rate }, 'Order marked');
  };

  const addPayment = async (e) => {
    e.preventDefault();
    if (!(Number(paid) > 0)) return;
    await addRecord({ type: 'payment', date: todayStr(), amount: Number(paid) }, 'Payment recorded');
    setPaid('');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Customers</h1>
      {error && <p className="text-sm text-rose-500">{error}</p>}

      <form onSubmit={addCustomer} className={`p-5 rounded-2xl border space-y-3 ${cardClass}`}>
        <h2 className="font-bold">Add Customer</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <input aria-label="Customer name" placeholder="Name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} className={field} />
          <input aria-label="Phone" type="tel" maxLength={10} placeholder="Phone" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value.replace(/\D/g, '') })} className={field} />
          <input aria-label="Item" placeholder="Item (Milk, Water Can)" value={customer.item} onChange={(e) => setCustomer({ ...customer, item: e.target.value })} className={field} />
          <input aria-label="Default rate" type="number" min="0" step="any" placeholder="Rate (₹)" value={customer.rate} onChange={(e) => setCustomer({ ...customer, rate: e.target.value })} className={field} />
        </div>
        <button type="submit" className={button}>Add Customer</button>
      </form>

      {selected && (
        <div className={`p-5 rounded-2xl border space-y-4 ${cardClass}`}>
          <select aria-label="Customer" value={selected.id} onChange={(e) => { setSelectedId(e.target.value); setOrder({ ...order, rate: '' }); setPaid(''); }} className={field}>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name} (due {formatINR(balance(c.id))})</option>)}
          </select>
          {selected.customer_user_id ? (
            <p className="text-sm text-emerald-600">Customer has joined and can see these entries.</p>
          ) : (
            <button type="button" onClick={() => openWhatsApp(selected.phone, `Join me on DailyTrack: sign up, open My Vendors and enter code ${selected.invite_code}`)} className="text-sm text-blue-600 font-semibold">
              Send invite code {selected.invite_code} on WhatsApp
            </button>
          )}
          <p className="font-bold">Balance due: {formatINR(balance(selected.id))}</p>

          <form onSubmit={addOrder} className="grid grid-cols-3 gap-3">
            <input aria-label="Order date" type="date" value={order.date} onChange={(e) => setOrder({ ...order, date: e.target.value })} className={field} />
            <input aria-label="Quantity" type="number" min="0" step="any" placeholder="Qty" value={order.qty} onChange={(e) => setOrder({ ...order, qty: e.target.value })} className={field} />
            <input aria-label="Order rate" type="number" min="0" step="any" placeholder="Rate (₹)" value={order.rate === '' ? selected.rate || '' : order.rate} onChange={(e) => setOrder({ ...order, rate: e.target.value })} className={field} />
            <button type="submit" className={`${button} col-span-3`}>Mark Order</button>
          </form>

          <form onSubmit={addPayment} className="flex gap-3">
            <input aria-label="Amount received" type="number" min="0" step="any" placeholder="Amount received (₹)" value={paid} onChange={(e) => setPaid(e.target.value)} className={field} />
            <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold whitespace-nowrap">Record Payment</button>
          </form>

          <button type="button" onClick={() => openWhatsApp(selected.phone, `Hi ${selected.name}, your balance due is ${formatINR(balance(selected.id))}. Thank you!`)} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold">
            Send Balance on WhatsApp
          </button>

          {history.map((r) => (
            <div key={r.id} className="flex justify-between gap-3 text-sm border-t border-slate-200/30 pt-2">
              <span>{r.date} • {r.type === 'order' ? `${r.item || 'Order'}: ${r.qty} × ${formatINR(r.rate)} = ${formatINR(r.qty * r.rate)}` : `Paid ${formatINR(r.amount)}`}</span>
              <button type="button" onClick={() => removeRecord(r.id)} className="text-xs text-rose-500 font-semibold">Delete</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function OfficeOrdersView({ state, setState, cardClass, showToast }) {
  const [form, setForm] = useState({ item: 'Tea', qty: 10, rate: 12, department: 'Engineering', note: '' });

  const handleAdd = (e) => {
    e.preventDefault();
    const order = { ...form, id: `o_${Date.now()}`, date: todayStr(), qty: Number(form.qty), rate: Number(form.rate), providerId: 'p4' };
    setState((s) => ({ ...s, officeOrders: [order, ...s.officeOrders] }));
    showToast('Order added!');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Office Tea & Coffee Orders</h1>
      <form onSubmit={handleAdd} className={`p-5 rounded-2xl border grid grid-cols-2 md:grid-cols-6 gap-3 items-end ${cardClass}`}>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Item</label>
          <select value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })} className="w-full border rounded-lg p-2 text-sm text-slate-900">
            <option>Tea</option><option>Coffee</option><option>Green Tea</option><option>Snacks</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Quantity (Cups)</label>
          <input type="number" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} className="w-full border rounded-lg p-2 text-sm text-slate-900" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Rate (₹/cup)</label>
          <input type="number" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} className="w-full border rounded-lg p-2 text-sm text-slate-900" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Department</label>
          <input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full border rounded-lg p-2 text-sm text-slate-900" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Meeting / Note</label>
          <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="w-full border rounded-lg p-2 text-sm text-slate-900" />
        </div>
        <button type="submit" className="py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold">Add Order</button>
      </form>

      <div className={`p-5 rounded-2xl border overflow-x-auto ${cardClass}`}>
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200/30 text-slate-500">
            <tr><th className="py-2">Date</th><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th><th>Department</th></tr>
          </thead>
          <tbody>
            {state.officeOrders.map((o) => (
              <tr key={o.id} className="border-b border-slate-200/20">
                <td className="py-2">{o.date}</td><td>{o.item}</td><td>{o.qty}</td><td>₹{o.rate}</td><td className="font-semibold">₹{o.qty * o.rate}</td><td>{o.department}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const UTILITY_PROVIDERS = {
  Electricity: ['MSEDCL (Mahavitaran)', 'Tata Power', 'Adani Electricity', 'BESCOM', 'BSES Rajdhani', 'UGVCL'],
  Broadband: ['Airtel Xstream Fiber', 'JioFiber', 'ACT Fibernet', 'BSNL Broadband', 'Hathway'],
  Water: ['PMC Water Bill (Pune)', 'PCMC Water', 'BMC Water (Mumbai)', 'Delhi Jal Board', 'BWSSB'],
  Gas: ['MNGL (Pune)', 'Mahanagar Gas (MGL)', 'Indane Gas (LPG)', 'HP Gas (LPG)', 'Bharat Gas (LPG)', 'Adani Total Gas'],
};

function UtilityBillsView({ state, setState, cardClass, showToast }) {
  const [category, setCategory] = useState('Electricity');
  const [provider, setProvider] = useState(UTILITY_PROVIDERS.Electricity[0]);
  const [consumerNo, setConsumerNo] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');

  const bills = state.utilityBills.filter((b) => b.mode === state.mode);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    setProvider(UTILITY_PROVIDERS[cat]?.[0] || '');
  };

  const handleAddBill = (e) => {
    e.preventDefault();
    if (!(Number(amount) > 0) || !dueDate) {
      showToast('Enter the amount and due date from your bill');
      return;
    }
    const newEntry = {
      id: `b_${Date.now()}`,
      mode: state.mode,
      category,
      provider: consumerNo.trim() ? `${provider} (${consumerNo.trim()})` : provider,
      amount: Number(amount),
      dueDate,
      status: 'Unpaid',
    };
    setState((s) => ({ ...s, utilityBills: [newEntry, ...s.utilityBills] }));
    setAmount('');
    setDueDate('');
    setConsumerNo('');
    showToast(`${category} bill added to your tracker!`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Utility Bills</h1>
        <p className="text-sm text-slate-500">Add and track Electricity, Broadband, Water & Gas bills in one place</p>
      </div>

      {/* Fetch Bill Form (BBPS-style) */}
      <form onSubmit={handleAddBill} className={`p-5 rounded-2xl border space-y-4 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base flex items-center gap-2">
            <Receipt className="w-5 h-5 text-blue-600" /> Add Utility Bill
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Bill Category</label>
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full border rounded-lg p-2 text-sm text-slate-900"
            >
              <option value="Electricity">Electricity</option>
              <option value="Broadband">Broadband</option>
              <option value="Water">Water</option>
              <option value="Gas">Gas</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Biller / Provider</label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="w-full border rounded-lg p-2 text-sm text-slate-900"
            >
              {(UTILITY_PROVIDERS[category] || []).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Consumer / Account No. (optional)</label>
            <input
              type="text"
              value={consumerNo}
              onChange={(e) => setConsumerNo(e.target.value)}
              placeholder={category === 'Broadband' ? 'e.g. 0201234567' : 'e.g. 170012345678'}
              className="w-full border rounded-lg p-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Bill Amount (₹) *</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="0" step="0.01" placeholder="As shown on your bill"
              className="w-full border rounded-lg p-2 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="block text-xs font-medium text-slate-500">
            Due Date *
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="block border rounded-lg p-2 text-sm text-slate-900 mt-1"
            />
          </label>
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700">
            Add to My Bills
          </button>
        </div>
      </form>

      {/* Saved Bills List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bills.map((b) => (
          <div key={b.id} className={`p-5 rounded-2xl border flex justify-between items-center gap-3 ${cardClass}`}>
            <div>
              <h3 className="font-bold">{b.category}</h3>
              <p className="text-xs text-slate-500">{b.provider} • Due {b.dueDate}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <button
                onClick={() => setState((s) => ({ ...s, utilityBills: s.utilityBills.filter((x) => x.id !== b.id) }))}
                className="text-xs text-rose-500 font-semibold"
              >
                Delete
              </button>
              <p className="font-bold text-lg">{formatINR(b.amount)}</p>
              {b.status === 'Paid' ? (
                <span className="text-xs text-emerald-500 font-semibold">Paid</span>
              ) : (
                <div className="flex items-center justify-end gap-1.5 mt-1">
                  <button
                    onClick={() => openUpiPayment({ upiId: '', name: b.provider, amount: b.amount, note: `${b.category} Bill` })}
                    className="text-xs px-2.5 py-1 bg-slate-800 text-white rounded-lg font-semibold"
                  >
                    UPI Pay
                  </button>
                  <button
                    onClick={() => {
                      setState((s) => ({ ...s, utilityBills: s.utilityBills.map((x) => x.id === b.id ? { ...x, status: 'Paid' } : x) }));
                      showToast(`${b.category} bill marked paid`);
                    }}
                    className="text-xs px-2.5 py-1 bg-blue-600 text-white rounded-lg font-semibold"
                  >
                    Mark Paid
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PaymentsView({ state, setState, cardClass, showToast }) {
  const [providerId, setProviderId] = useState(state.providers[0]?.id || 'p1');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('UPI');

  const handlePay = (e) => {
    e.preventDefault();
    if (!amount) return;
    const p = state.providers.find((x) => x.id === providerId);
    const ref = `${method}-${Date.now().toString().slice(-6)}`;
    setState((s) => ({
      ...s,
      payments: [{ id: `pay_${Date.now()}`, mode: s.mode, date: todayStr(), providerId, amount: Number(amount), method, ref, note: 'Ledger payment' }, ...s.payments],
    }));
    const msg = `Payment Confirmed: ₹${amount} via ${method} (Ref: ${ref}) to ${p?.name || 'Vendor'}`;
    openWhatsApp(p?.phone, msg);
    setAmount('');
    showToast('Payment recorded!');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Payments Ledger</h1>
      <form onSubmit={handlePay} className={`p-5 rounded-2xl border grid grid-cols-1 md:grid-cols-4 gap-3 ${cardClass}`}>
        <select value={providerId} onChange={(e) => setProviderId(e.target.value)} className="border rounded-lg p-2 text-sm text-slate-900">
          {state.providers.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.service})</option>)}
        </select>
        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (₹)" className="border rounded-lg p-2 text-sm text-slate-900" />
        <select value={method} onChange={(e) => setMethod(e.target.value)} className="border rounded-lg p-2 text-sm text-slate-900">
          <option>UPI</option><option>Cash</option><option>Bank Transfer</option>
        </select>
        <button type="submit" className="py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold">Record & Notify</button>
      </form>

      <div className={`p-5 rounded-2xl border overflow-x-auto ${cardClass}`}>
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200/30 text-slate-500">
            <tr><th className="py-2">Date</th><th>Provider</th><th>Method</th><th>Ref</th><th>Amount</th><th>Notify</th></tr>
          </thead>
          <tbody>
            {state.payments.map((pay) => {
              const p = state.providers.find((x) => x.id === pay.providerId);
              const msg = `Payment Confirmed: ₹${pay.amount} via ${pay.method} (Ref: ${pay.ref})`;
              return (
                <tr key={pay.id} className="border-b border-slate-200/20">
                  <td className="py-2">{pay.date}</td><td>{p?.name || pay.providerId}</td><td>{pay.method}</td><td>{pay.ref}</td><td className="font-semibold text-emerald-500">{formatINR(pay.amount)}</td>
                  <td className="flex gap-1 py-2">
                    <button onClick={() => openWhatsApp(p?.phone, msg)} className="p-1.5 bg-emerald-600 text-white rounded"><MessageCircle className="w-3.5 h-3.5" /></button>
                    <button onClick={() => openSms(p?.phone, msg)} className="p-1.5 bg-blue-600 text-white rounded"><MessageSquare className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReportsView({ stats, cardClass }) {
  const data = [
    { name: 'Milk', value: stats.milkTotal },
    { name: 'Ironing', value: stats.ironingTotal },
    { name: 'Office Tea', value: stats.officeTeaTotal },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Reports & Analytics</h1>
      <div className={`p-5 rounded-2xl border h-80 ${cardClass}`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="value" fill="#3b82f6" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function SettingsView({ state, setState, DEFAULT_STATE, cardClass, showToast }) {
  const sub = state.subscription || {
    plan: 'free',
    priceInr: 10,
    billingCycle: 'monthly',
    status: 'inactive',
    startedAt: null,
    renewsAt: null,
    merchantUpiId: 'yourmerchant@upi',
    lastRef: '',
  };
  const [merchantUpi, setMerchantUpi] = useState(sub.merchantUpiId || '');
  const [txnRef, setTxnRef] = useState('');
  const isPro = sub.plan === 'pro' && sub.status === 'active';

  const activatePro = (e) => {
    e.preventDefault();
    const now = new Date();
    const nextMonth = new Date(now);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const ref = txnRef.trim() || `SUB-${Date.now().toString().slice(-6)}`;
    setState((s) => ({
      ...s,
      subscription: {
        ...sub,
        plan: 'pro',
        priceInr: 10,
        billingCycle: 'monthly',
        status: 'active',
        startedAt: now.toISOString().split('T')[0],
        renewsAt: nextMonth.toISOString().split('T')[0],
        merchantUpiId: merchantUpi.trim() || sub.merchantUpiId,
        lastRef: ref,
      },
    }));
    setTxnRef('');
    showToast('Pro Plan (₹10/month) activated!');
  };

  const cancelPro = () => {
    setState((s) => ({
      ...s,
      subscription: {
        ...sub,
        plan: 'free',
        status: 'inactive',
      },
    }));
    showToast('Subscription switched back to Free Plan');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Settings & Subscription</h1>
        <p className="text-sm text-slate-500">Manage your DailyTrack plan, UPI billing, and local data</p>
      </div>

      {/* Subscription Plan Card */}
      <div className={`p-6 rounded-2xl border space-y-5 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-blue-600" /> Subscription Plan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Simple monthly pricing for Household & Office tracking</p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
            isPro ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'
          }`}>
            {isPro ? 'Pro Active • ₹10/mo' : 'Free Plan'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className={`p-4 rounded-xl border ${!isPro ? 'border-blue-500 ring-1 ring-blue-500/30' : 'border-slate-200/40'}`}>
            <p className="font-bold text-base">Free</p>
            <p className="text-2xl font-bold mt-1">₹0 <span className="text-xs font-normal text-slate-500">/ month</span></p>
            <ul className="text-xs text-slate-500 space-y-1 mt-3">
              <li>• 1 Household workspace</li>
              <li>• Up to 5 service providers</li>
              <li>• Basic daily tracking</li>
            </ul>
          </div>

          <div className={`p-4 rounded-xl border ${isPro ? 'border-emerald-500 ring-1 ring-emerald-500/30' : 'border-blue-500/60'}`}>
            <div className="flex items-center justify-between">
              <p className="font-bold text-base">Pro</p>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-600 text-white font-semibold">Recommended</span>
            </div>
            <p className="text-2xl font-bold mt-1 text-blue-600">₹10 <span className="text-xs font-normal text-slate-500">/ month</span></p>
            <ul className="text-xs text-slate-500 space-y-1 mt-3">
              <li>• Unlimited providers & entries</li>
              <li>• Household + Office modes</li>
              <li>• WhatsApp, SMS & UPI reminders</li>
              <li>• Monthly reports & analytics</li>
            </ul>
          </div>
        </div>

        {isPro ? (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-semibold text-emerald-600">Your Pro Subscription is Active</p>
              <p className="text-xs text-slate-500">
                Started: {sub.startedAt} • Next renewal: {sub.renewsAt} • Ref: {sub.lastRef || 'N/A'}
              </p>
            </div>
            <button
              onClick={cancelPro}
              className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-300"
            >
              Switch to Free
            </button>
          </div>
        ) : (
          <form onSubmit={activatePro} className="space-y-3 pt-2 border-t border-slate-200/30">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Merchant UPI ID (to receive ₹10)</label>
                <input
                  value={merchantUpi}
                  onChange={(e) => setMerchantUpi(e.target.value)}
                  placeholder="yourmerchant@upi"
                  className="w-full border rounded-lg p-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">UPI Payment Ref / UTR (optional)</label>
                <input
                  value={txnRef}
                  onChange={(e) => setTxnRef(e.target.value)}
                  placeholder="e.g. 436123456789"
                  className="w-full border rounded-lg p-2 text-sm text-slate-900"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openUpiPayment({
                  upiId: merchantUpi,
                  name: 'DailyTrack Pro',
                  amount: 10,
                  note: 'DailyTrack Pro Monthly Subscription',
                })}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700"
              >
                Pay ₹10 via BHIM / UPI
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700"
              >
                Confirm & Activate ₹10/mo Plan
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Note: This uses a client-side UPI deep link and localStorage activation. For automatic payment verification in production, connect Razorpay Subscriptions or a backend webhook.
            </p>
          </form>
        )}
      </div>

      {/* Reset Data Card */}
      <div className={`p-6 rounded-2xl border space-y-4 ${cardClass}`}>
        <h2 className="text-lg font-bold">Data & Reset</h2>
        <p className="text-sm text-slate-500">All data is stored locally in your browser via localStorage.</p>
        <button
          onClick={() => {
            setState(DEFAULT_STATE);
            showToast('Demo data restored');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium hover:bg-rose-700"
        >
          <RotateCcw className="w-4 h-4" /> Reset to Default Demo Data
        </button>
      </div>
    </div>
  );
}

function LoginView({ isDark, onToggleDark, onLogin }) {
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [role, setRole] = useState('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const redirectTo = window.location.origin + window.location.pathname;

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || password.length < 6) {
      setError('Please enter a valid email and a password of at least 6 characters.');
      return;
    }
    setLoading(true);
    const { data, error: err } = authMode === 'signup'
      ? await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim(), role }, emailRedirectTo: redirectTo } })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (err) setError(err.message);
    else if (!data.session) setInfo('Check your email and open the confirmation link, then log in.');
  };

  const handleForgotPassword = async () => {
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Enter your email address above first, then click Forgot password.');
      return;
    }
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (err) setError(err.message);
    else setInfo(`Password reset link sent to ${email.trim()}.`);
  };

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      <div className={`w-full max-w-md rounded-2xl border p-6 md:p-8 shadow-xl space-y-5 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl text-blue-600">
            <Wallet className="w-7 h-7" />
            <span>DailyTrack</span>
          </div>
          <button
            type="button"
            onClick={onToggleDark}
            className={`p-2 rounded-lg ${isDark ? 'bg-slate-700 text-amber-400' : 'bg-slate-100 text-slate-600'}`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div>
          <h1 className="text-2xl font-bold">
            {authMode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Sign in free with Google or Email — no SMS fees.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4 flex-shrink-0" />
            <span>{info}</span>
          </div>
        )}

        {/* Email / Password Form */}
        <form onSubmit={handleEmailAuth} className="space-y-3.5">
          {authMode === 'signup' && <RoleChoice role={role} onChange={setRole} />}

          {authMode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Abhilash"
                className="w-full border rounded-xl p-2.5 text-sm text-slate-900"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full border rounded-xl p-2.5 text-sm text-slate-900"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-500">Password</label>
              {authMode === 'login' && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-[11px] text-blue-600 hover:underline font-medium"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 characters"
              required
              className="w-full border rounded-xl p-2.5 text-sm text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition"
          >
            {loading ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p className="text-xs text-center text-slate-500">
          {authMode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setError(''); setInfo(''); }}
            className="text-blue-600 font-semibold hover:underline"
          >
            {authMode === 'login' ? 'Sign Up' : 'Sign In'}
          </button>
        </p>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Secured by Firebase Authentication (Free Spark Plan)</span>
        </div>
      </div>
    </div>
  );
}
