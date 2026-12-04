import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Home, Users, Settings, Activity, BarChart3,
  FileText, Calendar, Send, DollarSign, ChevronRight, Sparkles,
  Wrench, Building2, Menu, X, LogOut, ShieldCheck
} from 'lucide-react';
import Dashboard from './pages/Dashboard.jsx';
import Properties from './pages/Properties.jsx';
import Maintenance from './pages/Maintenance.jsx';
import Agents from './pages/Agents.jsx';
import TenantPortal from './pages/TenantPortal.jsx';
import Reporting from './pages/Reporting.jsx';
import Documents from './pages/Documents.jsx';
import Scheduling from './pages/Scheduling.jsx';
import Marketing from './pages/Marketing.jsx';
import Billing from './pages/Billing.jsx';
import Landing from './pages/Landing.jsx';
import Signup from './pages/Signup.jsx';
import AdminPilots from './pages/AdminPilots.jsx';
import PilotSuccessReport from './pages/PilotSuccessReport.jsx';
import ExpansionProposal from './pages/ExpansionProposal.jsx';
import VoiceDemo from './pages/VoiceDemo.jsx';
import CrmSettings from './pages/CrmSettings.jsx';
import AppFolioSettings from './pages/AppFolioSettings.jsx';
import PilotClientDashboard from './pages/PilotClientDashboard.jsx';
import Login from './pages/Login.jsx';

const navSections = [
  {
    title: 'Operations',
    items: [
      { path: '/', label: 'Command Center', icon: LayoutDashboard },
      { path: '/properties', label: 'Properties', icon: Home },
      { path: '/agents', label: 'AI Employees', icon: Users },
      { path: '/maintenance', label: 'Maintenance', icon: Wrench },
      { path: '/voice-demo', label: 'AI Voice Desk', icon: Sparkles },
      { path: '/scheduling', label: 'Scheduling', icon: Calendar },
      { path: '/documents', label: 'Documents', icon: FileText },
    ],
  },
  {
    title: 'Growth & Insights',
    items: [
      { path: '/marketing', label: 'Outreach (CRM)', icon: Send },
      { path: '/reporting', label: 'Reporting', icon: BarChart3 },
      { path: '/billing', label: 'Billing', icon: DollarSign },
    ],
  },
  {
    title: 'Integrations & Admin',
    items: [
      { path: '/admin/settings/crm', label: 'CRM Settings', icon: Settings },
      { path: '/admin/settings/appfolio', label: 'AppFolio Settings', icon: Building2 },
      { path: '/admin/pilots', label: 'Admin: Pilots', icon: ShieldCheck },
    ],
  },
];

function NavLink({ item, isActive, onSelect }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      onClick={onSelect}
      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group ${
        isActive
          ? 'bg-blue-600 text-white font-semibold shadow-md shadow-blue-950/30'
          : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
      }`}
    >
      <Icon size={18} className={`transition ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-blue-400'}`} />
      <span className="text-sm">{item.label}</span>
      {isActive && <ChevronRight size={14} className="ml-auto text-blue-200" />}
    </Link>
  );
}

function SidebarContent({ user, onNavigate }) {
  const location = useLocation();
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-200">
      <div className="p-5 border-b border-slate-800/80">
        <Link to="/landing" className="flex items-center gap-3 group">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-950/50">
            <Sparkles size={18} className="text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold text-white tracking-tight leading-tight">PropelAI</h1>
              <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 border border-emerald-500/20">
                Prop Pulse
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5">Property Operations Desk</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-3 space-y-3.5 overflow-y-auto">
        {navSections.map((section) => (
          <div key={section.title}>
            <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.path}
                  item={item}
                  isActive={location.pathname === item.path}
                  onSelect={onNavigate}
                />
              ))}
            </div>
          </div>
        ))}

        <div className="pt-3 border-t border-slate-800/80">
          <Link
            to="/portal"
            target="_blank"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:bg-slate-900 hover:text-slate-100 transition-all group"
          >
            <Activity size={18} className="text-slate-500 group-hover:text-emerald-400 transition" />
            <span className="text-sm">Public Tenant Portal</span>
          </Link>
        </div>
      </nav>

      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{user?.email}</p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400 mt-0.5">
                {user?.role || 'owner'} workspace
              </p>
            </div>
            <button
              type="button"
              title="Sign out"
              aria-label="Sign out"
              className="p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition"
              onClick={async () => {
                await fetch('/api/auth/logout', { method: 'POST' });
                window.location.assign('/login');
              }}
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>

        <div
          className="bg-gradient-to-br from-blue-600 to-indigo-700 p-4 rounded-xl text-white cursor-pointer hover:from-blue-500 hover:to-indigo-600 transition-all shadow-lg shadow-blue-950/40"
          onClick={() => setUpgradeOpen(!upgradeOpen)}
        >
          <p className="text-[10px] opacity-80 mb-1 uppercase tracking-wider font-bold">Active Plan</p>
          <p className="font-bold text-sm">Pro Workforce</p>
          <p className="text-[11px] text-blue-100">3 AI Employees · $499/mo</p>
          {upgradeOpen && (
            <p className="mt-2 text-[11px] text-blue-100/90 leading-relaxed">
              Multi-company scaling &amp; AppFolio sync enabled via admin billing.
            </p>
          )}
          <Link
            to="/billing"
            onClick={(e) => e.stopPropagation()}
            className="mt-3 block text-center w-full bg-white/15 backdrop-blur-sm text-white py-2 rounded-lg text-xs font-bold hover:bg-white/25 transition border border-white/15"
          >
            Manage Plan
          </Link>
        </div>
      </div>
    </div>
  );
}

function DashboardLayout({ user }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden lg:block w-68 shrink-0 border-r border-slate-800">
        <SidebarContent user={user} />
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setMobileNavOpen(false)} />
          <div className="relative w-72 max-w-full h-full shadow-2xl">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-4 right-4 z-10 p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X size={18} />
            </button>
            <SidebarContent user={user} onNavigate={() => setMobileNavOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-slate-950 text-white px-4 h-14 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
              <Sparkles size={15} className="text-white" />
            </div>
            <span className="font-bold text-sm">PropelAI · Prop Pulse</span>
          </div>
          <button
            type="button"
            aria-label="Open navigation"
            onClick={() => setMobileNavOpen(true)}
            className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
          >
            <Menu size={20} />
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-6 lg:p-8 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/marketing" element={<Marketing />} />
            <Route path="/billing" element={<Billing />} />
            <Route path="/properties" element={<Properties />} />
            <Route path="/scheduling" element={<Scheduling />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/voice-demo" element={<VoiceDemo />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/reporting" element={<Reporting />} />
            <Route path="/agents" element={<Agents />} />
            <Route path="/admin/pilots" element={<AdminPilots />} />
            <Route path="/admin/pilots/:id/report" element={<PilotSuccessReport />} />
            <Route path="/admin/pilots/:id/expansion-proposal" element={<ExpansionProposal />} />
            <Route path="/admin/settings/crm" element={<CrmSettings />} />
            <Route path="/admin/settings/appfolio" element={<AppFolioSettings />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function ProtectedApp() {
  const location = useLocation();
  const [state, setState] = useState({ loading: true, user: null });

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me')
      .then(async (response) => {
        if (!response.ok) return null;
        const payload = await response.json();
        return payload.user;
      })
      .catch(() => null)
      .then((user) => {
        if (active) setState({ loading: false, user });
      });
    return () => { active = false; };
  }, []);

  if (state.loading) {
    return <div className="min-h-screen grid place-items-center bg-slate-50 text-slate-500 font-medium">Loading workspace…</div>;
  }
  if (!state.user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <DashboardLayout user={state.user} />;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/portal" element={<TenantPortal />} />
        <Route path="/tenant/portal/:pilotId" element={<TenantPortal />} />
        <Route path="/pilot/dashboard/:pilotId" element={<PilotClientDashboard />} />
        <Route path="/landing" element={<Landing />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/*" element={<ProtectedApp />} />
      </Routes>
    </Router>
  );
}

export default App;
