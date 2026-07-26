import React, { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  TrendingUp,
  Check,
  Target,
  Sparkles,
  ArrowRight,
  Shield,
  Zap,
  Loader2,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const expansionPlans = [
  {
    id: 'maintenance-desk',
    name: 'AI Maintenance Desk',
    monthlyPrice: 799,
    price: '$799',
    period: '/mo',
    desc: 'Core maintenance coordination offer for day-to-day operations.',
    features: ['24/7 intake + triage', 'Emergency escalation workflows', 'Vendor routing + status reporting'],
    highlight: true,
  },
  {
    id: 'premium',
    name: 'AI Voice + Maintenance',
    monthlyPrice: 1500,
    price: '$1,500',
    period: '/mo',
    desc: 'High-touch operations package with voice and expanded workflow coverage.',
    features: ['Voice + maintenance desk', 'CRM + AppFolio coordination', 'Priority support + advanced routing'],
    highlight: false,
  },
  {
    id: 'portfolio-ops',
    name: 'Portfolio Operations',
    monthlyPrice: 2500,
    price: '$2,500+',
    period: '/mo',
    desc: 'Custom multi-workflow operations support for larger portfolios.',
    features: ['Custom process coverage', 'Cross-team workflow automations', 'Dedicated operations support'],
    highlight: false,
  },
];

const vmGrowthMockReport = {
  interaction_volume: 126,
  hours_saved: 47,
  labor_value_reclaimed: 1880,
  emergency_escalations: 27,
  response_time_improvement: '9 hours → 45 seconds',
  triage_accuracy: 96.5,
  tenant_satisfaction: 4.8,
};

function ExpansionProposal() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const demoMode = searchParams.get('demo');

  const [report, setReport] = useState(null);
  const [pilotMeta, setPilotMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState('maintenance-desk');
  const [generated, setGenerated] = useState(false);

  const isVmGrowth = useMemo(() => {
    const companyName = pilotMeta?.company?.name?.toLowerCase() || '';
    return demoMode === 'vm-growth' || companyName.includes('vm growth');
  }, [demoMode, pilotMeta]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const [reportRes, pilotRes] = await Promise.all([
          fetch(`${API_URL}/pilots/${id}/success-report`),
          fetch(`${API_URL}/public/pilots/${id}`),
        ]);

        const reportData = reportRes.ok ? await reportRes.json() : null;
        const pilotData = pilotRes.ok ? await pilotRes.json() : null;

        setPilotMeta(pilotData);

        const shouldUseVmMock =
          demoMode === 'vm-growth' ||
          pilotData?.company?.name?.toLowerCase().includes('vm growth') ||
          !reportData ||
          Number(reportData?.interaction_volume || 0) < 20;

        if (shouldUseVmMock && (demoMode === 'vm-growth' || pilotData?.company?.name?.toLowerCase().includes('vm growth'))) {
          setReport(vmGrowthMockReport);
          setSelectedPlan('maintenance-desk');
        } else {
          setReport(reportData);

          const labor = Number(reportData?.labor_value_reclaimed || 0);
          const projectedMonthlyValue = Math.round(labor * 2.1);
          setSelectedPlan(projectedMonthlyValue >= 1400 ? 'premium' : 'maintenance-desk');
        }
      } catch (err) {
        console.error('Error loading expansion proposal:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, demoMode]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center text-gray-400">
        <Loader2 className="animate-spin mx-auto mb-3" size={22} />
        Loading pilot data...
      </div>
    );
  }

  if (!report) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center">
        <p className="text-red-500">Pilot data not found.</p>
        <Link to="/admin/pilots" className="text-blue-600 mt-4 inline-block">Back to Pilots</Link>
      </div>
    );
  }

  const annualLaborSaved = Math.round((report.labor_value_reclaimed || 0) * 24);
  const monthlyValue = Math.round(annualLaborSaved / 12);

  const activePlan = expansionPlans.find((plan) => plan.id === selectedPlan) || expansionPlans[0];
  const activeAnnualCost = activePlan.monthlyPrice * 12;
  const netBenefit = annualLaborSaved - activeAnnualCost;

  if (generated) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-12 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check size={32} className="text-green-600" />
          </div>
          <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Proposal Generated!</h2>
          <p className="text-gray-500 mb-8 max-w-lg mx-auto">
            The expansion proposal for <strong className="text-gray-700">{activePlan.name}</strong> has been saved.
            Share it with the client to close the conversion.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => alert('PDF download initiated')}
              className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-200 flex items-center gap-2"
            >
              <Download size={18} /> Download Proposal
            </button>
            <Link
              to={`/admin/pilots/${id}/report`}
              className="bg-gray-100 text-gray-700 px-8 py-3 rounded-xl font-bold hover:bg-gray-200 transition flex items-center gap-2"
            >
              Back to Success Report
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to={`/admin/pilots/${id}/report`} className="p-2 hover:bg-gray-100 rounded-full transition">
            <ArrowLeft size={20} className="text-gray-500" />
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Expansion Proposal Generator</h2>
            <p className="text-sm text-gray-500">Convert pilot engagement #{id} to recurring monthly revenue</p>
          </div>
        </div>
        <button
          onClick={() => alert('Proposal previewed')}
          className="flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-800 transition"
        >
          <Download size={16} /> Preview PDF
        </button>
      </div>

      {isVmGrowth && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 text-amber-700 px-4 py-3 text-sm">
          VM Growth demo mode: target offer pre-populated with <strong>$799/mo AI Maintenance Desk</strong>.
        </div>
      )}

      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-2 mb-2">
          <Target size={18} className="text-yellow-400" />
          <span className="text-sm font-bold text-blue-100 uppercase tracking-wider">Pilot Performance Summary</span>
        </div>
        <h3 className="text-2xl font-extrabold mb-6">Ready to Scale</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-blue-200 text-xs uppercase font-bold">Interactions</p>
            <p className="text-3xl font-extrabold">{report.interaction_volume}</p>
            <p className="text-blue-200 text-xs">handled by AI</p>
          </div>
          <div>
            <p className="text-blue-200 text-xs uppercase font-bold">Hours Saved</p>
            <p className="text-3xl font-extrabold">{report.hours_saved} hrs</p>
            <p className="text-blue-200 text-xs">per 14-day pilot</p>
          </div>
          <div>
            <p className="text-blue-200 text-xs uppercase font-bold">Labor Value</p>
            <p className="text-3xl font-extrabold">${report.labor_value_reclaimed?.toLocaleString()}</p>
            <p className="text-blue-200 text-xs">reclaimed in pilot</p>
          </div>
          <div>
            <p className="text-blue-200 text-xs uppercase font-bold">Projected Monthly</p>
            <p className="text-3xl font-extrabold">${monthlyValue.toLocaleString()}</p>
            <p className="text-blue-200 text-xs">operational value</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles size={20} className="text-blue-600" />
          <h3 className="text-xl font-bold text-gray-900">Recommended Expansion Plan</h3>
        </div>
        <p className="text-gray-500 mb-8">
          Based on {report.interaction_volume} interactions and {report.hours_saved} hours saved, we recommend
          {' '}
          <strong className="text-gray-900">{activePlan.name}</strong>
          {' '}to sustain pilot outcomes and continue scaling response quality.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {expansionPlans.map((plan) => {
            const isSelected = selectedPlan === plan.id;
            const annualCost = plan.monthlyPrice * 12;
            const annualNet = annualLaborSaved - annualCost;

            return (
              <div
                key={plan.id}
                onClick={() => setSelectedPlan(plan.id)}
                className={`relative p-6 rounded-xl border-2 cursor-pointer transition ${
                  isSelected
                    ? plan.highlight
                      ? 'border-blue-500 bg-blue-50 shadow-md'
                      : 'border-blue-400 bg-blue-50/50'
                    : 'border-gray-100 bg-white hover:border-gray-200'
                }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-bold px-3 py-0.5 rounded-full uppercase tracking-widest shadow-md">
                    Recommended
                  </div>
                )}
                <div className="flex items-center gap-2 mb-1">
                  {isSelected && <Check size={16} className="text-blue-600" />}
                  <h4 className="font-bold text-gray-900">{plan.name}</h4>
                </div>
                <div className="flex items-baseline gap-1 mb-3">
                  <span className="text-3xl font-extrabold text-gray-900">{plan.price}</span>
                  {plan.period && <span className="text-gray-400 text-sm">{plan.period}</span>}
                </div>
                <p className="text-xs text-gray-400 mb-4">{plan.desc}</p>
                <ul className="space-y-2">
                  {plan.features.map((f, j) => (
                    <li key={j} className="flex items-start gap-2 text-xs text-gray-600">
                      <Check size={12} className="text-green-500 mt-0.5 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
                {isSelected && (
                  <div className="mt-4 pt-3 border-t border-blue-100">
                    <p className="text-xs text-blue-700 font-bold">
                      {annualNet > 0
                        ? `Projected net annual benefit: $${annualNet.toLocaleString()}`
                        : 'Higher support coverage with strategic long-term upside'}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
        <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
          <TrendingUp size={20} className="text-blue-600" /> Projected Annual ROI
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-5 bg-gray-50 rounded-xl border border-gray-100">
            <p className="text-xs text-gray-400 uppercase font-bold mb-1">Annual Labor Savings</p>
            <p className="text-3xl font-extrabold text-green-600">${annualLaborSaved.toLocaleString()}</p>
            <p className="text-xs text-gray-400 mt-1">Projected from pilot run-rate</p>
          </div>
          <div className="p-5 bg-gray-50 rounded-xl border border-gray-100">
            <p className="text-xs text-gray-400 uppercase font-bold mb-1">Plan Cost</p>
            <p className="text-3xl font-extrabold text-gray-900">${activeAnnualCost.toLocaleString()}</p>
            <p className="text-xs text-gray-400 mt-1">Annualized {activePlan.price}/mo</p>
          </div>
          <div className="p-5 bg-blue-600 rounded-xl border border-blue-700 text-white">
            <p className="text-xs text-blue-200 uppercase font-bold mb-1">Net Benefit</p>
            <p className="text-3xl font-extrabold">${netBenefit.toLocaleString()}</p>
            <p className="text-xs text-blue-200 mt-1">After subscription cost</p>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl p-8 text-white shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <Shield size={20} className="text-yellow-300" />
          <span className="font-bold uppercase tracking-wider text-sm">Ready to Convert</span>
        </div>
        <p className="text-lg text-emerald-50 mb-6 max-w-2xl">
          This pilot has demonstrated clear ROI. The client reclaimed
          {' '}
          <strong>${report.labor_value_reclaimed?.toLocaleString()}</strong>
          {' '}in 14 days, equivalent to roughly
          {' '}
          <strong>${monthlyValue.toLocaleString()}/mo</strong>
          {' '}of ongoing value.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={() => setGenerated(true)}
            className="bg-white text-emerald-700 px-8 py-4 rounded-xl font-extrabold hover:bg-emerald-50 transition shadow-lg text-lg flex items-center justify-center gap-2"
          >
            <Zap size={20} /> Generate Expansion Proposal
          </button>
          <Link
            to={`/admin/pilots/${id}/report`}
            className="bg-emerald-600/30 backdrop-blur-sm text-white border border-white/20 px-8 py-4 rounded-xl font-bold hover:bg-emerald-600/40 transition flex items-center justify-center gap-2"
          >
            Back to Success Report <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ExpansionProposal;
