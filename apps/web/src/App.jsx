import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Home, Users, Settings, Activity, BarChart3,
  FileText, Calendar, Send, DollarSign, ChevronRight, Sparkles,
  Wrench, Building2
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

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/properties', label: 'Properties', icon: Home },
  { path: '/agents', label: 'AI Employees', icon: Users },
  { path: '/scheduling', label: 'Scheduling', icon: Calendar },
  { path: '/maintenance', label: 'Maintenance', icon: Wrench },
  { path: '/voice-demo', label: 'AI Voice Desk', icon: Sparkles },
  { path: '/documents', label: 'Documents', icon: FileText },
  { path: '/marketing', label: 'Outreach (CRM)', icon: Send },
  { path: '/reporting', label: 'Reporting', icon: BarChart3 },
  { path: '/billing', label: 'Billing', icon: DollarSign },
  { path: '/admin/settings/crm', label: 'CRM Settings', icon: Settings },
  { path: '/admin/settings/appfolio', label: 'AppFolio Settings', icon: Building2 },
  { path: '/admin/pilots', label: 'Admin: Pilots', icon: Users },
];

function NavLink({ item, isActive }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      className={`flex items-center gap-3 p-3 rounded-lg transition-all group ${
        isActive
          ? 'bg-blue-50 text-blue-700 font-semibold shadow-sm'
          : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
      }`}
    >
      <Icon size={20} className={`transition ${isActive ? 'text-blue-600' : 'group-hover:scale-110'}`} />
      <span className="text-sm">{item.label}</span>
      {isActive && <ChevronRight size={14} className="ml-auto text-blue-400" />}
    </Link>
  );
}

function Sidebar({ user }) {
  const location = useLocation();
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col shrink-0">
      {/* Brand */}
      <div className="p-5 border-b border-gray-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-600 rounded-xl flex items-center justify-center shadow-sm">
            <Sparkles size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900 leading-tight">Prop Pulse</h1>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Property Management</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            item={item}
            isActive={location.pathname === item.path}
          />
        ))}

        {/* Divider */}
        <div className="pt-4 mt-4 border-t border-gray-100">
          <Link
            to="/portal"
            target="_blank"
            className="flex items-center gap-3 p-3 rounded-lg text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-all group"
          >
            <Activity size={20} className="group-hover:scale-110 transition" />
            <span className="text-sm">Public Portal</span>
          </Link>
        </div>
      </nav>

      {/* Plan Card */}
      <div className="p-4 border-t border-gray-100">
        <div className="mb-3 px-1">
          <p className="truncate text-xs font-semibold text-gray-700">{user?.email}</p>
          <button
            className="mt-1 text-xs font-semibold text-gray-500 hover:text-gray-900"
            onClick={async () => {
              await fetch('/api/auth/logout', { method: 'POST' });
              window.location.assign('/login');
            }}
          >
            Sign out
          </button>
        </div>
        <div 
          className="bg-gradient-to-br from-blue-600 to-blue-700 p-4 rounded-xl text-white cursor-pointer hover:from-blue-700 hover:to-blue-800 transition-all shadow-md"
          onClick={() => setUpgradeOpen(!upgradeOpen)}
        >
          <p className="text-[10px] opacity-80 mb-1 uppercase tracking-wider font-bold">Current Plan</p>
          <p className="font-bold text-sm">Pro Workforce</p>
          <p className="text-[10px] opacity-70">3 AI Employees · $499/mo</p>
          <button className="mt-3 w-full bg-white/20 backdrop-blur-sm text-white py-2 rounded-lg text-xs font-bold hover:bg-white/30 transition border border-white/10 shadow-sm">
            Upgrade Plan
          </button>
        </div>
      </div>
    </aside>
  );
}

function DashboardLayout({ user }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar user={user} />
      <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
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
    return <div className="min-h-screen grid place-items-center bg-gray-50 text-gray-500">Loading workspace…</div>;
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
