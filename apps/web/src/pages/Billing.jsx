import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  CreditCard, DollarSign, Download, ArrowUpRight, Target, 
  Users, Trophy, TrendingUp, CheckCircle2, Sparkles, Plus
} from 'lucide-react';

const API_URL = '/api';

const PHASE2_MRR_TARGET = 1500;
const PHASE2_CUSTOMER_TARGET = 3;

function Billing() {
  const [invoices, setInvoices] = useState([]);
  const [leads, setLeads] = useState([]);
  const [summary, setStats] = useState({ mrr: 0, growth: '+25%' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [billsRes, leadsRes] = await Promise.all([
        axios.get(`${API_URL}/billing`),
        axios.get(`${API_URL}/leads`)
      ]);
      setInvoices(billsRes.data);
      setLeads(leadsRes.data);
      const total = billsRes.data.reduce((acc, curr) => acc + curr.amount, 0);
      setStats(prev => ({ ...prev, mrr: total }));
    } catch (err) {
      console.error(err);
    }
  };

  const simulateSubscription = async () => {
    await axios.post(`${API_URL}/billing/invoice`, {
      customer_id: Math.floor(Math.random() * 100),
      amount: 499.00,
      plan: 'Pro Agent Monthly'
    });
    fetchData();
  };

  const uniqueCustomers = new Set(invoices.map(i => i.customer_id)).size;
  const customerCount = uniqueCustomers;
  const mrr = summary.mrr;
  const mrrProgress = Math.min(Math.round((mrr / PHASE2_MRR_TARGET) * 100), 100);
  const customerProgress = Math.min(Math.round((customerCount / PHASE2_CUSTOMER_TARGET) * 100), 100);
  const closedLeads = leads.filter(l => l.status === 'closed').length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Revenue & Treasury</h2>
          <p className="text-gray-500">Track your Phase 2 launch progress and finances.</p>
        </div>
        <button 
          onClick={simulateSubscription}
          className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-green-700 transition shadow-sm"
        >
          <Plus size={20} /> Simulate New Sale
        </button>
      </div>

      {/* Phase 2 Goals Section */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
          <div className="flex items-center gap-2 mb-1">
            <Target size={18} />
            <h3 className="font-bold text-sm uppercase tracking-wider">Phase 2 Launch Goals</h3>
          </div>
          <p className="text-blue-100 text-xs">Target: {PHASE2_CUSTOMER_TARGET} customers · ${PHASE2_MRR_TARGET.toLocaleString()}/mo MRR</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
          {/* MRR Goal */}
          <div className="bg-gray-50 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <TrendingUp size={18} className="text-blue-600" />
                <span className="font-bold text-gray-900">Monthly Recurring Revenue</span>
              </div>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                mrr >= PHASE2_MRR_TARGET ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
              }`}>
                {mrr >= PHASE2_MRR_TARGET ? 'ACHIEVED' : `${mrrProgress}%`}
              </span>
            </div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-3xl font-extrabold text-gray-900">${mrr.toLocaleString()}</span>
              <span className="text-sm text-gray-400">/ ${PHASE2_MRR_TARGET.toLocaleString()} target</span>
            </div>
            <div className="w-full bg-gray-200 h-3 rounded-full overflow-hidden mt-2">
              <div 
                className={`h-full rounded-full transition-all duration-1000 ${mrr >= PHASE2_MRR_TARGET ? 'bg-green-500' : 'bg-blue-600'}`}
                style={{ width: `${mrrProgress}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>$0</span>
              <span>${(PHASE2_MRR_TARGET / 2).toLocaleString()}</span>
              <span>$${PHASE2_MRR_TARGET.toLocaleString()}</span>
            </div>
          </div>

          {/* Customer Goal */}
          <div className="bg-gray-50 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-blue-600" />
                <span className="font-bold text-gray-900">First {PHASE2_CUSTOMER_TARGET} Customers</span>
              </div>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                customerCount >= PHASE2_CUSTOMER_TARGET ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
              }`}>
                {customerCount >= PHASE2_CUSTOMER_TARGET ? 'ACHIEVED' : `${customerProgress}%`}
              </span>
            </div>
            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-extrabold text-gray-900">{customerCount}</span>
              <span className="text-sm text-gray-400">/ {PHASE2_CUSTOMER_TARGET} customers</span>
            </div>
            
            {/* Customer Progress Steps */}
            <div className="flex gap-2 mt-4">
              {Array.from({ length: PHASE2_CUSTOMER_TARGET }, (_, i) => (
                <div key={i} className="flex-1">
                  <div className={`h-12 rounded-xl flex items-center justify-center text-xs font-bold transition ${
                    i < customerCount 
                      ? 'bg-green-100 text-green-700 border-2 border-green-300' 
                      : 'bg-gray-100 text-gray-400 border-2 border-dashed border-gray-200'
                  }`}>
                    {i < customerCount ? (
                      <div className="flex items-center gap-1">
                        <CheckCircle2 size={14} />
                        Customer {i + 1}
                      </div>
                    ) : (
                      `Slot ${i + 1}`
                    )}
                  </div>
                </div>
              ))}
            </div>

            {customerCount < PHASE2_CUSTOMER_TARGET && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700 flex items-start gap-2">
                <Trophy size={16} className="text-blue-500 mt-0.5 shrink-0" />
                <span>{PHASE2_CUSTOMER_TARGET - customerCount} more customer{customerCount === PHASE2_CUSTOMER_TARGET - 1 ? '' : 's'} to reach Phase 2 goal!</span>
              </div>
            )}
          </div>
        </div>

        {/* Additional Metrics */}
        <div className="border-t border-gray-100 p-6 grid grid-cols-3 gap-6">
          <div className="text-center">
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Closed Won Leads</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">{closedLeads}</p>
          </div>
          <div className="text-center border-x border-gray-100">
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Avg Revenue/Customer</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">
              ${customerCount > 0 ? Math.round(mrr / customerCount) : 0}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Remaining to Target</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">
              ${Math.max(PHASE2_MRR_TARGET - mrr, 0).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Gross Revenue</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-1">${mrr.toLocaleString()}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm border-red-50">
          <p className="text-xs text-red-400 font-bold uppercase tracking-wider">AI API Costs</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-1">-${(mrr * 0.05).toFixed(2)}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm border-red-50">
          <p className="text-xs text-red-400 font-bold uppercase tracking-wider">Hosting & Ops</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-1">-$85.00</p>
        </div>
        <div className="bg-blue-600 p-6 rounded-2xl shadow-lg shadow-blue-100 text-white">
          <p className="text-xs opacity-80 font-bold uppercase tracking-wider">Net Profit (Cash)</p>
          <p className="text-3xl font-extrabold mt-1">${(mrr * 0.95 - 85).toFixed(2)}</p>
        </div>
      </div>

      {/* Payout & Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-gray-100 bg-blue-50 flex justify-between items-center">
            <h3 className="font-bold text-sm text-blue-700 flex items-center gap-2"><ArrowUpRight size={16} /> Owner's Withdrawal</h3>
            <span className="text-[10px] bg-blue-100 text-blue-600 px-2 py-0.5 rounded font-bold">READY FOR PAYOUT</span>
          </div>
          <div className="p-6">
            <div className="mb-6">
              <p className="text-xs text-gray-400 uppercase font-bold mb-1">Available for Deposit</p>
              <p className="text-4xl font-black text-gray-900">${(mrr * 0.95 - 85).toFixed(2)}</p>
            </div>
            
            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-100 flex items-center gap-3">
                <div className="w-10 h-10 bg-white rounded border border-gray-200 flex items-center justify-center">
                  <div className="w-6 h-4 bg-blue-600 rounded-sm opacity-20"></div>
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-700">CHASE BUSINESS CHECKING</p>
                  <p className="text-[10px] text-gray-400">•••• 8821 (Linked)</p>
                </div>
              </div>

              <button 
                onClick={() => alert('Payout Initiated! This amount will arrive in your Chase account in 1-2 business days.')}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition"
              >
                Withdraw Funds to Bank
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
            <h3 className="font-bold text-sm text-gray-700 flex items-center gap-2"><CreditCard size={16} /> Recent Transactions</h3>
            <span className="text-[10px] text-gray-400">{invoices.length} total</span>
          </div>
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] uppercase text-gray-400 font-bold border-b border-gray-100">
                <th className="p-4">Plan</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr><td colSpan="3" className="p-12 text-center text-gray-400">Waiting for first sale...</td></tr>
              ) : (
                invoices.map(inv => (
                  <tr key={inv.id} className="border-b border-gray-50 hover:bg-gray-50 transition text-sm">
                    <td className="p-4 font-medium">{inv.plan}</td>
                    <td className="p-4 font-bold text-gray-900">${inv.amount.toFixed(2)}</td>
                    <td className="p-4">
                      <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Billing;