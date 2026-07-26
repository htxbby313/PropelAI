import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, Plus, Mail, Phone, Calendar, Bot, Trash2, ExternalLink, Loader2, Sparkles, Activity } from 'lucide-react';
import Pricing from '../components/Pricing';

const API_URL = '/api';

const agentTypeConfig = {
  maintenance: { icon: Activity, color: 'text-emerald-500', bg: 'bg-emerald-50', label: 'Maintenance AI' },
  email: { icon: Mail, color: 'text-sky-500', bg: 'bg-sky-50', label: 'Email Agent' },
  voice: { icon: Phone, color: 'text-blue-500', bg: 'bg-blue-50', label: 'Voice Agent' },
  scheduling: { icon: Calendar, color: 'text-purple-500', bg: 'bg-purple-50', label: 'Scheduling AI' },
  leasing: { icon: Users, color: 'text-indigo-500', bg: 'bg-indigo-50', label: 'Leasing AI' },
  general: { icon: Bot, color: 'text-slate-500', bg: 'bg-slate-50', label: 'General AI' },
};

function Agents() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hiring, setHiring] = useState(false);
  const [showHireModal, setShowHireModal] = useState(false);
  const [newAgentName, setNewAgentName] = useState('');
  const [newAgentType, setNewAgentType] = useState('email');

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      const res = await axios.get(`${API_URL}/agents`);
      setAgents(res.data);
    } catch (err) {
      console.error('Error fetching agents:', err);
    } finally {
      setLoading(false);
    }
  };

  const hireAgent = async () => {
    if (!newAgentName.trim()) return;
    setHiring(true);
    try {
      await axios.post(`${API_URL}/agents`, {
        name: newAgentName,
        type: newAgentType,
        config: { industry: 'property-management' }
      });
      setNewAgentName('');
      setShowHireModal(false);
      fetchAgents();
    } catch (err) {
      console.error('Error hiring agent:', err);
    } finally {
      setHiring(false);
    }
  };

  const removeAgent = async (id) => {
    // API doesn't have DELETE, so we'll just re-fetch
    alert('Agent removal available in Enterprise plan. Contact support.');
  };

  const getStats = () => {
    return {
      total: agents.length,
      email: agents.filter(a => a.type === 'email').length,
      voice: agents.filter(a => a.type === 'voice').length,
      scheduler: agents.filter(a => a.type === 'scheduler').length,
    };
  };

  const stats = getStats();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Bot size={24} className="text-blue-600" /> AI Workforce
          </h2>
          <p className="text-gray-500 text-sm">Hire, manage, and monitor your AI employees.</p>
        </div>
        <button 
          onClick={() => setShowHireModal(true)}
          className="bg-blue-600 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 hover:bg-blue-700 transition shadow-lg shadow-blue-200 hover:shadow-blue-300 font-medium"
        >
          <Plus size={20} /> Hire AI Employee
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Total Agents</p>
          <p className="text-2xl font-bold mt-1">{stats.total}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-50 shadow-sm">
          <p className="text-xs text-blue-400 font-bold uppercase tracking-wider">Email</p>
          <p className="text-2xl font-bold mt-1 flex items-center gap-2">
            <Mail size={18} className="text-blue-500" /> {stats.email}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-green-50 shadow-sm">
          <p className="text-xs text-green-400 font-bold uppercase tracking-wider">Voice</p>
          <p className="text-2xl font-bold mt-1 flex items-center gap-2">
            <Phone size={18} className="text-green-500" /> {stats.voice}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-purple-50 shadow-sm">
          <p className="text-xs text-purple-400 font-bold uppercase tracking-wider">Scheduler</p>
          <p className="text-2xl font-bold mt-1 flex items-center gap-2">
            <Calendar size={18} className="text-purple-500" /> {stats.scheduler}
          </p>
        </div>
      </div>

      {/* Active Agents */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex items-center justify-between">
          <h3 className="font-bold text-gray-900 flex items-center gap-2">
            <Sparkles size={18} className="text-blue-500" /> Active AI Employees
          </h3>
          <span className="text-xs text-gray-400 bg-gray-50 px-3 py-1 rounded-full font-medium">
            {agents.length} deployed
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-400 flex flex-col items-center gap-3">
            <Loader2 className="animate-spin" size={24} />
            <p>Loading workforce...</p>
          </div>
        ) : agents.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Users size={32} className="text-gray-300" />
            </div>
            <p className="text-gray-400 font-medium">No AI employees hired yet</p>
            <p className="text-gray-300 text-sm mt-1">Hire your first AI employee to get started.</p>
            <button 
              onClick={() => setShowHireModal(true)}
              className="mt-4 bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-blue-700 transition shadow-sm"
            >
              <Plus size={16} className="inline mr-1" /> Hire Your First AI
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {agents.map(agent => {
              const config = agentTypeConfig[agent.type] || agentTypeConfig.general;
              const Icon = config.icon;
              return (
                <div key={agent.id} className="p-5 hover:bg-gray-50 transition flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 ${config.bg} rounded-xl flex items-center justify-center`}>
                      <Icon size={20} className={config.color} />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900">{agent.name}</h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-gray-400">{config.label}</span>
                        <span className={`w-1.5 h-1.5 rounded-full ${agent.status === 'active' ? 'bg-green-500' : 'bg-gray-300'}`} />
                        <span className={`text-[10px] font-bold uppercase ${agent.status === 'active' ? 'text-green-600' : 'text-gray-400'}`}>
                          {agent.status}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition">
                    <span className="text-[10px] text-gray-400">
                      Hired: {new Date(agent.created_at).toLocaleDateString()}
                    </span>
                    <button 
                      onClick={() => removeAgent(agent.id)}
                      className="p-2 text-gray-300 hover:text-red-500 transition"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Hire Modal */}
      {showHireModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Hire AI Employee</h3>
            <p className="text-sm text-gray-500 mb-6">Configure your new AI team member.</p>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 block">Employee Name</label>
                <input 
                  type="text"
                  placeholder="e.g. Leasing Assistant Alpha"
                  className="w-full border border-gray-200 p-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                  value={newAgentName}
                  onChange={e => setNewAgentName(e.target.value)}
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 block">Specialization</label>
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(agentTypeConfig).map(([type, cfg]) => {
                    const Icon = cfg.icon;
                    const isSelected = newAgentType === type;
                    return (
                      <button
                        key={type}
                        onClick={() => setNewAgentType(type)}
                        className={`p-3 rounded-xl border-2 text-center transition ${
                          isSelected 
                            ? 'border-blue-500 bg-blue-50 text-blue-700' 
                            : 'border-gray-100 bg-gray-50 text-gray-400 hover:border-gray-200'
                        }`}
                      >
                        <Icon size={20} className="mx-auto mb-1" />
                        <span className="text-[10px] font-bold">{cfg.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button 
                onClick={() => setShowHireModal(false)}
                className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-medium hover:bg-gray-200 transition"
              >
                Cancel
              </button>
              <button 
                onClick={hireAgent}
                disabled={hiring || !newAgentName.trim()}
                className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {hiring ? <Loader2 className="animate-spin" size={18} /> : <Plus size={18} />}
                {hiring ? 'Hiring...' : 'Hire Employee'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pricing Plans */}
      <Pricing />
    </div>
  );
}

export default Agents;
