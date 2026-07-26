import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  User, Users, Activity, Plus, Mail, Calendar, Phone, 
  TrendingUp, BarChart3, CheckCircle2, Zap
} from 'lucide-react';

const API_URL = '/api';

function StatCard({ title, value, icon: Icon, color, suffix = '' }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
      <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center`}>
        <Icon size={24} className="text-white" />
      </div>
      <div>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}{suffix}</p>
      </div>
    </div>
  );
}

function Dashboard() {
  const [agents, setAgents] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ mrr: 0, conversion_rate: 0, task_volume: 0 });

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [agentsRes, tasksRes, statsRes] = await Promise.all([
        axios.get(`${API_URL}/agents`),
        axios.get(`${API_URL}/tasks`),
        axios.get(`${API_URL}/stats`)
      ]);
      setAgents(agentsRes.data);
      setTasks(tasksRes.data);
      setStats(statsRes.data);
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  const createAgent = async () => {
    const names = ['Leasing Agent', 'Maintenance Coordinator', 'Inquiry Handler'];
    const name = names[Math.floor(Math.random() * names.length)];
    const types = ['maintenance', 'voice', 'scheduling'];
    const type = types[Math.floor(Math.random() * types.length)];

    try {
      await axios.post(`${API_URL}/agents`, {
        name: `${name} ${agents.length + 1}`,
        type,
        config: { industry: 'property-management' }
      });
      fetchData();
    } catch (err) {
      console.error('Error creating agent:', err);
    }
  };

  const simulateInquiry = async () => {
    try {
      await axios.post(`${API_URL}/simulation/trigger`);
      fetchData();
    } catch (err) {
      console.error('Error simulating inquiry:', err);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Portfolio Overview</h2>
          <p className="text-gray-500">Your AI workforce is running smoothly.</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={simulateInquiry}
            className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition shadow-sm font-semibold"
          >
            <Zap size={18} className="text-amber-500" /> Simulate Activity
          </button>
          <button 
            onClick={createAgent}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition shadow-md font-semibold"
          >
            <Plus size={20} /> Hire AI Employee
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Monthly Revenue" 
          value={`${stats.mrr}`} 
          icon={TrendingUp} 
          color="bg-emerald-500" 
        />
        <StatCard 
          title="Lead Conversion" 
          value={stats.conversion_rate} 
          suffix="%"
          icon={BarChart3} 
          color="bg-blue-500" 
        />
        <StatCard 
          title="AI Tasks (30d)" 
          value={stats.task_volume} 
          icon={CheckCircle2} 
          color="bg-purple-500" 
        />
        <StatCard 
          title="Active Agents" 
          value={agents.length} 
          icon={Users} 
          color="bg-orange-500" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-700 font-bold uppercase tracking-tight">
            <User size={20} className="text-blue-500" /> Active AI Workforce
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {agents.length === 0 ? (
              <div className="col-span-2 bg-white p-12 rounded-2xl border-2 border-dashed border-gray-200 text-center text-gray-500">
                <Users size={48} className="mx-auto mb-4 opacity-20" />
                <p>No AI employees hired yet.</p>
              </div>
            ) : (
              agents.map(agent => (
                <div key={agent.id} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition group">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-lg group-hover:text-blue-600 transition">{agent.name}</h3>
                      <span className="text-xs text-gray-400 capitalize bg-gray-50 px-2 py-0.5 rounded font-medium">{agent.type} Specialist</span>
                    </div>
                    <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                      {agent.status}
                    </span>
                  </div>
                  <div className="flex gap-3 mt-4">
                    <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
                      {(agent.type === 'email' || agent.type === 'general') && <Mail className="text-blue-500" size={16} />}
                      {(agent.type === 'voice') && <Phone className="text-green-500" size={16} />}
                      {(agent.type === 'scheduler' || agent.type === 'scheduling') && <Calendar className="text-purple-500" size={16} />}
                      {(agent.type === 'maintenance') && <Activity className="text-emerald-500" size={16} />}
                    </div>
                    <div className="text-xs text-gray-500 flex flex-col justify-center">
                      <span className="font-medium">Active & Monitoring</span>
                      <span>Hired: {new Date(agent.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-700 font-bold uppercase tracking-tight">
            <Activity size={20} className="text-blue-500" /> Live AI Activity
          </h3>
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm h-[600px] flex flex-col">
            <div className="overflow-y-auto flex-1">
              {tasks.length === 0 ? (
                <div className="p-12 text-center text-gray-400 text-sm">
                  Waiting for activity...
                </div>
              ) : (
                tasks.map(task => (
                  <div key={task.id} className="p-4 border-b border-gray-50 last:border-0 hover:bg-blue-50 transition cursor-pointer">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-xs capitalize text-blue-600">{task.type.replace(/_/g, ' ')}</span>
                      <span className="text-[10px] text-gray-400">
                        {new Date(task.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 font-mono bg-gray-50 p-2 rounded mt-2 truncate">
                      {task.payload ? JSON.stringify(JSON.parse(task.payload)) : 'No details'}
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
