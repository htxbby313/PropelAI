import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Send, UserPlus, Mail, Phone, ExternalLink, TrendingUp, 
  Users, Target, DollarSign, ArrowUpRight, Filter, BarChart3, 
  Clock, CheckCircle2, XCircle, Zap, Loader2, Shield, Star
} from 'lucide-react';

const API_URL = '/api';

// Tier classification based on lead notes
function classifyTier(lead) {
  const notes = (lead.notes || '').toLowerCase();
  const tier1Keywords = ['500+', '1000+', 'pro plan', 'enterprise', 'large portfolio', 'multiple properties', 'regional', 'chain'];
  const matchesTier1 = tier1Keywords.some(kw => notes.includes(kw));
  if (matchesTier1) return 1;
  // Leads from known property management firms with specific contact info
  if (lead.company_name && lead.email) return 1;
  return 2;
}

const statusColors = {
  new: { bg: 'bg-gray-100', text: 'text-gray-600', label: 'New' },
  contacted: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Contacted' },
  qualified: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Qualified' },
  demo_scheduled: { bg: 'bg-purple-100', text: 'text-purple-700', label: 'Demo Scheduled' },
  closed: { bg: 'bg-green-100', text: 'text-green-700', label: 'Closed Won' },
};

function PipelineCard({ label, count, icon, color, bg, trend }) {
  return (
    <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
      <div className="flex justify-between items-start mb-3">
        <div className={`p-2 ${bg} rounded-lg`}>{icon}</div>
        {trend && (
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${trend >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">{label}</p>
      <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{count}</p>
    </div>
  );
}

function Marketing() {
  const [leads, setLeads] = useState([]);
  const [bills, setBills] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newLead, setNewLead] = useState({ company_name: '', contact_name: '', email: '', notes: '' });
  const [sendingEmail, setSendingEmail] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [leadsRes, billsRes] = await Promise.all([
        axios.get(`${API_URL}/leads`),
        axios.get(`${API_URL}/billing`)
      ]);
      setLeads(leadsRes.data);
      setBills(billsRes.data);
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    await axios.post(`${API_URL}/leads`, newLead);
    setNewLead({ company_name: '', contact_name: '', email: '', notes: '' });
    setShowAdd(false);
    fetchData();
  };

  const updateStatus = async (id, status) => {
    await axios.patch(`${API_URL}/leads/${id}`, { status });
    fetchData();
  };

  const sendEmail = async (lead) => {
    setSendingEmail(lead.id);
    try {
      await axios.post(`${API_URL}/emails/send`, {
        recipient: lead.email,
        subject: `Automating your operations with Prop Pulse`,
        body: `Hi ${lead.contact_name || 'there'},\n\nI noticed you are managing properties at ${lead.company_name}. Prop Pulse can help you automate your maintenance triage and leasing inquiries with AI employees.\n\nWould you be open to a 10-minute demo?\n\nBest,\nThe Prop Pulse Team`
      });
      // Automatically update status to contacted
      if (lead.status === 'new' || !lead.status) {
        await updateStatus(lead.id, 'contacted');
      }
      alert(`Email sent to ${lead.email}`);
    } catch (err) {
      console.error('Error sending email:', err);
    } finally {
      setSendingEmail(null);
    }
  };

  const pipeline = {
    new: leads.filter(l => l.status === 'new' || !l.status).length,
    contacted: leads.filter(l => l.status === 'contacted').length,
    qualified: leads.filter(l => l.status === 'qualified').length,
    demo: leads.filter(l => l.status === 'demo_scheduled').length,
    closed: leads.filter(l => l.status === 'closed').length,
  };

  const total = leads.length;
  const conversionRate = total > 0 ? Math.round((pipeline.closed / total) * 100) : 0;
  const mrr = bills.reduce((sum, b) => sum + b.amount, 0);

  // Lead tier segmentation
  const tier1Leads = leads.filter(l => classifyTier(l) === 1);
  const tier2Leads = leads.filter(l => classifyTier(l) === 2);
  const tier1Closed = tier1Leads.filter(l => l.status === 'closed').length;
  const tier2Closed = tier2Leads.filter(l => l.status === 'closed').length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">CRM & Outreach</h2>
          <p className="text-gray-500">Track your sales pipeline and lead conversion.</p>
        </div>
        <button 
          onClick={() => setShowAdd(!showAdd)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition shadow-sm"
        >
          <UserPlus size={20} /> Add Lead
        </button>
      </div>

      {/* Pipeline Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        <PipelineCard label="Total Leads" count={total} icon={<Users size={18} className="text-blue-600" />} bg="bg-blue-50" />
        <PipelineCard label="New" count={pipeline.new} icon={<Clock size={18} className="text-gray-500" />} bg="bg-gray-50" trend={12} />
        <PipelineCard label="Contacted" count={pipeline.contacted} icon={<Send size={18} className="text-blue-500" />} bg="bg-blue-50" trend={8} />
        <PipelineCard label="Demo Scheduled" count={pipeline.demo} icon={<Target size={18} className="text-purple-500" />} bg="bg-purple-50" trend={5} />
        <PipelineCard label="Closed Won" count={pipeline.closed} icon={<CheckCircle2 size={18} className="text-green-500" />} bg="bg-green-50" />
      </div>

      {/* Lead Tier Segmentation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className={`p-5 rounded-xl border-2 shadow-sm transition ${
          tier1Leads.length > 0 ? 'border-blue-200 bg-gradient-to-br from-blue-50 to-white' : 'border-gray-100 bg-white'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Star size={20} className="text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900">Tier 1 — Priority Leads</h3>
              <p className="text-xs text-gray-400">High-value prospects · Large portfolios</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-extrabold text-gray-900">{tier1Leads.length}</p>
              <p className="text-[10px] text-gray-400 uppercase font-bold">Total</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-blue-600">
                {tier1Leads.length > 0 ? Math.round((tier1Closed / tier1Leads.length) * 100) : 0}%
              </p>
              <p className="text-[10px] text-gray-400 uppercase font-bold">Close Rate</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-green-600">{tier1Closed}</p>
              <p className="text-[10px] text-gray-400 uppercase font-bold">Closed</p>
            </div>
          </div>
        </div>

        <div className={`p-5 rounded-xl border-2 shadow-sm transition ${
          tier2Leads.length > 0 ? 'border-gray-200 bg-gradient-to-br from-gray-50 to-white' : 'border-gray-100 bg-white'
        }`}>
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-gray-100 rounded-lg">
              <Users size={20} className="text-gray-500" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900">Tier 2 — Nurturing</h3>
              <p className="text-xs text-gray-400">Smaller portfolios · Building pipeline</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-extrabold text-gray-900">{tier2Leads.length}</p>
              <p className="text-[10px] text-gray-400 uppercase font-bold">Total</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-gray-600">
                {tier2Leads.length > 0 ? Math.round((tier2Closed / tier2Leads.length) * 100) : 0}%
              </p>
              <p className="text-[10px] text-gray-400 uppercase font-bold">Close Rate</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-green-600">{tier2Closed}</p>
              <p className="text-[10px] text-gray-400 uppercase font-bold">Closed</p>
            </div>
          </div>
        </div>
      </div>

      {/* Conversion Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Lead-to-Close Rate</p>
          <div className="flex items-end gap-3">
            <p className="text-4xl font-extrabold text-gray-900">{conversionRate}%</p>
            <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full font-bold mb-1">Target: 20%</span>
          </div>
          <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden mt-4">
            <div 
              className="bg-blue-600 h-full rounded-full transition-all duration-1000" 
              style={{ width: `${Math.min(conversionRate * 5, 100)}%` }}
            />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Pipeline Value (MRR)</p>
          <div className="flex items-end gap-3">
            <p className="text-4xl font-extrabold text-gray-900">${mrr.toLocaleString()}</p>
            <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full font-bold mb-1">+25% MoM</span>
          </div>
          <div className="flex items-center gap-1 mt-3 text-xs text-green-600">
            <ArrowUpRight size={14} />
            <span className="font-medium">Target MRR: $1,500</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Funnel Health</p>
          <div className="space-y-3 mt-3">
            {[
              { label: 'New → Contacted', rate: total > 0 ? Math.round((pipeline.contacted / Math.max(total, 1)) * 100) : 0, color: 'bg-blue-500' },
              { label: 'Contacted → Demo', rate: pipeline.contacted > 0 ? Math.round((pipeline.demo / pipeline.contacted) * 100) : 0, color: 'bg-purple-500' },
              { label: 'Demo → Closed', rate: pipeline.demo > 0 ? Math.round((pipeline.closed / pipeline.demo) * 100) : 0, color: 'bg-green-500' },
            ].map((item, i) => (
              <div key={i}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-500">{item.label}</span>
                  <span className="font-bold text-gray-700">{item.rate}%</span>
                </div>
                <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                  <div className={`${item.color} h-full rounded-full`} style={{ width: `${item.rate}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Lead Form */}
      {showAdd && (
        <form onSubmit={handleAdd} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4 max-w-2xl">
          <h3 className="font-bold text-gray-900 flex items-center gap-2"><UserPlus size={18} /> Add New Lead</h3>
          <div className="grid grid-cols-2 gap-4">
            <input 
              placeholder="Company Name" 
              className="input-field"
              value={newLead.company_name}
              onChange={e => setNewLead({...newLead, company_name: e.target.value})}
              required
            />
            <input 
              placeholder="Contact Name" 
              className="input-field"
              value={newLead.contact_name}
              onChange={e => setNewLead({...newLead, contact_name: e.target.value})}
            />
            <input 
              placeholder="Email" 
              className="input-field"
              value={newLead.email}
              onChange={e => setNewLead({...newLead, email: e.target.value})}
            />
          </div>
          <textarea 
            placeholder="Notes (Current stack, portfolio size, etc.)" 
            className="input-field h-20"
            value={newLead.notes}
            onChange={e => setNewLead({...newLead, notes: e.target.value})}
          />
          <div className="flex gap-3">
            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-bold">Add to Pipeline</button>
            <button type="button" onClick={() => setShowAdd(false)} className="bg-gray-100 text-gray-600 px-4 py-2 rounded-lg text-sm font-bold">Cancel</button>
          </div>
        </form>
      )}

      {/* Lead Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
          <h3 className="font-bold text-sm text-gray-700 flex items-center gap-2"><Filter size={16} /> Lead Pipeline</h3>
          <span className="text-xs text-gray-400">{leads.length} total</span>
        </div>
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="p-4 text-xs font-bold text-gray-400 uppercase">Company</th>
              <th className="p-4 text-xs font-bold text-gray-400 uppercase">Contact</th>
              <th className="p-4 text-xs font-bold text-gray-400 uppercase">Status</th>
              <th className="p-4 text-xs font-bold text-gray-400 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.length === 0 ? (
              <tr><td colSpan="4" className="p-12 text-center text-gray-400">No leads found. Time to find some clients!</td></tr>
            ) : (
              leads.map(lead => {
                const sc = statusColors[lead.status] || statusColors.new;
                return (
                  <tr key={lead.id} className="border-b border-gray-100 hover:bg-gray-50 transition">
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-gray-900">{lead.company_name || 'Unknown'}</p>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                          classifyTier(lead) === 1 
                            ? 'bg-blue-100 text-blue-700' 
                            : 'bg-gray-100 text-gray-500'
                        }`}>
                          T{classifyTier(lead)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 truncate max-w-xs">{lead.notes}</p>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{lead.contact_name || '—'}</span>
                        <span className="text-xs text-blue-500">{lead.email}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <select 
                        value={lead.status || 'new'}
                        onChange={(e) => updateStatus(lead.id, e.target.value)}
                        className={`text-xs font-bold px-2 py-1 rounded-full border-0 outline-none cursor-pointer ${sc.bg} ${sc.text}`}
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="qualified">Qualified</option>
                        <option value="demo_scheduled">Demo Scheduled</option>
                        <option value="closed">Closed Won</option>
                      </select>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button 
                          onClick={() => sendEmail(lead)}
                          disabled={sendingEmail === lead.id}
                          className="p-2 text-gray-400 hover:text-blue-500 transition disabled:opacity-50" 
                          title="Send Email"
                        >
                          {sendingEmail === lead.id ? <Loader2 size={18} className="animate-spin" /> : <Mail size={18} />}
                        </button>
                        <button className="p-2 text-gray-400 hover:text-green-500 transition" title="Call"><Phone size={18} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Marketing;