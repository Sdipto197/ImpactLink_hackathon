import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle, ArrowRight, CheckCircle2, ChevronRight, ClipboardList,
  Globe, HeartHandshake, Layers, LayoutDashboard, LogOut, Menu,
  Package, Plus, Radio, Search, ShieldAlert, Trash2, Users, X, Lock, Mail
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import { api, getSavedToken, saveToken, clearToken } from './services/api';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'NGO Lead';
  orgName: string;
}

const PERFORMANCE_DATA = [
  { month: 'Jul', beneficiaries: 4200 },
  { month: 'Aug', beneficiaries: 6800 },
  { month: 'Sep', beneficiaries: 5900 },
  { month: 'Oct', beneficiaries: 8400 },
  { month: 'Nov', beneficiaries: 11200 },
  { month: 'Dec', beneficiaries: 14600 }
];

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'In Stock': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    'Low Stock': 'bg-amber-50 text-amber-700 border-amber-200',
    'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
    'On Mission': 'bg-blue-50 text-blue-700 border-blue-200',
    High: 'bg-orange-50 text-orange-700 border-orange-200',
    Critical: 'bg-red-50 text-red-700 border-red-200',
    Medium: 'bg-amber-50 text-amber-700 border-amber-200',
    Rejected: 'bg-red-50 text-red-700 border-red-200'
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {status}
    </span>
  );
};

const Modal = ({ open, onClose, title, children }: any) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-[#14213D]">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [viewMode, setViewMode] = useState<'landing' | 'auth' | 'app'>('landing');
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Persistent arrays loaded from backend API
  const [ngos, setNgos] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [volunteers, setVolunteers] = useState<any[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [emergencies, setEmergencies] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);

  // Modals
  const [createCampaignOpen, setCreateCampaignOpen] = useState(false);
  const [createNgoOpen, setCreateNgoOpen] = useState(false);
  const [createResourceOpen, setCreateResourceOpen] = useState(false);
  const [createVolunteerOpen, setCreateVolunteerOpen] = useState(false);
  const [createEmergencyOpen, setCreateEmergencyOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadAllData = async () => {
    try {
      const [n, c, v, r, e, t] = await Promise.all([
        api.get<any[]>('/ngos'),
        api.get<any[]>('/campaigns'),
        api.get<any[]>('/volunteers'),
        api.get<any[]>('/resources'),
        api.get<any[]>('/emergencies'),
        api.get<any[]>('/tasks')
      ]);
      setNgos(n);
      setCampaigns(c);
      setVolunteers(v);
      setResources(r);
      setEmergencies(e);
      setTasks(t);
    } catch (err: any) {
      showToast(err.message || 'Could not load data from backend server.', 'error');
    }
  };

  // On mount: verify saved session token once so user/admin doesn't have to log in again
  useEffect(() => {
    const token = getSavedToken();
    if (!token) {
      setAuthChecking(false);
      loadAllData();
      return;
    }
    api.get<{ user: User }>('/auth/me')
      .then((res) => {
        setUser(res.user);
        setViewMode('app');
        return loadAllData();
      })
      .catch(() => {
        clearToken();
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get('email') || '').trim();
    const password = String(fd.get('password') || '');
    try {
      const res = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
      saveToken(res.token);
      setUser(res.user);
      setViewMode('app');
      setActiveTab('overview');
      await loadAllData();
      showToast(`Welcome back, ${res.user.name}`);
    } catch (err: any) {
      setAuthError(err.message || 'Invalid email or password.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await api.post<{ token: string; user: User }>('/auth/register', {
        name: String(fd.get('name') || ''),
        email: String(fd.get('email') || ''),
        password: String(fd.get('password') || ''),
        orgName: String(fd.get('orgName') || '')
      });
      saveToken(res.token);
      setUser(res.user);
      setViewMode('app');
      setActiveTab('overview');
      await loadAllData();
      showToast('Account created and signed in permanently.');
    } catch (err: any) {
      setAuthError(err.message || 'Registration failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout', {});
    } catch {
      // ignore
    }
    clearToken();
    setUser(null);
    setViewMode('landing');
    showToast('Signed out successfully.');
  };

  const isAdmin = user?.role === 'Admin';

  const filteredCampaigns = useMemo(
    () => campaigns.filter(c => c.title.toLowerCase().includes(globalSearch.toLowerCase()) || c.location.toLowerCase().includes(globalSearch.toLowerCase())),
    [campaigns, globalSearch]
  );

  const filteredNgos = useMemo(
    () => ngos.filter(n => n.name.toLowerCase().includes(globalSearch.toLowerCase()) || n.district.toLowerCase().includes(globalSearch.toLowerCase())),
    [ngos, globalSearch]
  );

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-slate-600 text-sm">
        Verifying saved session...
      </div>
    );
  }

  // -------------------- LANDING PAGE --------------------
  if (viewMode === 'landing') {
    return (
      <div className="min-h-screen bg-white text-[#14213D]">
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#16A34A] text-white flex items-center justify-center">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <span className="font-bold text-lg tracking-tight">ImpactLink</span>
            </div>
            <div className="flex items-center gap-3">
              {user ? (
                <button onClick={() => setViewMode('app')} className="text-sm font-medium bg-[#16A34A] hover:bg-[#15803D] text-white px-4 py-2 rounded-lg flex items-center gap-1.5">
                  Open Dashboard <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button onClick={() => { setAuthTab('login'); setAuthError(''); setViewMode('auth'); }} className="text-sm font-medium text-slate-700 hover:text-[#14213D] px-3 py-2">
                    Sign In
                  </button>
                  <button onClick={() => { setAuthTab('register'); setAuthError(''); setViewMode('auth'); }} className="text-sm font-medium bg-[#16A34A] hover:bg-[#15803D] text-white px-4 py-2 rounded-lg flex items-center gap-1.5">
                    Create Account <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium mb-6">
                Connecting People, Organizations & Resources
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#14213D] leading-[1.1]">
                Together, We Can Create a <span className="text-[#16A34A]">Greater Impact.</span>
              </h1>
              <p className="mt-6 text-lg text-slate-600 max-w-2xl leading-relaxed">
                A unified NGO collaboration and emergency response platform with authenticated accounts, role-based administration, and persistent data management.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button onClick={() => { setAuthTab('login'); setAuthError(''); setViewMode('auth'); }} className="px-6 py-3 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-medium text-sm flex items-center gap-2">
                  Sign In to Platform <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="bg-[#F8FAFC] rounded-2xl border border-slate-200 p-5">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                  <div className="flex items-center gap-2"><Radio className="w-4 h-4 text-red-500" /><span className="text-xs font-semibold uppercase">Live Network Overview</span></div>
                  <StatusBadge status="Active" />
                </div>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Registered NGOs</p>
                    <p className="text-2xl font-bold mt-1">{ngos.length}</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">Active Campaigns</p>
                    <p className="text-2xl font-bold mt-1">{campaigns.length}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // -------------------- AUTH PAGE (REAL VALIDATION) --------------------
  if (viewMode === 'auth') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4">
        <button onClick={() => setViewMode('landing')} className="mb-6 text-sm text-slate-600 hover:text-[#14213D]">← Back to Home</button>
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-lg bg-[#16A34A] text-white flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-[#14213D]">ImpactLink</h1>
              <p className="text-xs text-slate-500">Secure Authenticated Access</p>
            </div>
          </div>

          <div className="flex bg-slate-100 p-1 rounded-lg text-xs font-medium mb-5">
            <button onClick={() => { setAuthTab('login'); setAuthError(''); }} className={`flex-1 py-1.5 rounded-md ${authTab === 'login' ? 'bg-white text-[#14213D] shadow-xs' : 'text-slate-600'}`}>Sign In</button>
            <button onClick={() => { setAuthTab('register'); setAuthError(''); }} className={`flex-1 py-1.5 rounded-md ${authTab === 'register' ? 'bg-white text-[#14213D] shadow-xs' : 'text-slate-600'}`}>Create Account</button>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {authError}
            </div>
          )}

          {authTab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input required name="email" type="email" placeholder="you@organization.org" className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#16A34A]" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input required name="password" type="password" placeholder="Enter your password" className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#16A34A]" />
                </div>
              </div>
              <button disabled={authLoading} type="submit" className="w-full py-2.5 bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 text-white font-medium text-sm rounded-lg">
                {authLoading ? 'Verifying...' : 'Sign In'}
              </button>
              <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
                <p className="font-semibold text-[#14213D]">Seeded Credentials (Backend DB):</p>
                <p>Admin: <code className="text-slate-700">admin@impactlink.org</code> / <code className="text-slate-700">Admin@2026</code></p>
                <p>NGO Lead: <code className="text-slate-700">lead@hopebridge.org.bd</code> / <code className="text-slate-700">Ngo@2026</code></p>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <input required name="name" placeholder="Full Name" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input required name="orgName" placeholder="Organization Name" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input required name="email" type="email" placeholder="Valid Email Address" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <input required name="password" type="password" minLength={6} placeholder="Password (min 6 characters)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
              <button disabled={authLoading} type="submit" className="w-full py-2.5 bg-[#16A34A] hover:bg-[#15803D] text-white font-medium text-sm rounded-lg">
                {authLoading ? 'Creating...' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // -------------------- AUTHENTICATED DASHBOARD --------------------
  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'campaigns', label: 'Campaigns', icon: Layers },
    { id: 'ngos', label: 'Organizations', icon: HeartHandshake },
    { id: 'volunteers', label: 'Volunteers', icon: Users },
    { id: 'resources', label: 'Resources', icon: Package },
    { id: 'emergency', label: 'Emergency Center', icon: AlertTriangle },
    { id: 'tasks', label: 'Task Kanban', icon: ClipboardList },
    ...(isAdmin ? [{ id: 'admin', label: 'Admin Console', icon: ShieldAlert }] : [])
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      <aside className={`hidden lg:flex flex-col bg-white border-r border-slate-200 ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200">
          <div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg bg-[#16A34A] text-white flex items-center justify-center"><HeartHandshake className="w-4 h-4" /></div>{sidebarOpen && <span className="font-bold">ImpactLink</span>}</div>
          <button onClick={() => setSidebarOpen(!sidebarOpen)}><ChevronRight className={`w-4 h-4 ${sidebarOpen ? 'rotate-180' : ''}`} /></button>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <button key={item.id} onClick={() => setActiveTab(item.id)} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${activeTab === item.id ? 'bg-emerald-50 text-[#16A34A]' : 'text-slate-600 hover:bg-slate-100'}`}>
              <item.icon className="w-4 h-4 shrink-0" />
              {sidebarOpen && <span className="truncate">{item.label}</span>}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-200 space-y-1">
          <button onClick={() => setViewMode('landing')} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"><Globe className="w-4 h-4" />{sidebarOpen && <span>Public Site</span>}</button>
          <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg"><LogOut className="w-4 h-4" />{sidebarOpen && <span>Sign Out</span>}</button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 bg-white h-full p-4 space-y-2">
            {navItems.map(item => (
              <button key={item.id} onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${activeTab === item.id ? 'bg-emerald-50 text-[#16A34A]' : 'text-slate-600'}`}>
                <item.icon className="w-4 h-4" /> {item.label}
              </button>
            ))}
            <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2 text-sm text-red-600"><LogOut className="w-4 h-4" /> Sign Out</button>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden"><Menu className="w-5 h-5" /></button>
            <div className="relative w-64 hidden sm:block">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={globalSearch} onChange={e => setGlobalSearch(e.target.value)} placeholder="Search campaigns or NGOs..." className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-slate-500">{user?.email}</span>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${isAdmin ? 'bg-[#14213D] text-white' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
              {user?.role}
            </span>
          </div>
        </header>

        <main className="p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <div className="flex flex-wrap justify-between items-center gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#14213D]">Welcome, {user?.name}</h1>
                  <p className="text-sm text-slate-500">All changes are saved permanently to the backend database.</p>
                </div>
                <button onClick={() => setCreateCampaignOpen(true)} className="px-4 py-2 bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-medium rounded-lg flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> New Campaign
                </button>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-5"><p className="text-xs text-slate-500 uppercase">Campaigns</p><p className="text-2xl font-bold mt-2">{campaigns.length}</p></div>
                <div className="bg-white rounded-xl border border-slate-200 p-5"><p className="text-xs text-slate-500 uppercase">Organizations</p><p className="text-2xl font-bold mt-2">{ngos.length}</p></div>
                <div className="bg-white rounded-xl border border-slate-200 p-5"><p className="text-xs text-slate-500 uppercase">Volunteers</p><p className="text-2xl font-bold mt-2">{volunteers.length}</p></div>
                <div className="bg-white rounded-xl border border-slate-200 p-5"><p className="text-xs text-slate-500 uppercase">Emergencies</p><p className="text-2xl font-bold mt-2">{emergencies.length}</p></div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="font-semibold mb-4">Cumulative Beneficiary Reach</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={PERFORMANCE_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Area type="monotone" dataKey="beneficiaries" stroke="#16A34A" fill="#16A34A" fillOpacity={0.12} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {/* CAMPAIGNS */}
          {activeTab === 'campaigns' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Campaigns</h1>
                <button onClick={() => setCreateCampaignOpen(true)} className="px-4 py-2 bg-[#16A34A] text-white text-xs font-medium rounded-lg flex items-center gap-1"><Plus className="w-4 h-4" /> Create Campaign</button>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredCampaigns.map(c => (
                  <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-medium text-[#16A34A]">{c.category}</span>
                      <StatusBadge status={c.status} />
                    </div>
                    <h3 className="font-semibold text-[#14213D]">{c.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{c.location} · Led by {c.leadOrg}</p>
                    <p className="text-xs text-slate-600 mt-2 flex-1">{c.description}</p>
                    {isAdmin && (
                      <button
                        onClick={async () => {
                          try {
                            await api.delete(`/campaigns/${c.id}`);
                            setCampaigns(prev => prev.filter(x => x.id !== c.id));
                            showToast('Campaign permanently removed.');
                          } catch (err: any) { showToast(err.message, 'error'); }
                        }}
                        className="mt-4 py-1.5 px-3 text-xs text-red-600 border border-red-200 rounded-lg hover:bg-red-50 flex items-center justify-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove Campaign
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* NGOS */}
          {activeTab === 'ngos' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Organizations</h1>
                <button onClick={() => setCreateNgoOpen(true)} className="px-4 py-2 bg-[#16A34A] text-white text-xs font-medium rounded-lg flex items-center gap-1"><Plus className="w-4 h-4" /> Register NGO</button>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredNgos.map(org => (
                  <div key={org.id} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col">
                    <div className="flex justify-between"><div className="w-10 h-10 rounded-lg bg-[#14213D] text-white font-bold flex items-center justify-center">{org.initials}</div><StatusBadge status={org.status} /></div>
                    <h3 className="font-semibold mt-3">{org.name}</h3>
                    <p className="text-xs text-slate-500">{org.district} · {org.regNumber}</p>
                    <p className="text-xs text-slate-600 mt-2 flex-1">{org.description}</p>
                    {isAdmin && (
                      <div className="flex gap-2 mt-4">
                        {!org.verified && (
                          <button
                            onClick={async () => {
                              const updated = await api.patch(`/ngos/${org.id}/verify`, { approved: true });
                              setNgos(prev => prev.map(x => x.id === org.id ? updated : x));
                              showToast('Organization verified permanently.');
                            }}
                            className="flex-1 py-1.5 text-xs bg-[#16A34A] text-white rounded-lg"
                          >Verify</button>
                        )}
                        <button
                          onClick={async () => {
                            await api.delete(`/ngos/${org.id}`);
                            setNgos(prev => prev.filter(x => x.id !== org.id));
                            showToast('Organization removed permanently.');
                          }}
                          className="py-1.5 px-3 text-xs text-red-600 border border-red-200 rounded-lg"
                        ><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VOLUNTEERS */}
          {activeTab === 'volunteers' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Volunteers</h1>
                <button onClick={() => setCreateVolunteerOpen(true)} className="px-4 py-2 bg-[#16A34A] text-white text-xs font-medium rounded-lg flex items-center gap-1"><Plus className="w-4 h-4" /> Add Volunteer</button>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                {volunteers.map(v => (
                  <div key={v.id} className="bg-white rounded-xl border border-slate-200 p-5 flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold">{v.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{v.district} · {v.experience}</p>
                      <div className="mt-2"><StatusBadge status={v.availability} /></div>
                    </div>
                    {isAdmin && (
                      <button onClick={async () => { await api.delete(`/volunteers/${v.id}`); setVolunteers(prev => prev.filter(x => x.id !== v.id)); showToast('Volunteer removed.'); }} className="text-red-500 hover:bg-red-50 p-1.5 rounded"><Trash2 className="w-4 h-4" /></button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* RESOURCES */}
          {activeTab === 'resources' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Resources</h1>
                <button onClick={() => setCreateResourceOpen(true)} className="px-4 py-2 bg-[#16A34A] text-white text-xs font-medium rounded-lg flex items-center gap-1"><Plus className="w-4 h-4" /> Add Resource</button>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs uppercase border-b"><tr><th className="px-4 py-3">Item</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Qty</th><th className="px-4 py-3">Status</th>{isAdmin && <th className="px-4 py-3">Action</th>}</tr></thead>
                  <tbody className="divide-y">
                    {resources.map(r => (
                      <tr key={r.id}>
                        <td className="px-4 py-3 font-medium">{r.name}</td>
                        <td className="px-4 py-3">{r.category}</td>
                        <td className="px-4 py-3">{r.quantity} {r.unit}</td>
                        <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                        {isAdmin && (
                          <td className="px-4 py-3">
                            <button onClick={async () => { await api.delete(`/resources/${r.id}`); setResources(prev => prev.filter(x => x.id !== r.id)); showToast('Resource removed.'); }} className="text-red-600 text-xs hover:underline">Delete</button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* EMERGENCY */}
          {activeTab === 'emergency' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Emergency Center</h1>
                <button onClick={() => setCreateEmergencyOpen(true)} className="px-4 py-2 bg-red-600 text-white text-xs font-medium rounded-lg flex items-center gap-1"><AlertTriangle className="w-4 h-4" /> Report Incident</button>
              </div>
              {emergencies.map(emg => (
                <div key={emg.id} className="bg-white rounded-xl border border-slate-200 p-6 flex justify-between items-start gap-4">
                  <div>
                    <div className="flex items-center gap-2"><h3 className="text-lg font-bold">{emg.name}</h3><StatusBadge status={emg.severity} /></div>
                    <p className="text-xs text-slate-500 mt-1">{emg.type} · {emg.district} · Affected: {emg.affectedPop?.toLocaleString()}</p>
                    <p className="text-sm text-slate-600 mt-2">{emg.description}</p>
                  </div>
                  {isAdmin && (
                    <button onClick={async () => { await api.delete(`/emergencies/${emg.id}`); setEmergencies(prev => prev.filter(x => x.id !== emg.id)); showToast('Incident removed.'); }} className="text-red-600 p-2 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* TASKS */}
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">Task Kanban</h1>
                <button onClick={() => setCreateTaskOpen(true)} className="px-4 py-2 bg-[#16A34A] text-white text-xs font-medium rounded-lg flex items-center gap-1"><Plus className="w-4 h-4" /> New Task</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {['Pending', 'In Progress', 'Completed'].map((col, idx, arr) => (
                  <div key={col} className="bg-slate-100 rounded-xl p-3 space-y-3">
                    <div className="text-xs font-semibold px-1">{col}</div>
                    {tasks.filter(t => t.status === col).map(task => (
                      <div key={task.id} className="bg-white rounded-lg border border-slate-200 p-3">
                        <div className="flex justify-between items-start">
                          <StatusBadge status={task.priority} />
                          {isAdmin && (
                            <button onClick={async () => { await api.delete(`/tasks/${task.id}`); setTasks(prev => prev.filter(x => x.id !== task.id)); }} className="text-slate-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                          )}
                        </div>
                        <p className="text-xs font-semibold mt-2">{task.title}</p>
                        {idx < arr.length - 1 && (
                          <button
                            onClick={async () => {
                              const updated = await api.patch(`/tasks/${task.id}`, { status: arr[idx + 1] });
                              setTasks(prev => prev.map(x => x.id === task.id ? updated : x));
                            }}
                            className="mt-2 w-full py-1 text-[11px] bg-slate-50 border rounded hover:bg-emerald-50"
                          >Move to {arr[idx + 1]} →</button>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ADMIN CONSOLE */}
          {activeTab === 'admin' && isAdmin && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-xl font-bold">Admin Verification & Control</h2>
              <p className="text-sm text-slate-500">Approve pending NGOs or permanently remove records from the database.</p>
              {ngos.filter(n => n.status === 'Pending').length === 0 ? (
                <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-lg">All organizations are verified.</p>
              ) : (
                ngos.filter(n => n.status === 'Pending').map(org => (
                  <div key={org.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div><p className="font-semibold text-sm">{org.name}</p><p className="text-xs text-slate-500">{org.district}</p></div>
                    <div className="flex gap-2">
                      <button onClick={async () => { const updated = await api.patch(`/ngos/${org.id}/verify`, { approved: true }); setNgos(prev => prev.map(x => x.id === org.id ? updated : x)); showToast('Verified!'); }} className="px-3 py-1.5 bg-[#16A34A] text-white text-xs rounded-lg">Verify</button>
                      <button onClick={async () => { await api.delete(`/ngos/${org.id}`); setNgos(prev => prev.filter(x => x.id !== org.id)); showToast('Removed!'); }} className="px-3 py-1.5 border border-red-200 text-red-600 text-xs rounded-lg">Remove</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>

      {/* MODALS */}
      <Modal open={createCampaignOpen} onClose={() => setCreateCampaignOpen(false)} title="Create Campaign">
        <form onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          try {
            const created = await api.post<any>('/campaigns', {
              title: fd.get('title'),
              category: fd.get('category'),
              location: fd.get('location'),
              priority: fd.get('priority'),
              targetBeneficiaries: Number(fd.get('target')) || 1000,
              description: fd.get('description')
            });
            setCampaigns(prev => [created, ...prev]);
            setCreateCampaignOpen(false);
            showToast('Campaign added permanently!');
          } catch (err: any) { showToast(err.message, 'error'); }
        }} className="space-y-3">
          <input required name="title" placeholder="Campaign Title" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <div className="grid grid-cols-2 gap-3">
            <select name="category" className="px-3 py-2 text-sm border rounded-lg bg-white"><option>Clean Water</option><option>Shelter</option><option>Healthcare</option><option>Food Security</option></select>
            <select name="priority" className="px-3 py-2 text-sm border rounded-lg bg-white"><option>High</option><option>Medium</option><option>Low</option></select>
          </div>
          <input required name="location" placeholder="District / Location" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <input name="target" type="number" placeholder="Target Beneficiaries" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <textarea name="description" rows={3} placeholder="Description..." className="w-full px-3 py-2 text-sm border rounded-lg" />
          <button type="submit" className="w-full py-2.5 bg-[#16A34A] text-white text-sm font-medium rounded-lg">Save Campaign</button>
        </form>
      </Modal>

      <Modal open={createNgoOpen} onClose={() => setCreateNgoOpen(false)} title="Register Organization">
        <form onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const created = await api.post<any>('/ngos', { name: fd.get('name'), district: fd.get('district'), regNumber: fd.get('regNumber'), description: fd.get('description') });
          setNgos(prev => [created, ...prev]);
          setCreateNgoOpen(false);
          showToast('Organization saved permanently!');
        }} className="space-y-3">
          <input required name="name" placeholder="Organization Name" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <input required name="district" placeholder="District" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <input name="regNumber" placeholder="Registration Number" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <textarea name="description" rows={2} placeholder="Description..." className="w-full px-3 py-2 text-sm border rounded-lg" />
          <button type="submit" className="w-full py-2.5 bg-[#16A34A] text-white text-sm font-medium rounded-lg">Save Organization</button>
        </form>
      </Modal>

      <Modal open={createVolunteerOpen} onClose={() => setCreateVolunteerOpen(false)} title="Add Volunteer">
        <form onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const created = await api.post<any>('/volunteers', { name: fd.get('name'), district: fd.get('district'), experience: fd.get('experience') });
          setVolunteers(prev => [created, ...prev]);
          setCreateVolunteerOpen(false);
          showToast('Volunteer added permanently!');
        }} className="space-y-3">
          <input required name="name" placeholder="Full Name" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <input required name="district" placeholder="District" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <input name="experience" placeholder="Experience (e.g., 2 years)" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <button type="submit" className="w-full py-2.5 bg-[#16A34A] text-white text-sm font-medium rounded-lg">Save Volunteer</button>
        </form>
      </Modal>

      <Modal open={createResourceOpen} onClose={() => setCreateResourceOpen(false)} title="Add Resource">
        <form onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const created = await api.post<any>('/resources', { name: fd.get('name'), category: fd.get('category'), quantity: Number(fd.get('quantity')), unit: fd.get('unit') });
          setResources(prev => [created, ...prev]);
          setCreateResourceOpen(false);
          showToast('Resource added permanently!');
        }} className="space-y-3">
          <input required name="name" placeholder="Resource Name" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <select name="category" className="w-full px-3 py-2 text-sm border rounded-lg bg-white"><option>Food</option><option>Drinking Water</option><option>Medicine</option><option>Blankets</option></select>
          <div className="grid grid-cols-2 gap-3">
            <input required name="quantity" type="number" placeholder="Quantity" className="w-full px-3 py-2 text-sm border rounded-lg" />
            <input name="unit" placeholder="Unit (packs, pcs)" className="w-full px-3 py-2 text-sm border rounded-lg" />
          </div>
          <button type="submit" className="w-full py-2.5 bg-[#16A34A] text-white text-sm font-medium rounded-lg">Save Resource</button>
        </form>
      </Modal>

      <Modal open={createEmergencyOpen} onClose={() => setCreateEmergencyOpen(false)} title="Report Emergency Incident">
        <form onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const created = await api.post<any>('/emergencies', { name: fd.get('name'), type: fd.get('type'), district: fd.get('district'), severity: fd.get('severity'), affectedPop: Number(fd.get('affectedPop')), description: fd.get('description') });
          setEmergencies(prev => [created, ...prev]);
          setCreateEmergencyOpen(false);
          showToast('Emergency incident saved!');
        }} className="space-y-3">
          <input required name="name" placeholder="Incident Name" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <div className="grid grid-cols-2 gap-3">
            <select name="type" className="px-3 py-2 text-sm border rounded-lg bg-white"><option>Flood</option><option>Cyclone</option><option>Fire</option></select>
            <select name="severity" className="px-3 py-2 text-sm border rounded-lg bg-white"><option>Critical</option><option>High</option><option>Medium</option></select>
          </div>
          <input required name="district" placeholder="Affected District" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <input name="affectedPop" type="number" placeholder="Estimated Affected Population" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <textarea name="description" rows={2} placeholder="Details..." className="w-full px-3 py-2 text-sm border rounded-lg" />
          <button type="submit" className="w-full py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg">Broadcast & Save</button>
        </form>
      </Modal>

      <Modal open={createTaskOpen} onClose={() => setCreateTaskOpen(false)} title="Create Task">
        <form onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const created = await api.post<any>('/tasks', { title: fd.get('title'), priority: fd.get('priority') });
          setTasks(prev => [created, ...prev]);
          setCreateTaskOpen(false);
          showToast('Task added!');
        }} className="space-y-3">
          <input required name="title" placeholder="Task Description" className="w-full px-3 py-2 text-sm border rounded-lg" />
          <select name="priority" className="w-full px-3 py-2 text-sm border rounded-lg bg-white"><option>Critical</option><option>High</option><option>Medium</option></select>
          <button type="submit" className="w-full py-2.5 bg-[#16A34A] text-white text-sm font-medium rounded-lg">Create Task</button>
        </form>
      </Modal>

      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm flex items-center gap-2 text-white ${toast.type === 'error' ? 'bg-red-600' : 'bg-[#14213D]'}`}>
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
