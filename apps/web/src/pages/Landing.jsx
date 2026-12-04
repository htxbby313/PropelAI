import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles, Wrench, Clock, Phone, Check, Shield,
  ArrowRight, Menu, X, Star, Users, Building2, BarChart3,
  AlertTriangle, Zap, Target, Play, TrendingDown, CreditCard, ShieldCheck
} from 'lucide-react';

const painPoints = [
  {
    icon: Clock,
    title: 'After-Hours Calls Go Unanswered',
    desc: '34% of maintenance calls arrive after 5 PM. Voicemail delays turn urgent leaks into 12+ hour tenant escalations.',
    color: 'text-rose-600',
    bg: 'bg-rose-50',
  },
  {
    icon: TrendingDown,
    title: 'Coordinator Hiring Bottleneck',
    desc: 'A full-time maintenance coordinator costs $40K–$55K/yr and still leaves nights, weekends, and peak storms exposed.',
    color: 'text-amber-600',
    bg: 'bg-amber-50',
  },
  {
    icon: AlertTriangle,
    title: 'Houston Heat & Storm Surges',
    desc: '50+ days above 100°F mean A/C outages and storm leaks require instant emergency triage—not next-morning inbox triage.',
    color: 'text-orange-600',
    bg: 'bg-orange-50',
  },
];

const solutions = [
  {
    icon: Phone,
    title: '24/7 AI Intake Desk',
    desc: 'Answers every maintenance call, text, and portal submission in seconds with structured property & unit capture.',
    color: 'text-blue-600',
    bg: 'bg-blue-50',
  },
  {
    icon: Zap,
    title: 'Life-Safety Emergency Triage',
    desc: 'Automatically escalates burst pipes, gas/fire hazards, and extreme-heat HVAC outages with immediate safety guidance.',
    color: 'text-indigo-600',
    bg: 'bg-indigo-50',
  },
  {
    icon: Wrench,
    title: 'Automated Vendor Dispatch',
    desc: 'Matches trade category to approved property vendors, drafts work orders, and tracks completion status.',
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
  },
  {
    icon: BarChart3,
    title: 'AppFolio & CRM Sync',
    desc: 'Company-scoped records with fail-closed external integration gates and Day-14 Pilot ROI reporting.',
    color: 'text-cyan-600',
    bg: 'bg-cyan-50',
  },
];

const testimonials = [
  {
    name: 'David Chen',
    role: 'Operations Director, Prime Properties (Houston)',
    text: '"We cut our maintenance response time from 12+ hours to 30 seconds in the first week. The AI handles 40–60 requests a week — reclaiming 15–20 team hours."',
    rating: 5,
    metric: '12 hrs → 30s',
    label: 'Response Time',
  },
  {
    name: 'Maria Gonzalez',
    role: 'Owner, Coastal Property Management (Houston)',
    text: '"We were drowning in after-hours calls during summer A/C season. Prop Pulse handles the 34% of requests that arrive after 5 PM without voicemail."',
    rating: 5,
    metric: '~$10K saved',
    label: 'Net Annual Savings',
  },
  {
    name: 'James Thompson',
    role: 'CEO, Urban Living Group (Houston)',
    text: '"The 14-day pilot proved itself immediately. 147 issues triaged, zero missed emergency calls, and a clear executive Success Report."',
    rating: 5,
    metric: '147 issues',
    label: 'First 14 Days',
  },
];

const conversionMetrics = [
  { value: '2,400+', label: 'Calls & requests triaged', icon: Phone },
  { value: '620+', label: 'Coordinator hours saved', icon: Clock },
  { value: '98%', label: 'Emergency SLA compliance', icon: Shield },
];

const voiceSimulatorScenarios = [
  {
    id: 'emergency',
    title: 'Burst Pipe (Emergency)',
    badge: 'Life-Safety Escalation',
    transcript: "Hi, I'm a tenant at 123 Maple St Unit 4B. Water is spraying everywhere from under the kitchen sink and flooding the floor!",
    decision: {
      priority: 'URGENT / HIGH',
      category: 'Plumbing — Active Water Intrusion',
      action: 'Dispatched Emergency Plumber + Sent Main Shutoff Safety Instructions',
      latency: '280ms',
    },
  },
  {
    id: 'hvac',
    title: 'A/C Outage (102°F Heat)',
    badge: 'Extreme Heat Protocol',
    transcript: 'Our air conditioning stopped blowing cold air at Cypress Oaks Apt 208 and it is already 89 degrees inside with an elderly parent.',
    decision: {
      priority: 'HIGH',
      category: 'HVAC — Extreme Heat Escalation',
      action: 'Escalated to On-Call HVAC Vendor + Notified Property Manager',
      latency: '240ms',
    },
  },
  {
    id: 'routine',
    title: 'Leasing Tour & Parking',
    badge: 'Normal Scheduling',
    transcript: 'Hello, I saw the 2-bedroom listing at Bayou Lofts and would like to schedule a tour this Friday afternoon.',
    decision: {
      priority: 'NORMAL',
      category: 'Leasing & Scheduling',
      action: 'Booked Friday 2:00 PM Showing + Logged Prospect in CRM',
      latency: '195ms',
    },
  },
];

const simulatedFeedTemplate = [
  { location: 'Midtown Houston', issue: 'A/C stopped cooling in occupied unit during 101°F advisory', priority: 'high' },
  { location: 'Katy', issue: 'Kitchen sink supply line leak reported under cabinet', priority: 'normal' },
  { location: 'Sugar Land', issue: 'Water heater pilot light inspection requested', priority: 'normal' },
  { location: 'The Woodlands', issue: 'Ceiling water intrusion reported after heavy storm', priority: 'high' },
];

function formatRelativeTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'just now';
  const diffMins = Math.max(1, Math.floor((Date.now() - date.getTime()) / 60000));
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString();
}

function getSimulatedFeedEvents() {
  const now = Date.now();
  return simulatedFeedTemplate.map((event, idx) => ({
    ...event,
    id: `sim-${idx}`,
    created_at: new Date(now - (idx * 11 + 4) * 60000).toISOString(),
  }));
}

function deriveLocationLabel(property, request) {
  const address = property?.address || '';
  const chunks = address.split(',').map((part) => part.trim()).filter(Boolean);
  if (chunks.length >= 2) return chunks[1];
  if (chunks.length === 1 && chunks[0].length > 1) return chunks[0];
  return request.property_name || 'Houston Area';
}

function VoiceTriageSimulator() {
  const [selectedId, setSelectedId] = useState('emergency');
  const [running, setRunning] = useState(false);
  const [typedText, setTypedText] = useState(voiceSimulatorScenarios[0].transcript);
  const [activeDecision, setActiveDecision] = useState(voiceSimulatorScenarios[0].decision);

  const runScenario = async (scenario) => {
    setSelectedId(scenario.id);
    setRunning(true);
    setTypedText('');
    setActiveDecision(null);

    const words = scenario.transcript.split(' ');
    let current = '';
    for (let i = 0; i < words.length; i += 1) {
      current += `${words[i]} `;
      setTypedText(current.trim());
      await new Promise((resolve) => setTimeout(resolve, 45));
    }

    setActiveDecision(scenario.decision);
    setRunning(false);
  };

  return (
    <section id="voice-simulator" className="py-20 bg-slate-950 text-white border-y border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
              <Sparkles size={13} /> Interactive Simulator
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold mt-4">Test the AI Voice &amp; Triage Desk</h2>
            <p className="text-slate-400 mt-2 max-w-2xl">
              Select a real tenant call scenario below to preview instant transcription, emergency classification, and automated dispatch routing.
            </p>
          </div>
          <Link
            to="/signup"
            className="inline-flex items-center gap-2 text-sm font-bold text-blue-400 hover:text-blue-300 transition shrink-0"
          >
            Deploy in your workspace <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            {voiceSimulatorScenarios.map((scenario) => {
              const active = selectedId === scenario.id;
              return (
                <button
                  type="button"
                  key={scenario.id}
                  disabled={running}
                  onClick={() => runScenario(scenario)}
                  className={`w-full text-left p-5 rounded-2xl border transition ${
                    active
                      ? 'bg-slate-900 border-blue-500 shadow-lg shadow-blue-950/50'
                      : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                  } disabled:opacity-60`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">{scenario.title}</span>
                    <Play size={15} className={active ? 'text-blue-400' : 'text-slate-500'} />
                  </div>
                  <span className="inline-block mt-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {scenario.badge}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Inbound Call Transcript</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                  running ? 'bg-blue-500/20 text-blue-300' : 'bg-emerald-500/20 text-emerald-300'
                }`}>
                  {running ? 'Transcribing...' : 'Triage Complete'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-sm text-slate-200 leading-relaxed min-h-[84px]">
                &ldquo;{typedText}&rdquo;
              </div>
            </div>

            {activeDecision ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Priority</p>
                  <p className={`text-sm font-extrabold mt-1 ${
                    activeDecision.priority.includes('HIGH') ? 'text-rose-400' : 'text-blue-400'
                  }`}>{activeDecision.priority}</p>
                </div>
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 sm:col-span-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Classification &amp; Dispatch ({activeDecision.latency})</p>
                  <p className="text-sm font-bold text-white mt-1">{activeDecision.category}</p>
                  <p className="text-xs text-emerald-400 mt-1">{activeDecision.action}</p>
                </div>
              </div>
            ) : (
              <div className="pt-4 border-t border-slate-800 text-xs text-slate-400">
                Analyzing life-safety rules and vendor routing...
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function LandingMaintenanceFeed() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingSimulated, setUsingSimulated] = useState(false);

  const loadFeed = async () => {
    try {
      const [maintenanceRes, propertiesRes] = await Promise.all([
        fetch('/api/maintenance?company_id=1'),
        fetch('/api/properties?company_id=1'),
      ]);

      const maintenanceData = maintenanceRes.ok ? await maintenanceRes.json() : [];
      const propertiesData = propertiesRes.ok ? await propertiesRes.json() : [];

      const sorted = (Array.isArray(maintenanceData) ? maintenanceData : [])
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
        .slice(0, 4);

      if (sorted.length === 0) {
        setEvents(getSimulatedFeedEvents());
        setUsingSimulated(true);
        return;
      }

      const propertyMap = new Map((Array.isArray(propertiesData) ? propertiesData : []).map((prop) => [prop.id, prop]));
      const sanitized = sorted.map((request) => {
        const property = propertyMap.get(request.property_id);
        return {
          id: request.id,
          location: deriveLocationLabel(property, request),
          issue: request.issue || 'Maintenance issue reported',
          priority: request.priority || 'normal',
          created_at: request.created_at,
        };
      });

      setEvents(sanitized);
      setUsingSimulated(false);
    } catch {
      setEvents(getSimulatedFeedEvents());
      setUsingSimulated(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed();
    const interval = setInterval(loadFeed, 20000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="py-20 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="text-xs font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">PropelAI in Action</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-4 mb-3">
            Live Maintenance Triage Activity
          </h2>
          <p className="text-base sm:text-lg text-slate-500 max-w-2xl mx-auto">
            Sample and live tenant tickets prioritized automatically by life-safety and urgency rules.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }, (_, idx) => (
              <div key={idx} className="bg-slate-50 border border-slate-100 rounded-2xl p-5 animate-pulse h-36" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-end text-xs">
              <span className={`px-3 py-1 rounded-full font-bold uppercase tracking-wide ${
                usingSimulated ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}>
                {usingSimulated ? 'Simulated Preview' : 'Live Workspace Data'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {events.map((event) => (
                <div key={event.id} className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Location</p>
                      <p className="text-sm font-bold text-slate-900">{event.location}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                      event.priority === 'high' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {event.priority === 'high' ? 'High Priority' : 'Normal Priority'}
                    </span>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide font-bold mb-1">Triaged Issue</p>
                    <p className="text-sm text-slate-700">{event.issue}</p>
                  </div>
                  <div className="mt-3 text-xs text-slate-400 flex items-center gap-1">
                    <Clock size={12} /> {formatRelativeTime(event.created_at)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function Stars({ count }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: count }, (_, i) => (
        <Star key={i} size={14} className="fill-amber-400 text-amber-400" />
      ))}
    </div>
  );
}

function DemoModal({ isOpen, onClose }) {
  const [step, setStep] = useState('form');
  const [form, setForm] = useState({ company: '', name: '', email: '', phone: '', portfolio: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/leads/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: form.company,
          contact_name: form.name,
          email: form.email,
          notes: `Pilot Interest: ${form.portfolio || 'Unspecified'} doors | Phone: ${form.phone || 'N/A'}`,
        }),
      });
      if (!res.ok) throw new Error('Failed to submit');
      setStep('payment');
    } catch {
      setError('Could not save request right now. Please try again or sign up directly.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = () => {
    setStep('success');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-slate-100">
        {step === 'form' && (
          <>
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Start Your 14-Day Pilot</h3>
                <p className="text-sm text-slate-500">Capture your portfolio details and schedule onboarding.</p>
              </div>
              <button type="button" onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg transition">
                <X size={20} className="text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">Company</label>
                  <input required className="input-field" placeholder="Your PM Co." value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">Your Name</label>
                  <input required className="input-field" placeholder="Taylor Coleman" value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">Work Email</label>
                  <input type="email" required className="input-field" placeholder="you@pmco.com" value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">Phone</label>
                  <input className="input-field" placeholder="(555) 123-4567" value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 block">Portfolio Size (Units)</label>
                <select className="input-field" value={form.portfolio}
                  onChange={(e) => setForm({ ...form, portfolio: e.target.value })}>
                  <option value="">Select...</option>
                  <option value="50-100">50–100 Units</option>
                  <option value="100-250">100–250 Units</option>
                  <option value="250-500">250–500 Units</option>
                  <option value="500+">500+ Units</option>
                </select>
              </div>
              {error && <p className="text-sm text-rose-600 bg-rose-50 p-3 rounded-lg">{error}</p>}
              <button type="submit" disabled={submitting}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50 shadow-lg shadow-blue-600/20">
                {submitting ? 'Submitting...' : 'Continue — Review Pilot Summary'}
              </button>
            </form>
          </>
        )}
        {step === 'payment' && (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CreditCard size={28} className="text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-1">Confirm Pilot Request</h3>
            <div className="bg-slate-50 rounded-xl p-4 text-left mb-6 mt-4 space-y-2 border border-slate-100">
              <p className="text-sm flex justify-between"><span className="text-slate-500">Company</span> <span className="font-semibold">{form.company}</span></p>
              <p className="text-sm flex justify-between"><span className="text-slate-500">Contact</span> <span className="font-semibold">{form.name}</span></p>
              <p className="text-sm flex justify-between"><span className="text-slate-500">Email</span> <span className="font-semibold">{form.email}</span></p>
              <p className="text-sm flex justify-between"><span className="text-slate-500">Portfolio</span> <span className="font-semibold">{form.portfolio || 'Standard'} units</span></p>
              <hr className="my-2 border-slate-200" />
              <p className="text-sm flex justify-between"><span className="font-semibold">14-Day Pilot Package</span> <span className="font-bold text-blue-600">$1,500</span></p>
            </div>
            <button type="button" onClick={handleConfirm}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-600/20 mb-3">
              Confirm &amp; Request Onboarding
            </button>
            <button type="button" onClick={() => setStep('form')} className="text-sm text-slate-500 hover:text-slate-700 mt-2 underline">
              &larr; Back to edit details
            </button>
          </div>
        )}
        {step === 'success' && (
          <div className="p-10 text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check size={32} className="text-emerald-600" />
            </div>
            <h3 className="text-2xl font-extrabold text-slate-900 mb-2">Pilot Request Logged</h3>
            <p className="text-slate-500 text-sm mb-6">
              Your pilot inquiry for <strong>{form.company}</strong> has been saved. You can also create a workspace immediately.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/signup" className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition">
                Create Workspace Now
              </Link>
              <button type="button" onClick={onClose} className="bg-slate-100 text-slate-700 px-6 py-3 rounded-xl font-bold hover:bg-slate-200 transition">
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Landing() {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [pilotOpen, setPilotOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white font-sans">
      <header className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/landing" className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
                <Sparkles size={17} className="text-white" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold text-white tracking-tight">PropelAI</span>
                <span className="hidden sm:inline-block rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 border border-emerald-500/20">
                  Prop Pulse
                </span>
              </div>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <a href="#problem" className="text-sm text-slate-300 hover:text-white transition font-medium">Problem</a>
              <a href="#solution" className="text-sm text-slate-300 hover:text-white transition font-medium">Solution</a>
              <a href="#voice-simulator" className="text-sm text-blue-400 hover:text-blue-300 transition font-semibold">Voice Simulator</a>
              <a href="#pricing" className="text-sm text-slate-300 hover:text-white transition font-medium">Pricing</a>
              <Link to="/login" className="text-sm text-slate-200 hover:text-white transition font-semibold">Sign In</Link>
              <button type="button" onClick={() => setPilotOpen(true)}
                className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-blue-500 transition shadow-lg shadow-blue-600/25">
                Start $1,500 Pilot
              </button>
            </nav>
            <button type="button" className="md:hidden p-2 hover:bg-slate-800 rounded-lg text-slate-200"
              onClick={() => setMobileMenu(!mobileMenu)}>
              {mobileMenu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {mobileMenu && (
          <div className="md:hidden border-t border-slate-800 bg-slate-950 p-4 space-y-3 text-slate-200">
            <a href="#problem" className="block text-sm py-2" onClick={() => setMobileMenu(false)}>Problem</a>
            <a href="#solution" className="block text-sm py-2" onClick={() => setMobileMenu(false)}>Solution</a>
            <a href="#voice-simulator" className="block text-sm py-2 text-blue-400 font-semibold" onClick={() => setMobileMenu(false)}>Voice Simulator</a>
            <Link to="/login" className="block text-sm py-2 font-semibold" onClick={() => setMobileMenu(false)}>Sign In</Link>
            <button type="button" onClick={() => { setPilotOpen(true); setMobileMenu(false); }}
              className="w-full bg-blue-600 text-white px-5 py-3 rounded-xl text-sm font-bold">
              Start $1,500 Pilot
            </button>
          </div>
        )}
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24 lg:pt-24 lg:pb-28">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-300 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider mb-6 border border-emerald-500/20">
                <ShieldCheck size={14} />
                PropelAI · Prop Pulse Operations Platform
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight tracking-tight mb-6">
                24/7 AI Maintenance Desk
                <br className="hidden sm:block" />
                <span className="text-blue-400">for Property Operators</span>
              </h1>
              <p className="text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 mb-8 leading-relaxed">
                Triage emergency maintenance in seconds, coordinate vetted vendors automatically, and keep AppFolio, CRM, and tenant portals behind company-scoped security gates.
              </p>

              <div className="flex flex-col sm:flex-row items-center lg:items-start gap-3 mb-5">
                <Link to="/signup"
                  className="bg-blue-600 text-white px-7 py-3.5 rounded-xl text-base font-bold hover:bg-blue-500 transition shadow-xl shadow-blue-600/25 flex items-center gap-2 w-full sm:w-auto justify-center">
                  Launch Free Workspace <ArrowRight size={18} />
                </Link>
                <button type="button" onClick={() => setPilotOpen(true)}
                  className="bg-white/10 backdrop-blur-sm text-white border border-white/20 px-7 py-3.5 rounded-xl text-base font-bold hover:bg-white/15 transition w-full sm:w-auto">
                  Start $1,500 Pilot
                </button>
              </div>

              <p className="text-xs sm:text-sm text-slate-400">
                Company-scoped sessions · Fail-closed external integrations · Day-14 Pilot Success Report.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-slate-900/80 border border-slate-700/80 rounded-2xl p-6 sm:p-7 backdrop-blur-md shadow-2xl">
                <p className="text-[11px] uppercase tracking-widest font-bold text-blue-400 mb-2">Interactive Preview</p>
                <h3 className="text-2xl font-extrabold mb-2">AI Voice &amp; Emergency Triage</h3>
                <p className="text-sm text-slate-300 mb-5 leading-relaxed">
                  Watch how PropelAI classifies life-safety water, fire, and extreme-heat HVAC emergencies in under 300ms.
                </p>
                <a href="#voice-simulator"
                  className="w-full bg-white text-slate-950 py-3 rounded-xl font-bold hover:bg-slate-100 transition inline-flex items-center justify-center gap-2">
                  <Play size={16} /> Try Voice Simulator
                </a>
                <Link to="/login"
                  className="mt-3 w-full bg-transparent border border-slate-700 text-slate-200 py-3 rounded-xl font-semibold hover:bg-slate-800 transition inline-flex items-center justify-center gap-2">
                  Sign In to Command Center
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <p className="text-center text-xs text-slate-400 font-bold uppercase tracking-widest mb-5">Pilot Benchmark Highlights</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
            {conversionMetrics.map((metric, idx) => {
              const Icon = metric.icon;
              return (
                <div key={idx} className="bg-white border border-slate-200/80 rounded-xl p-5 text-center shadow-sm">
                  <div className="w-9 h-9 mx-auto mb-2 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Icon size={16} />
                  </div>
                  <p className="text-2xl font-extrabold text-slate-900">{metric.value}</p>
                  <p className="text-xs text-slate-500 mt-1">{metric.label}</p>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap justify-center gap-8 items-center opacity-55">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><Building2 size={18} /> Prime Properties</span>
            <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><Users size={18} /> Coastal Management</span>
            <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-500"><BarChart3 size={18} /> Urban Living Group</span>
          </div>
        </div>
      </div>

      <VoiceTriageSimulator />

      <LandingMaintenanceFeed />

      <section id="problem" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">The Maintenance Bottleneck</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-4 mb-4">
              Why After-Hours Operations Drain Margins
            </h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">
              Slow responses turn preventable maintenance tickets into property damage, lease churn, and coordinator burnout.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {painPoints.map((p, i) => {
              const Icon = p.icon;
              return (
                <div key={i} className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm">
                  <div className={`w-12 h-12 ${p.bg} rounded-xl flex items-center justify-center mb-4`}>
                    <Icon size={24} className={p.color} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">{p.title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="solution" className="py-20 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full">The PropelAI Desk</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-4 mb-4">
              Your 24/7 AI Operations Coordinator
            </h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">
              Built with multi-tenant workspace isolation, scrypt session security, and human-approved integration gates.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {solutions.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={i} className="bg-white p-7 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition group">
                  <div className={`w-12 h-12 ${s.bg} rounded-xl flex items-center justify-center mb-4 group-hover:scale-105 transition`}>
                    <Icon size={22} className={s.color} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">{s.title}</h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3">
              Built for Real Property Portfolios
            </h2>
            <p className="text-lg text-slate-500 max-w-2xl mx-auto">
              Pilot metrics and workflow outcomes from Houston residential operators.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((t, i) => (
              <div key={i} className="bg-white p-8 rounded-2xl border border-slate-200/80 shadow-sm">
                <Stars count={t.rating} />
                <p className="text-slate-600 mt-4 mb-6 leading-relaxed text-sm">{t.text}</p>
                <div className="border-t border-slate-100 pt-4 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{t.name}</p>
                    <p className="text-xs text-slate-400">{t.role}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold text-blue-600">{t.metric}</p>
                    <p className="text-[10px] text-slate-400 uppercase">{t.label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="py-20 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">Transparent Pricing</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mt-4 mb-4">
              Start with a 14-Day Pilot. Scale on Proven ROI.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs uppercase tracking-widest text-blue-600 font-bold mb-2">Step 1</p>
              <h3 className="text-xl font-bold text-slate-900 mb-1">14-Day Pilot</h3>
              <p className="text-sm text-slate-500 mb-4">Setup + emergency triage + Day-14 ROI report</p>
              <p className="text-4xl font-extrabold text-slate-900 mb-5">$1,500</p>
              <ul className="space-y-2 text-sm text-slate-600 mb-6">
                {['24/7 intake setup', 'Emergency escalation rules', 'Vendor routing workflows', 'Pilot Success Report'].map((f, j) => (
                  <li key={j} className="flex items-start gap-2"><Check size={15} className="text-emerald-500 mt-0.5 shrink-0" /> {f}</li>
                ))}
              </ul>
              <button type="button" onClick={() => setPilotOpen(true)}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition">
                Start $1,500 Pilot
              </button>
            </div>

            <div className="bg-white p-7 rounded-2xl border-2 border-blue-600 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-blue-600 text-white text-[10px] font-bold px-4 py-1 uppercase tracking-widest rounded-bl-lg">
                Core Offer
              </div>
              <p className="text-xs uppercase tracking-widest text-blue-600 font-bold mb-2">Step 2</p>
              <h3 className="text-xl font-bold text-slate-900 mb-1">AI Maintenance Desk</h3>
              <p className="text-sm text-slate-500 mb-4">Ongoing maintenance coordination for your portfolio</p>
              <p className="text-4xl font-extrabold text-slate-900 mb-5">$799<span className="text-base text-slate-400">/mo</span></p>
              <ul className="space-y-2 text-sm text-slate-600 mb-6">
                {['24/7 request triage', 'Emergency call handling', 'Vendor coordination', 'Monthly performance summary'].map((f, j) => (
                  <li key={j} className="flex items-start gap-2"><Check size={15} className="text-emerald-500 mt-0.5 shrink-0" /> {f}</li>
                ))}
              </ul>
              <Link to="/signup"
                className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-slate-800 transition inline-flex items-center justify-center">
                Create Workspace
              </Link>
            </div>

            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs uppercase tracking-widest text-blue-600 font-bold mb-2">Step 3</p>
              <h3 className="text-xl font-bold text-slate-900 mb-1">AI Voice + Maintenance</h3>
              <p className="text-sm text-slate-500 mb-4">Voice-first operations package for high-volume teams</p>
              <p className="text-4xl font-extrabold text-slate-900 mb-5">$1,500<span className="text-base text-slate-400">/mo</span></p>
              <ul className="space-y-2 text-sm text-slate-600 mb-6">
                {['AI voice call handling', 'Maintenance desk coverage', 'CRM + AppFolio sync', 'Priority optimization support'].map((f, j) => (
                  <li key={j} className="flex items-start gap-2"><Check size={15} className="text-emerald-500 mt-0.5 shrink-0" /> {f}</li>
                ))}
              </ul>
              <a href="#voice-simulator"
                className="w-full bg-slate-100 text-slate-800 py-3 rounded-xl font-bold hover:bg-slate-200 transition inline-flex items-center justify-center gap-2">
                <Play size={15} /> Try Voice Simulator
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-slate-950 text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 text-blue-300 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider mb-6 border border-white/10">
            <Target size={14} /> Built by Coleman &amp; Co Holdings LLC
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-4">
            Ready to Automate Maintenance Operations?
          </h2>
          <p className="text-lg text-slate-300 mb-8 max-w-xl mx-auto">
            Create your company-scoped workspace or start a 14-day pilot with measurable ROI checkpoints.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/signup"
              className="bg-blue-600 text-white px-7 py-3.5 rounded-xl text-base font-bold hover:bg-blue-500 transition shadow-xl inline-flex items-center gap-2 w-full sm:w-auto justify-center">
              Launch Workspace <ArrowRight size={18} />
            </Link>
            <button type="button" onClick={() => setPilotOpen(true)}
              className="bg-white/10 text-white border border-white/20 px-7 py-3.5 rounded-xl text-base font-bold hover:bg-white/15 transition w-full sm:w-auto">
              Request 14-Day Pilot
            </button>
          </div>
        </div>
      </section>

      <footer className="bg-slate-950 border-t border-slate-800 text-slate-400 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Sparkles size={16} className="text-white" />
                </div>
                <span className="text-lg font-extrabold text-white">PropelAI · Prop Pulse</span>
              </div>
              <p className="text-sm leading-relaxed">Autonomous property-management operations desk by Coleman &amp; Co Holdings LLC.</p>
            </div>
            <div>
              <h4 className="text-white font-bold text-sm mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#solution" className="hover:text-white transition">How It Works</a></li>
                <li><a href="#voice-simulator" className="hover:text-white transition">Voice Simulator</a></li>
                <li><a href="#pricing" className="hover:text-white transition">Pricing</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold text-sm mb-4">Workspace</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/login" className="hover:text-white transition">Sign In</Link></li>
                <li><Link to="/signup" className="hover:text-white transition">Create Account</Link></li>
                <li><button type="button" onClick={() => setPilotOpen(true)} className="hover:text-white transition">Start Pilot</button></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold text-sm mb-4">Contact</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="https://colemanholdingsllc.com" target="_blank" rel="noreferrer" className="hover:text-white transition">Coleman &amp; Co Holdings</a></li>
                <li><a href="mailto:colemanantheus@gmail.com" className="hover:text-white transition">Email Founder</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 pt-8 border-t border-slate-800 text-xs text-center text-slate-500">
            &copy; {new Date().getFullYear()} Coleman &amp; Co Holdings LLC dba PropelAI / Prop Pulse. All rights reserved.
          </div>
        </div>
      </footer>

      <DemoModal isOpen={pilotOpen} onClose={() => setPilotOpen(false)} />
    </div>
  );
}

export default Landing;
