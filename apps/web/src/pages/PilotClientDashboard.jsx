import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const plans = [
  {
    id: 'maintenance-desk',
    name: 'AI Maintenance Desk',
    price: '$799/mo',
    features: ['24/7 intake + triage', 'Emergency escalation', 'Vendor routing + reporting'],
  },
  {
    id: 'premium',
    name: 'AI Voice + Maintenance',
    price: '$1,500/mo',
    features: ['Voice + maintenance desk', 'CRM + AppFolio coverage', 'Priority success support'],
  },
];

const vmGrowthMockMetrics = {
  totalTriage: 126,
  emergencyCount: 27,
  emergencyPct: 21,
  avgResponse: '45 seconds',
  hoursSaved: 47,
  laborValue: 1880,
};

function getVmGrowthMockActivity() {
  const now = Date.now();
  return [
    {
      id: 'vm-mock-1',
      property_name: 'VM Growth Portfolio · Midtown',
      issue: 'A/C outage in occupied unit during heat advisory',
      priority: 'high',
      status: 'open',
      created_at: new Date(now - 8 * 60_000).toISOString(),
    },
    {
      id: 'vm-mock-2',
      property_name: 'VM Growth Portfolio · Heights',
      issue: 'Water leak reported from ceiling near electrical fixture',
      priority: 'high',
      status: 'open',
      created_at: new Date(now - 17 * 60_000).toISOString(),
    },
    {
      id: 'vm-mock-3',
      property_name: 'VM Growth Portfolio · Katy',
      issue: 'Front door lock jammed, tenant locked out after-hours',
      priority: 'high',
      status: 'open',
      created_at: new Date(now - 29 * 60_000).toISOString(),
    },
    {
      id: 'vm-mock-4',
      property_name: 'VM Growth Portfolio · Westchase',
      issue: 'Water heater failure, no hot water across stacked units',
      priority: 'high',
      status: 'open',
      created_at: new Date(now - 46 * 60_000).toISOString(),
    },
  ];
}

function MetricCard({ title, value, subtext, icon: Icon, tone = 'blue' }) {
  const toneStyles = {
    blue: 'bg-blue-600',
    green: 'bg-green-600',
    amber: 'bg-amber-500',
    purple: 'bg-purple-600',
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
      <div className={`w-10 h-10 ${toneStyles[tone]} rounded-xl flex items-center justify-center mb-3`}>
        <Icon size={18} className="text-white" />
      </div>
      <p className="text-xs uppercase tracking-widest font-bold text-gray-400">{title}</p>
      <p className="text-2xl font-extrabold text-gray-900 mt-1">{value}</p>
      {subtext && <p className="text-xs text-gray-400 mt-1">{subtext}</p>}
    </div>
  );
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString();
}

function formatRelative(value) {
  if (!value) return 'Just now';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Just now';

  const diffMins = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60000));
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleDateString();
}

function getAverageResponseLabel(responseImprovement) {
  if (!responseImprovement || typeof responseImprovement !== 'string') return '30 seconds';
  const parts = responseImprovement.split('→');
  if (parts.length > 1) {
    return parts[1].trim();
  }
  return responseImprovement;
}

export default function PilotClientDashboard() {
  const { pilotId } = useParams();
  const [searchParams] = useSearchParams();
  const demoMode = searchParams.get('demo');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');

  const [pilotData, setPilotData] = useState(null);
  const [report, setReport] = useState(null);
  const [maintenance, setMaintenance] = useState([]);
  const [appfolioSettings, setAppfolioSettings] = useState(null);

  const [proposalAccepted, setProposalAccepted] = useState(false);
  const [proposalMessage, setProposalMessage] = useState('');

  const isVmGrowthDemo = useMemo(() => {
    const companyName = pilotData?.company?.name?.toLowerCase() || '';
    return demoMode === 'vm-growth' || companyName.includes('vm growth');
  }, [demoMode, pilotData]);

  const loadDashboard = async ({ silent = false } = {}) => {
    try {
      setError('');
      if (!silent) setLoading(true);
      else setRefreshing(true);

      const pilotRes = await fetch(`${API_URL}/public/pilots/${pilotId}`);

      let pilotPayload = null;
      if (pilotRes.ok) {
        pilotPayload = await pilotRes.json();
      } else if (demoMode === 'vm-growth') {
        pilotPayload = {
          pilot: {
            id: Number(pilotId),
            company_id: 1,
            status: 'active',
            conversion_status: 'in_progress',
          },
          company: {
            id: 1,
            name: 'VM Growth',
            email: 'bob@vmgrowth.com',
          },
        };
      } else {
        throw new Error('Pilot dashboard link is invalid or no longer active.');
      }

      const companyId = pilotPayload?.pilot?.company_id;
      if (!companyId) {
        throw new Error('Pilot is missing company context.');
      }

      const [reportRes, maintenanceRes, appfolioRes] = await Promise.all([
        fetch(`${API_URL}/pilots/${pilotId}/success-report`),
        fetch(`${API_URL}/maintenance?company_id=${companyId}`),
        fetch(`${API_URL}/appfolio/settings?company_id=${companyId}`),
      ]);

      const reportData = reportRes.ok ? await reportRes.json() : null;
      const maintenanceData = maintenanceRes.ok ? await maintenanceRes.json() : [];
      const appfolioData = appfolioRes.ok ? await appfolioRes.json() : null;

      setPilotData(pilotPayload);
      setReport(reportData);
      setMaintenance(Array.isArray(maintenanceData) ? maintenanceData : []);
      setAppfolioSettings(appfolioData);

      const converted =
        pilotPayload?.pilot?.status === 'converted' ||
        pilotPayload?.pilot?.conversion_status === 'converted';
      setProposalAccepted(converted);

      if (!converted) {
        setProposalMessage('');
      }
    } catch (err) {
      setError(err.message || 'Failed to load pilot dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    const interval = setInterval(() => loadDashboard({ silent: true }), 20000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pilotId, demoMode]);

  const sortedMaintenance = useMemo(
    () => [...maintenance].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)),
    [maintenance]
  );

  const realHighPriorityCount = sortedMaintenance.filter((item) => item.priority === 'high').length;
  const useVmMockMetrics =
    isVmGrowthDemo &&
    (!report || Number(report?.interaction_volume || 0) < 20 || sortedMaintenance.length < 6);

  const rawTotalTriage = report?.interaction_volume ?? sortedMaintenance.length;
  const rawEmergencyCount = report?.emergency_escalations ?? realHighPriorityCount;
  const rawEmergencyPct = rawTotalTriage > 0 ? Math.round((rawEmergencyCount / rawTotalTriage) * 100) : 0;
  const rawAvgResponse = getAverageResponseLabel(report?.response_time_improvement);
  const rawHoursSaved = report?.hours_saved ?? Number((sortedMaintenance.length * 0.5).toFixed(1));
  const rawLaborValue = report?.labor_value_reclaimed ?? Math.round(rawHoursSaved * 40);

  const metrics = useMemo(() => {
    if (useVmMockMetrics) {
      return vmGrowthMockMetrics;
    }

    return {
      totalTriage: rawTotalTriage,
      emergencyCount: rawEmergencyCount,
      emergencyPct: rawEmergencyPct,
      avgResponse: rawAvgResponse,
      hoursSaved: rawHoursSaved,
      laborValue: rawLaborValue,
    };
  }, [useVmMockMetrics, rawTotalTriage, rawEmergencyCount, rawEmergencyPct, rawAvgResponse, rawHoursSaved, rawLaborValue]);

  const useVmMockFeed = isVmGrowthDemo && realHighPriorityCount < 3;

  const triageFeed = useMemo(() => {
    const source = useVmMockFeed
      ? [...getVmGrowthMockActivity(), ...sortedMaintenance.map((item) => ({ ...item, id: `live-${item.id}` }))]
      : [...sortedMaintenance];

    return source
      .sort((a, b) => {
        if ((a.priority === 'high') !== (b.priority === 'high')) {
          return a.priority === 'high' ? -1 : 1;
        }
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      })
      .slice(0, 10);
  }, [useVmMockFeed, sortedMaintenance]);

  const activeEscalations = triageFeed.filter((item) => item.priority === 'high' && (item.status || 'open') === 'open');

  const recommendedPlan = metrics.hoursSaved >= 60 || metrics.totalTriage >= 140 ? 'premium' : 'maintenance-desk';

  const handleAcceptProposal = async () => {
    try {
      setAccepting(true);
      setProposalMessage('');

      const res = await fetch(`${API_URL}/admin/pilots/${pilotId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'converted',
          conversion_status: 'converted',
        }),
      });

      if (!res.ok && !isVmGrowthDemo) {
        throw new Error('Could not accept proposal right now. Please contact the Prop Pulse team.');
      }

      setProposalAccepted(true);
      setProposalMessage(
        isVmGrowthDemo && !res.ok
          ? 'Demo mode: proposal marked accepted for presentation.'
          : 'Proposal accepted. Prop Pulse team has been notified.'
      );

      setPilotData((prev) => ({
        ...prev,
        pilot: {
          ...prev?.pilot,
          status: 'converted',
          conversion_status: 'converted',
        },
      }));
    } catch (err) {
      setError(err.message || 'Unable to accept proposal');
    } finally {
      setAccepting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white border border-gray-200 rounded-2xl px-6 py-5 text-gray-600 inline-flex items-center gap-2 shadow-sm">
          <Loader2 size={18} className="animate-spin" /> Loading pilot dashboard...
        </div>
      </div>
    );
  }

  if (error && !pilotData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-red-200 rounded-2xl p-6 text-red-700 shadow-sm">
          <div className="flex items-start gap-2">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold mb-1">Unable to load dashboard</p>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">Pilot Client Dashboard</p>
              <h1 className="text-2xl font-extrabold text-gray-900 mt-1">
                {pilotData?.company?.name || 'Your'} Maintenance Desk Results
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Pilot #{pilotData?.pilot?.id} · Live performance visibility for your operations team
              </p>
            </div>

            <button
              onClick={() => loadDashboard({ silent: true })}
              className="inline-flex items-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-200 transition"
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          {(useVmMockMetrics || useVmMockFeed) && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 px-3 py-2 text-xs font-medium">
              Demo mode active: VM Growth sample metrics/feed are shown to ensure a realistic pilot-end review experience.
            </div>
          )}

          {proposalMessage && (
            <div className="mt-4 rounded-lg border border-green-200 bg-green-50 text-green-700 px-3 py-2 text-sm">
              {proposalMessage}
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-sm">
              {error}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Requests Triaged"
            value={metrics.totalTriage}
            subtext="Maintenance requests processed"
            icon={Wrench}
            tone="blue"
          />
          <MetricCard
            title="Emergencies Handled"
            value={`${metrics.emergencyPct}%`}
            subtext={`${metrics.emergencyCount} of ${metrics.totalTriage || 0} high-priority incidents`}
            icon={ShieldAlert}
            tone="amber"
          />
          <MetricCard
            title="Average Response Time"
            value={metrics.avgResponse}
            subtext="Pilot response performance"
            icon={Clock3}
            tone="purple"
          />
          <MetricCard
            title="Human-Hours Saved"
            value={`${metrics.hoursSaved} hrs`}
            subtext={`~$${metrics.laborValue.toLocaleString()} labor value reclaimed`}
            icon={BarChart3}
            tone="green"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Zap size={18} className="text-blue-600" /> Live Triage Feed
              </h2>
              <span className="text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-red-100 text-red-700">
                High-Priority First
              </span>
            </div>

            {triageFeed.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-sm text-gray-500">
                No maintenance requests yet for this pilot company.
              </div>
            ) : (
              <div className="space-y-3">
                {triageFeed.map((item) => (
                  <div key={item.id} className="rounded-xl border border-gray-100 bg-gray-50/70 p-4">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <p className="text-sm font-semibold text-gray-900">{item.property_name || 'Property'}</p>
                      <span
                        className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                          item.priority === 'high'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {item.priority === 'high' ? 'High Priority' : 'Normal'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700">{item.issue || 'Maintenance issue reported'}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      {formatRelative(item.created_at)} · Status: {item.status || 'open'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-4">
                <Building2 size={18} className="text-blue-600" /> Status Center
              </h2>

              <div className="space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-widest font-bold text-gray-400 mb-1">AppFolio Sync</p>
                  <span
                    className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                      appfolioSettings?.configured
                        ? appfolioSettings?.status === 'connected'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-amber-100 text-amber-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {!appfolioSettings?.configured
                      ? 'Not Configured'
                      : appfolioSettings?.status || 'disconnected'}
                  </span>
                  <p className="text-xs text-gray-400 mt-1">Last sync: {formatDate(appfolioSettings?.last_sync)}</p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-widest font-bold text-gray-400 mb-1">Active Escalations</p>
                  <p className="text-2xl font-extrabold text-gray-900">{activeEscalations.length}</p>
                  <p className="text-xs text-gray-400 mt-1">Open high-priority maintenance alerts</p>
                </div>

                {activeEscalations.length > 0 && (
                  <div className="pt-3 border-t border-gray-100 space-y-2">
                    {activeEscalations.slice(0, 3).map((item) => (
                      <div key={item.id} className="text-xs text-gray-600 bg-red-50 border border-red-100 rounded-lg p-2">
                        {item.property_name || 'Property'} · {item.issue}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-sm">
              <p className="text-xs uppercase tracking-widest font-bold text-blue-200">Expansion Proposal</p>
              <h2 className="text-xl font-extrabold mt-2 mb-3">
                Recommended: {plans.find((plan) => plan.id === recommendedPlan)?.name}
              </h2>
              <p className="text-sm text-blue-100 mb-5">
                Based on your pilot volume and time savings, the next step is
                {' '}
                <strong>{plans.find((plan) => plan.id === recommendedPlan)?.price}</strong>
                {' '}
                with measurable monthly ROI.
              </p>

              <div className="space-y-2 mb-5">
                {plans.find((plan) => plan.id === recommendedPlan)?.features.map((feature) => (
                  <div key={feature} className="text-sm text-blue-50 flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-green-300" /> {feature}
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2">
                <button
                  onClick={handleAcceptProposal}
                  disabled={accepting || proposalAccepted}
                  className="w-full bg-white text-indigo-700 py-2.5 rounded-lg font-bold hover:bg-indigo-50 transition disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  {accepting ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                  {proposalAccepted ? 'Proposal Accepted' : 'Accept Expansion Proposal'}
                </button>

                <Link
                  to={`/admin/pilots/${pilotId}/expansion-proposal`}
                  className="w-full bg-indigo-500/30 border border-white/20 text-white py-2.5 rounded-lg font-bold hover:bg-indigo-500/40 transition inline-flex items-center justify-center gap-2"
                >
                  View Full Proposal <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
