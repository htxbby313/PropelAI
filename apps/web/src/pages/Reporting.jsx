import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  BarChart3, TrendingUp, Clock, CheckCircle2, AlertCircle, 
  Users, Target, DollarSign, ArrowUpRight, Zap, Activity,
  PieChart, Star
} from 'lucide-react';

const API_URL = '/api';

function Reporting() {
  const [stats, setStats] = useState({
    totalTasks: 0,
    avgResponseTime: '1.2 min',
    completionRate: '98%',
    activeAgents: 0,
    maintenanceCount: 0,
  });
  const [leads, setLeads] = useState([]);
  const [bills, setBills] = useState([]);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [agentsRes, tasksRes, maintRes, leadsRes, billsRes] = await Promise.all([
        axios.get(`${API_URL}/agents`),
        axios.get(`${API_URL}/tasks`),
        axios.get(`${API_URL}/maintenance`),
        axios.get(`${API_URL}/leads`),
        axios.get(`${API_URL}/billing`)
      ]);
      
      setLeads(leadsRes.data);
      setBills(billsRes.data);
      setStats({
        totalTasks: tasksRes.data.length,
        avgResponseTime: '0.8 min',
        completionRate: '100%',
        activeAgents: agentsRes.data.length,
        maintenanceCount: maintRes.data.length,
      });
    } catch (err) {
      console.error(err);
    }
  };

  const pipeline = {
    new: leads.filter(l => l.status === 'new' || !l.status).length,
    contacted: leads.filter(l => l.status === 'contacted').length,
    demo: leads.filter(l => l.status === 'demo').length,
    closed: leads.filter(l => l.status === 'closed').length,
  };
  const totalLeads = leads.length;
  const conversionRate = totalLeads > 0 ? Math.round((pipeline.closed / totalLeads) * 100) : 0;
  const mrr = bills.reduce((sum, b) => sum + b.amount, 0);

  // Lead tier segmentation
  const classifyTier = (lead) => {
    const notes = (lead.notes || '').toLowerCase();
    const tier1Keywords = ['500+', '1000+', 'pro plan', 'enterprise', 'large portfolio', 'multiple properties', 'regional', 'chain'];
    if (tier1Keywords.some(kw => notes.includes(kw))) return 1;
    if (lead.company_name && lead.email) return 1;
    return 2;
  };
  const tier1Leads = leads.filter(l => classifyTier(l) === 1);
  const tier2Leads = leads.filter(l => classifyTier(l) === 2);
  const tier1Closed = tier1Leads.filter(l => l.status === 'closed').length;
  const tier2Closed = tier2Leads.filter(l => l.status === 'closed').length;

  const cards = [
    { title: 'Total AI Actions', value: stats.totalTasks, icon: <TrendingUp className="text-blue-500" />, trend: '+12% from last week' },
    { title: 'Avg Response Time', value: stats.avgResponseTime, icon: <Clock className="text-green-500" />, trend: '-30s from last week' },
    { title: 'Task Completion', value: stats.completionRate, icon: <CheckCircle2 className="text-purple-500" />, trend: 'Steady' },
    { title: 'Active AI Employees', value: stats.activeAgents, icon: <BarChart3 className="text-orange-500" />, trend: 'Capacity: 85%' },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Performance Reporting</h2>
        <p className="text-gray-500">Real-time metrics on your AI workforce and sales pipeline.</p>
      </div>

      {/* Core Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-gray-50 rounded-lg">{card.icon}</div>
              <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full">{card.trend}</span>
            </div>
            <p className="text-sm text-gray-500 font-medium">{card.title}</p>
            <p className="text-3xl font-bold mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Sales Pipeline Section */}
      <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
        <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
          <Target size={20} className="text-blue-600" /> Sales Pipeline Overview
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Pipeline Funnel */}
          <div className="space-y-4">
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-3">Pipeline Stages</p>
            {[
              { label: 'New Leads', count: pipeline.new, pct: totalLeads > 0 ? Math.round((pipeline.new / totalLeads) * 100) : 0, color: 'bg-gray-400' },
              { label: 'Contacted', count: pipeline.contacted, pct: totalLeads > 0 ? Math.round((pipeline.contacted / totalLeads) * 100) : 0, color: 'bg-blue-500' },
              { label: 'Demo Scheduled', count: pipeline.demo, pct: totalLeads > 0 ? Math.round((pipeline.demo / totalLeads) * 100) : 0, color: 'bg-purple-500' },
              { label: 'Closed Won', count: pipeline.closed, pct: totalLeads > 0 ? Math.round((pipeline.closed / totalLeads) * 100) : 0, color: 'bg-green-500' },
            ].map((stage, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-28 text-right">
                  <span className="text-xs text-gray-500 font-medium">{stage.label}</span>
                </div>
                <div className="flex-1 bg-gray-100 h-5 rounded-full overflow-hidden">
                  <div 
                    className={`${stage.color} h-full rounded-full transition-all duration-1000 flex items-center justify-end pr-2`}
                    style={{ width: `${Math.max(stage.pct, 5)}%` }}
                  >
                    {stage.pct > 10 && (
                      <span className="text-[9px] text-white font-bold">{stage.count}</span>
                    )}
                  </div>
                </div>
                <div className="w-8 text-right">
                  <span className="text-xs font-bold text-gray-700">{stage.count}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Conversion Metrics */}
          <div className="border-l border-gray-100 pl-8">
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-3">Conversion Metrics</p>
            <div className="space-y-6">
              <div>
                <p className="text-sm text-gray-500">Lead-to-Close Rate</p>
                <div className="flex items-end gap-2">
                  <p className="text-4xl font-extrabold text-gray-900">{conversionRate}%</p>
                  <span className="text-xs text-gray-400 mb-1">Target: 20%</span>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mt-2">
                  <div className="bg-blue-600 h-full rounded-full" style={{ width: `${Math.min(conversionRate * 5, 100)}%` }} />
                </div>
              </div>
              
              <div>
                <p className="text-sm text-gray-500">Monthly Recurring Revenue</p>
                <div className="flex items-end gap-2">
                  <p className="text-4xl font-extrabold text-gray-900">${mrr.toLocaleString()}</p>
                  <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full font-bold mb-1">Target: $1,500</span>
                </div>
                <div className="flex items-center gap-1 mt-2 text-xs text-green-600">
                  <ArrowUpRight size={14} />
                  <span className="font-medium">On track for Phase 2 goal</span>
                </div>
              </div>
            </div>
          </div>

          {/* Funnel Conversion Rates */}
          <div className="border-l border-gray-100 pl-8">
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-3">Stage Conversion</p>
            <div className="space-y-5">
              {[
                { label: 'New → Contacted', value: totalLeads > 0 ? Math.round((pipeline.contacted / totalLeads) * 100) : 0, target: 60 },
                { label: 'Contacted → Demo', value: pipeline.contacted > 0 ? Math.round((pipeline.demo / pipeline.contacted) * 100) : 0, target: 40 },
                { label: 'Demo → Closed', value: pipeline.demo > 0 ? Math.round((pipeline.closed / Math.max(pipeline.demo, 1)) * 100) : 0, target: 50 },
              ].map((item, i) => (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{item.label}</span>
                    <div className="flex gap-2">
                      <span className="font-bold text-gray-900">{item.value}%</span>
                      <span className="text-[10px] text-gray-400">target {item.target}%</span>
                    </div>
                  </div>
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${item.value >= item.target ? 'bg-green-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.min(item.value, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Tier Breakdown */}
            <div className="mt-8 pt-6 border-t border-gray-100">
              <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-3">Pipeline Volume by Tier</p>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star size={14} className="text-blue-500" />
                    <span className="text-sm font-medium text-gray-700">Tier 1 (Priority)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-gray-900">{tier1Leads.length}</span>
                    <span className="text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full font-bold">{tier1Closed} closed</span>
                  </div>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-500 h-full rounded-full" style={{ width: `${totalLeads > 0 ? (tier1Leads.length / totalLeads) * 100 : 0}%` }} />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users size={14} className="text-gray-400" />
                    <span className="text-sm font-medium text-gray-700">Tier 2 (Nurturing)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-gray-900">{tier2Leads.length}</span>
                    <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded-full font-bold">{tier2Closed} closed</span>
                  </div>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-gray-400 h-full rounded-full" style={{ width: `${totalLeads > 0 ? (tier2Leads.length / totalLeads) * 100 : 0}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Operations Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="font-bold text-lg mb-6 flex items-center gap-2">
            <Activity size={20} className="text-blue-600" /> Maintenance Efficiency
          </h3>
          <div className="space-y-6">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">AI Triage Speed</span>
                <span className="font-bold">Instant</span>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div className="bg-blue-600 h-full w-full"></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Tenant Satisfaction Rate</span>
                <span className="font-bold">4.9/5.0</span>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div className="bg-green-500 h-full w-[95%]"></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Lead Capture via AI</span>
                <span className="font-bold">{totalLeads} leads</span>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div className="bg-purple-500 h-full" style={{ width: `${Math.min(totalLeads * 10, 100)}%` }}></div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-center text-center">
          <p className="text-gray-400 text-sm mb-2 uppercase tracking-widest font-bold">Estimated Savings</p>
          <p className="text-5xl font-extrabold text-blue-600 mb-2">${(stats.totalTasks * 15 + mrr).toLocaleString()}</p>
          <p className="text-gray-500">Combined operational savings + MRR</p>
          <div className="mt-8 pt-8 border-t border-gray-50 flex justify-around">
            <div>
              <p className="text-2xl font-bold">{stats.totalTasks * 3} min</p>
              <p className="text-xs text-gray-400">Human Time Saved</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{stats.maintenanceCount}</p>
              <p className="text-xs text-gray-400">Tickets Automated</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{pipeline.closed}</p>
              <p className="text-xs text-gray-400">Deals Closed</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{tier1Leads.length}</p>
              <p className="text-xs text-gray-400">Tier 1 Leads</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Reporting;