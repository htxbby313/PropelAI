import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  User, Users, Activity, Plus, Mail, Calendar, Phone,
  TrendingUp, BarChart3, CheckCircle2, Zap, ShieldCheck
} from 'lucide-react';

const API_URL = '/api';

function StatCard({ title, value, icon: Icon, color, suffix = '' }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex items-center gap-4 hover:shadow-md transition">
      <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center shadow-sm`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{title}</p>
        <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{value}{suffix}</p>
      </div>
    </div>
  );
}

function formatTaskPayload(rawPayload) {
  if (!rawPayload) return 'No details';
  try {
    const parsed = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
    return parsed?.message || JSON.stringify(parsed);
  } catch {
    return String(rawPayload);
  }
}

function Dashboard() {
  const [agents, setAgents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ mrr: 0, conversion_rate: 0, task_volume: 0 });
  const [notice, setNotice] = useState('');

  const fetchData = async () => {
    try {
      const [agentsRes, tasksRes, statsRes] = await Promise.all([
        axios.get(`${API_URL}/agents`),
        axios.get(`${API_URL}/tasks`),
        axios.get(`${API_URL}/stats`),
      ]);
      setAgents(Array.isArray(agentsRes.data) ? agentsRes.data : []);
      setTasks(Array.isArray(tasksRes.data) ? tasksRes.data : []);
      setStats(statsRes.data || { mrr: 0, conversion_rate: 0, task_volume: 0 });
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const createAgent = async () => {
    const names = ['Leasing Agent', 'Maintenance Coordinator', 'Inquiry Handler'];
    const name = names[Math.floor(Math.random() * names.length)];
    const types = ['maintenance', 'voice', 'scheduling'];
    const type = types[Math.floor(Math.random() * types.length)];

    try {
      await axios.post(`${API_URL}/agents`, {
        name: `${name} ${agents.length + 1}`,
        type,
        config: { industry: 'property-management' },
      });
      fetchData();
    } catch (err) {
      console.error('Error creating agent:', err);
    }
  };

  const simulateInquiry = async () => {
    setNotice('');
    try {
      await axios.post(`${API_URL}/simulation/trigger`);
      fetchData();
    } catch (err) {
      setNotice(err.response?.data?.error || 'Add a property first before running a maintenance simulation.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-2">
            <ShieldCheck size={13} /> Company-Scoped Live Desk
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Operations Command Center</h2>
          <p className="text-slate-500 text-sm mt-1">Monitor your AI workforce, maintenance triage velocity, and portfolio automation.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={simulateInquiry}
            className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2.5 rounded-xl hover:bg-slate-50 transition shadow-sm font-semibold text-sm"
          >
            <Zap size={17} className="text-amber-500" /> Simulate Activity
          </button>
          <button
            onClick={createAgent}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl hover:bg-blue-700 transition shadow-md shadow-blue-600/20 font-semibold text-sm"
          >
            <Plus size={18} /> Hire AI Employee
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Monthly Revenue"
          value={`$${Number(stats.mrr || 0).toLocaleString()}`}
          icon={TrendingUp}
          color="bg-emerald-600"
        />
        <StatCard
          title="Lead Conversion"
          value={stats.conversion_rate || 0}
          suffix="%"
          icon={BarChart3}
          color="bg-blue-600"
        />
        <StatCard
          title="AI Tasks (30d)"
          value={stats.task_volume || 0}
          icon={CheckCircle2}
          color="bg-indigo-600"
        />
        <StatCard
          title="Active Agents"
          value={agents.length}
          icon={Users}
          color="bg-slate-800"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-5">
          <h3 className="text-sm font-bold flex items-center gap-2 text-slate-700 uppercase tracking-wider">
            <User size={18} className="text-blue-600" /> Active AI Workforce
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {agents.length === 0 ? (
              <div className="col-span-2 bg-white p-12 rounded-2xl border-2 border-dashed border-slate-200 text-center text-slate-500">
                <Users size={42} className="mx-auto mb-3 text-slate-300" />
                <p className="font-semibold text-slate-700">No AI employees hired yet</p>
                <p className="text-xs text-slate-400 mt-1">Click &ldquo;Hire AI Employee&rdquo; to deploy your first coordinator.</p>
              </div>
            ) : (
              agents.map((agent) => (
                <div key={agent.id} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition group">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="font-bold text-base text-slate-900 group-hover:text-blue-600 transition">{agent.name}</h4>
                      <span className="inline-block mt-1 text-[11px] text-slate-500 capitalize bg-slate-100 px-2.5 py-0.5 rounded-md font-medium">
                        {agent.type} Specialist
                      </span>
                    </div>
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                      {agent.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-4 pt-4 border-t border-slate-100">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                      {(agent.type === 'email' || agent.type === 'general') && <Mail className="text-blue-600" size={16} />}
                      {agent.type === 'voice' && <Phone className="text-emerald-600" size={16} />}
                      {(agent.type === 'scheduler' || agent.type === 'scheduling') && <Calendar className="text-indigo-600" size={16} />}
                      {agent.type === 'maintenance' && <Activity className="text-emerald-600" size={16} />}
                    </div>
                    <div className="text-xs text-slate-500 flex flex-col justify-center">
                      <span className="font-semibold text-slate-700">Active &amp; Monitoring</span>
                      <span>Hired: {new Date(agent.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-5">
          <h3 className="text-sm font-bold flex items-center gap-2 text-slate-700 uppercase tracking-wider">
            <Activity size={18} className="text-blue-600" /> Live AI Activity
          </h3>
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm h-[540px] flex flex-col">
            <div className="overflow-y-auto flex-1 divide-y divide-slate-100">
              {tasks.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-sm">
                  Waiting for activity...
                </div>
              ) : (
                tasks.map((task) => (
                  <div key={task.id} className="p-4 hover:bg-slate-50 transition">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="font-bold text-xs capitalize text-blue-600">{String(task.type || 'task').replace(/_/g, ' ')}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(task.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 px-3 py-2 rounded-lg truncate">
                      {formatTaskPayload(task.payload)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
