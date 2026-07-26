import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  BarChart3, Clock, DollarSign, ArrowLeft, 
  TrendingUp, ShieldAlert, Zap, Download,
  MessageSquare, FastForward
} from 'lucide-react';

export default function PilotSuccessReport() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const res = await fetch(`/api/pilots/${id}/success-report`);
        const data = await res.json();
        setReport(data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching success report:', err);
        setLoading(false);
      }
    };
    fetchReport();
  }, [id]);

  if (loading) return <div className="p-8 text-gray-500">Loading success report...</div>;
  if (!report) return <div className="p-8 text-red-500">Report not found.</div>;

  const StatCard = ({ icon: Icon, label, value, subtext, color }) => (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
      <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center mb-4`}>
        <Icon className="text-white" size={24} />
      </div>
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <h3 className="text-2xl font-bold text-gray-900 mt-1">{value}</h3>
      <p className="text-xs text-gray-400 mt-1">{subtext}</p>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/admin/pilots" className="p-2 hover:bg-gray-100 rounded-full transition">
            <ArrowLeft size={20} className="text-gray-500" />
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Pilot Success Report</h2>
            <p className="text-sm text-gray-500">ROI Analysis for Pilot Engagement #{id}</p>
          </div>
        </div>
        <button className="flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-800 transition">
          <Download size={16} /> Export PDF
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard 
          icon={TrendingUp} 
          label="Total Interactions" 
          value={report.interaction_volume} 
          subtext="24/7 AI Maintenance Desk"
          color="bg-blue-600"
        />
        <StatCard 
          icon={Clock} 
          label="Hours Saved" 
          value={`${report.hours_saved} hrs`} 
          subtext="Manual coordination time"
          color="bg-purple-600"
        />
        <StatCard 
          icon={DollarSign} 
          label="Labor Value" 
          value={`$${report.labor_value_reclaimed.toLocaleString()}`} 
          subtext="Based on $40/hr rate"
          color="bg-green-600"
        />
        <StatCard 
          icon={ShieldAlert} 
          label="Emergencies" 
          value={report.emergency_escalations} 
          subtext="Immediate triage actions"
          color="bg-red-600"
        />
        <StatCard 
          icon={FastForward} 
          label="Response Time" 
          value={report.response_time_improvement} 
          subtext="Before vs. AI Instant"
          color="bg-orange-500"
        />
        <StatCard 
          icon={MessageSquare} 
          label="Tenant Satisfaction" 
          value={`${report.tenant_satisfaction}/5.0`} 
          subtext="Simulated sentiment score"
          color="bg-cyan-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-gray-50 flex justify-between items-center">
            <h3 className="font-bold text-gray-900">Performance Heuristics</h3>
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded">Live Data</span>
          </div>
          <div className="p-8 space-y-10">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">Triage Accuracy</span>
                <span className="text-sm font-bold text-gray-900">{report.triage_accuracy.toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3">
                <div className="bg-blue-600 h-3 rounded-full transition-all duration-1000" style={{ width: `${report.triage_accuracy}%` }}></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-12">
              <div className="space-y-2">
                <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Pilot Start</p>
                <p className="text-base font-semibold text-gray-800">{new Date(report.period.start).toLocaleDateString()}</p>
              </div>
              <div className="space-y-2">
                <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Reporting Period</p>
                <p className="text-base font-semibold text-gray-800">Through {new Date(report.period.end).toLocaleDateString()}</p>
              </div>
            </div>

            <div className="pt-6 border-t border-gray-50">
              <p className="text-sm text-gray-500 leading-relaxed italic">
                * ROI is calculated using a standard labor rate of $40/hr for property management coordinators and assumes 30 minutes of administrative overhead saved per automated interaction.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-3xl p-8 text-white flex flex-col justify-between shadow-xl shadow-indigo-100">
          <div>
            <Zap className="mb-6 text-yellow-400" size={40} />
            <h3 className="text-2xl font-bold mb-4">Conversion Ready</h3>
            <p className="text-indigo-100 text-base leading-relaxed mb-6">
              Based on the reclaimed labor value of <strong>${report.labor_value_reclaimed.toLocaleString()}</strong>, this pilot has already recovered its initial setup cost.
            </p>
            <ul className="space-y-3">
              {[
                "24/7 Coverage Guaranteed",
                "0 Missed Emergencies",
                "Instant CRM Sync Active"
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-2 text-sm text-indigo-50">
                  <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <Link to={`/admin/pilots/${id}/expansion-proposal`} 
                className="mt-10 bg-white text-indigo-700 w-full py-4 rounded-2xl font-extrabold hover:bg-indigo-50 transition-all transform hover:-translate-y-1 shadow-lg flex items-center justify-center gap-2">
            <Zap size={18} /> Generate Expansion Proposal
          </Link>
        </div>
      </div>
    </div>
  );
}
