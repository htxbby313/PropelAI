import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, Wrench, Clock, Phone, Mail, Check, Shield,
    ArrowRight, Menu, X, Star, Users, Building2, BarChart3,
    MessageSquare, AlertTriangle, Zap, Target, Search, Play,
    TrendingDown, DollarSign, CreditCard
  } from 'lucide-react';

const painPoints = [
  {
    icon: Clock,
    title: 'After-Hours Calls Go Unanswered',
    desc: '34% of maintenance calls come after 5 PM. Most firms rely on voicemail — tenants wait 12+ hours for a response.',
    color: 'text-red-500',
    bg: 'bg-red-50',
  },
  {
    icon: TrendingDown,
    title: 'Coordinator Hiring Trap',
    desc: 'A maintenance coordinator costs $40K–$55K/yr. And even after hiring, after-hours coverage still suffers.',
    color: 'text-orange-500',
    bg: 'bg-orange-50',
  },
  {
    icon: AlertTriangle,
    title: 'Houston Heat Is Merciless',
    desc: '50+ days over 100°F. A/C failure isn\'t an inconvenience — it\'s a health emergency. Every hour your tenant waits is another 1-star review.',
    color: 'text-amber-500',
    bg: 'bg-amber-50',
  },
];

const solutions = [
  {
    icon: Phone,
    title: '24/7 AI Intake',
    desc: 'Answers every call, text, and email — instantly. At 2 AM, on weekends, during a Houston storm. No more voicemail.',
    color: 'text-blue-500',
    bg: 'bg-blue-50',
  },
  {
    icon: Zap,
    title: 'Smart Maintenance Triage',
    desc: '"Burst pipe!" → High priority + on-call alert. "Squeaky door" → Normal → scheduled next day. Auto-detected from the first sentence.',
    color: 'text-purple-500',
    bg: 'bg-purple-50',
  },
  {
    icon: Wrench,
    title: 'Instant Vendor Dispatch',
    desc: 'AI routes to the right vendor by property, sends work orders automatically, and follows up on completion. No phone tag.',
    color: 'text-emerald-500',
    bg: 'bg-emerald-50',
  },
  {
    icon: BarChart3,
    title: 'CRM Sync & Success Report',
    desc: 'All activity logged to Yardi, AppFolio, or your system — zero manual entry. Day 14 report shows hours saved and labor value reclaimed.',
    color: 'text-cyan-500',
    bg: 'bg-cyan-50',
  },
];

const testimonials = [
  {
    name: 'David Chen',
    role: 'Operations Director, Prime Properties (Houston)',
    text: '"We cut our maintenance response time from 12+ hours to 30 seconds in the first week. The AI handles 40-60 requests a week — that\'s 15-20 hours of my team\'s time saved."',
    rating: 5,
    metric: '12 hrs → 30s',
    label: 'Response Time',
  },
  {
    name: 'Maria Gonzalez',
    role: 'Owner, Coastal Property Management (Houston)',
    text: '"We were drowning in after-hours calls — especially during summer A/C season. The AI handles 34% of our requests that come in after 5 PM. No more voicemail."',
    rating: 5,
    metric: '~$10K saved',
    label: 'Net Annual Savings',
  },
  {
    name: 'James Thompson',
    role: 'CEO, Urban Living Group (Houston)',
    text: '"The 14-day pilot sold itself. 147 issues handled, $600 in labor reclaimed, zero after-hours calls missed. The Success Report made the ROI undeniable."',
    rating: 5,
    metric: '147 issues',
    label: 'First 14 Days',
  },
];

const conversionMetrics = [
  { value: '2,400+', label: 'Calls & requests answered', icon: Phone },
  { value: '620+', label: 'Human-hours saved', icon: Clock },
  { value: '98%', label: 'Emergency triage compliance', icon: Shield },
];

const demoBookingUrl = 'mailto:sales@proppulse.tech?subject=Book%20a%20Demo%20-%20AI%20Maintenance%20Desk';

const simulatedFeedTemplate = [
  { location: 'Midtown Houston', issue: 'A/C stopped cooling in occupied unit', priority: 'high' },
  { location: 'Katy', issue: 'Kitchen sink leak reported under cabinet', priority: 'normal' },
  { location: 'Sugar Land', issue: 'Water heater pilot light out', priority: 'normal' },
  { location: 'The Woodlands', issue: 'Ceiling water intrusion after storm', priority: 'high' },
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
    simulated: true,
  }));
}

function deriveLocationLabel(property, request) {
  const address = property?.address || '';
  const chunks = address.split(',').map(part => part.trim()).filter(Boolean);

  if (chunks.length >= 2) return chunks[1];
  if (chunks.length === 1 && chunks[0].length > 1) return chunks[0];

  return request.property_name || 'Houston Area';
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
          simulated: false,
        };
      });

      setEvents(sanitized);
      setUsingSimulated(false);
    } catch (err) {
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
    <section className="py-20 lg:py-24 bg-white border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <span className="text-xs font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">Prop Pulse in Action</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-4 mb-4">
            Live Maintenance Triage Activity
          </h2>
          <p className="text-lg text-gray-500 max-w-2xl mx-auto">
            Recent tenant maintenance issues triaged by Prop Pulse in real-time.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }, (_, idx) => (
              <div key={idx} className="bg-gray-50 border border-gray-100 rounded-2xl p-5 animate-pulse h-36" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-end text-xs">
              <span className={`px-2.5 py-1 rounded-full font-bold uppercase tracking-wide ${usingSimulated ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                {usingSimulated ? 'Simulated Preview' : 'Live Data'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {events.map((event) => (
                <div key={event.id} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-widest font-bold">Location</p>
                      <p className="text-sm font-semibold text-gray-900">{event.location}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${event.priority === 'high' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                      {event.priority === 'high' ? 'High Priority' : 'Normal Priority'}
                    </span>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-1">Triaged Issue</p>
                    <p className="text-sm text-gray-700">{event.issue}</p>
                  </div>

                  <div className="mt-3 text-xs text-gray-400 flex items-center gap-1">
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
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: form.company,
          contact_name: form.name,
          email: form.email,
          notes: `Pilot Interest: ${form.portfolio} doors | Phone: ${form.phone}`
        }),
      });
      if (!res.ok) throw new Error('Failed to submit');
      setStep('payment');
    } catch (err) {
      setError('Something went wrong. Please try again or email us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayNow = () => {
    window.open('https://buy.stripe.com/14A28qeUb9Ym3M03677Zu01', '_blank');
    setStep('success');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        {step === 'form' && (
          <>
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Sign Up — Start Your 14-Day Pilot</h3>
                <p className="text-sm text-gray-500">Pay $1,500 once. See results in 2 weeks. No sales call needed.</p>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition">
                <X size={20} className="text-gray-400" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Company</label>
                  <input required className="input-field" placeholder="Your PM Co." value={form.company}
                    onChange={e => setForm({...form, company: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Your Name</label>
                  <input required className="input-field" placeholder="John Smith" value={form.name}
                    onChange={e => setForm({...form, name: e.target.value})} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Email</label>
                  <input type="email" required className="input-field" placeholder="john@pmco.com" value={form.email}
                    onChange={e => setForm({...form, email: e.target.value})} />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Phone</label>
                  <input className="input-field" placeholder="(555) 123-4567" value={form.phone}
                    onChange={e => setForm({...form, phone: e.target.value})} />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Portfolio Size (Units)</label>
                <select className="input-field" value={form.portfolio}
                  onChange={e => setForm({...form, portfolio: e.target.value})}>
                  <option value="">Select...</option>
                  <option value="50-100">50-100 Units</option>
                  <option value="100-250">100-250 Units</option>
                  <option value="250-500">250-500 Units</option>
                  <option value="500+">500+ Units</option>
                </select>
              </div>
              {error && <p className="text-sm text-red-500 bg-red-50 p-3 rounded-lg">{error}</p>}
              <button type="submit" disabled={submitting}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50 shadow-lg shadow-blue-200">
                {submitting ? 'Submitting...' : 'Continue to Secure Checkout — $1,500'}
              </button>
              <p className="text-[10px] text-gray-400 text-center">Pay by card via Stripe · Instant setup after payment</p>
            </form>
          </>
        )}
        {step === 'payment' && (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CreditCard size={28} className="text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-1">Confirm & Pay</h3>
            <div className="bg-gray-50 rounded-xl p-4 text-left mb-6 mt-4 space-y-2">
              <p className="text-sm flex justify-between"><span className="text-gray-500">Company</span> <span className="font-semibold">{form.company}</span></p>
              <p className="text-sm flex justify-between"><span className="text-gray-500">Contact</span> <span className="font-semibold">{form.name}</span></p>
              <p className="text-sm flex justify-between"><span className="text-gray-500">Email</span> <span className="font-semibold">{form.email}</span></p>
              <p className="text-sm flex justify-between"><span className="text-gray-500">Portfolio</span> <span className="font-semibold">{form.portfolio} units</span></p>
              <hr className="my-2" />
              <p className="text-sm flex justify-between"><span className="font-semibold">14-Day Pilot Setup</span> <span className="font-bold text-blue-600">$1,500</span></p>
            </div>
            <button onClick={handlePayNow}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-200 mb-3">
              Pay $1,500 with Card
            </button>
            <p className="text-xs text-gray-400">Opens Stripe checkout in a new tab. Your pilot starts immediately after payment.</p>
            <button onClick={() => setStep('form')} className="text-sm text-gray-500 hover:text-gray-700 mt-4 underline">
              &larr; Back to edit details
            </button>
          </div>
        )}
        {step === 'success' && (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check size={32} className="text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Pilot Started!</h3>
            <p className="text-gray-500 mb-2">Your 14-day AI Maintenance Desk pilot is being provisioned.</p>
            <p className="text-sm text-gray-400 mb-6">We'll send your dashboard credentials to {form.email} within the hour. Check your inbox for setup instructions.</p>
            <button onClick={onClose} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-md">
              Got it
            </button>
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
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/landing" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Sparkles size={16} className="text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">Prop Pulse</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6">
              <a href="#problem" className="text-sm text-gray-600 hover:text-blue-600 transition font-medium">Problem</a>
              <a href="#solution" className="text-sm text-gray-600 hover:text-blue-600 transition font-medium">Solution</a>
              <Link to="/voice-demo" className="text-sm text-blue-700 hover:text-blue-800 transition font-semibold">AI Voice Simulator</Link>
              <a href={demoBookingUrl}
                className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-xl text-sm font-bold hover:border-blue-300 hover:text-blue-700 transition">
                Book a Demo
              </a>
              <button onClick={() => setPilotOpen(true)}
                className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-200">
                Start $1,500 Pilot
              </button>
            </nav>
            <button className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
              onClick={() => setMobileMenu(!mobileMenu)}>
              {mobileMenu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {mobileMenu && (
          <div className="md:hidden border-t border-gray-100 bg-white p-4 space-y-3">
            <a href="#problem" className="block text-sm py-2" onClick={() => setMobileMenu(false)}>Problem</a>
            <a href="#solution" className="block text-sm py-2" onClick={() => setMobileMenu(false)}>Solution</a>
            <a href={demoBookingUrl} className="block text-sm py-2 text-blue-700 font-semibold" onClick={() => setMobileMenu(false)}>Book a Demo</a>
            <Link to="/voice-demo" className="block text-sm py-2 text-blue-700 font-semibold" onClick={() => setMobileMenu(false)}>Try AI Voice Simulator</Link>
            <button onClick={() => { setPilotOpen(true); setMobileMenu(false); }}
              className="w-full bg-blue-600 text-white px-5 py-3 rounded-xl text-sm font-bold">
              Start $1,500 Pilot
            </button>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-600 to-indigo-700">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24 lg:pt-24 lg:pb-28">
          <div className="grid lg:grid-cols-5 gap-10 items-center">
            <div className="lg:col-span-3 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-white/15 text-white px-4 py-1.5 rounded-full text-sm font-medium mb-6 border border-white/20 backdrop-blur-sm">
                <Sparkles size={14} />
                Houston Pilot Program · 14-Day Setup
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight tracking-tight mb-6">
                24/7 AI Maintenance Coordinator
                <br className="hidden sm:block" />
                <span className="text-blue-100">for Property Managers</span>
              </h1>
              <p className="text-lg sm:text-xl text-blue-100 max-w-2xl mx-auto lg:mx-0 mb-8 leading-relaxed">
                We answer every maintenance request, triage emergencies instantly, and route vendors automatically — so your team stops losing nights and weekends to maintenance chaos.
              </p>

              <div className="flex flex-col sm:flex-row items-center lg:items-start gap-3 mb-5">
                <a href={demoBookingUrl}
                  className="bg-white text-blue-700 px-7 py-3.5 rounded-xl text-base font-bold hover:bg-blue-50 transition shadow-2xl flex items-center gap-2 w-full sm:w-auto justify-center">
                  Book a Demo <ArrowRight size={18} />
                </a>
                <button onClick={() => setPilotOpen(true)}
                  className="bg-blue-500/25 backdrop-blur-sm text-white border border-white/20 px-7 py-3.5 rounded-xl text-base font-bold hover:bg-blue-500/35 transition w-full sm:w-auto">
                  Start Your $1,500 Pilot
                </button>
              </div>

              <p className="text-sm text-blue-200">
                Includes intake setup, emergency rules, vendor routing, and a Day-14 Success Report.
              </p>
            </div>

            <div className="lg:col-span-2">
              <div className="bg-white/10 border border-white/20 rounded-2xl p-6 backdrop-blur-sm text-white shadow-xl">
                <p className="text-xs uppercase tracking-widest font-bold text-blue-100 mb-2">Primary Demo Hook</p>
                <h3 className="text-2xl font-extrabold mb-2">Try the AI Voice Simulator</h3>
                <p className="text-sm text-blue-100 mb-5">
                  Hear how Prop Pulse handles a real maintenance call in under 60 seconds.
                </p>
                <Link to="/voice-demo"
                  className="w-full bg-white text-blue-700 py-3 rounded-xl font-bold hover:bg-blue-50 transition inline-flex items-center justify-center gap-2">
                  <Play size={16} /> Launch Voice Simulator
                </Link>
                <a href={demoBookingUrl}
                  className="mt-3 w-full bg-transparent border border-white/30 text-white py-3 rounded-xl font-semibold hover:bg-white/10 transition inline-flex items-center justify-center gap-2">
                  Book Live Walkthrough
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent" />
      </section>

      {/* Social Proof */}
      <div className="border-b border-gray-100 bg-gray-50/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <p className="text-center text-xs text-gray-400 font-bold uppercase tracking-widest mb-5">Trust Signals from Current Pilots</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
            {conversionMetrics.map((metric, idx) => {
              const Icon = metric.icon;
              return (
                <div key={idx} className="bg-white border border-gray-100 rounded-xl p-4 text-center shadow-sm">
                  <div className="w-9 h-9 mx-auto mb-2 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Icon size={16} />
                  </div>
                  <p className="text-2xl font-extrabold text-gray-900">{metric.value}</p>
                  <p className="text-xs text-gray-500 mt-1">{metric.label}</p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-center gap-8 items-center opacity-45">
            <Building2 size={20} className="text-gray-400" />
            <span className="text-sm font-bold text-gray-500">Prime Properties</span>
            <Users size={20} className="text-gray-400" />
            <span className="text-sm font-bold text-gray-500">Coastal Management</span>
            <BarChart3 size={20} className="text-gray-400" />
            <span className="text-sm font-bold text-gray-500">Urban Living Group</span>
          </div>
        </div>
      </div>

      <LandingMaintenanceFeed />

      {/* The Problem */}
      <section id="problem" className="py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">The Maintenance Crisis</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-4 mb-4">
              Why Maintenance Is Killing Your Margins
            </h2>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto">
              Every hour a tenant's issue goes unanswered, your reputation takes a hit. 
              Yet hiring a human coordinator is expensive, and most tools just add more inbox clutter.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {painPoints.map((p, i) => {
              const Icon = p.icon;
              return (
                <div key={i} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
                  <div className={`w-12 h-12 ${p.bg} rounded-xl flex items-center justify-center mb-4`}>
                    <Icon size={24} className={p.color} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{p.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* The Solution */}
      <section id="solution" className="py-20 lg:py-24 bg-gray-50 border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-xs font-bold text-green-600 uppercase tracking-widest bg-green-50 px-3 py-1 rounded-full">The AI Maintenance Desk</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-4 mb-4">
              Your 24/7 Coordinator, Deployed in 48 Hours
            </h2>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto">
              No hiring. No training. No integration headaches. Just a ready-to-work AI employee.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {solutions.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={i} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-blue-50 transition group">
                  <div className={`w-12 h-12 ${s.bg} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition`}>
                    <Icon size={24} className={s.color} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{s.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-4">
              Results That Speak
            </h2>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto">
              Houston property managers are already seeing the difference.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((t, i) => (
              <div key={i} className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
                <Stars count={t.rating} />
                <p className="text-gray-600 mt-4 mb-6 leading-relaxed text-sm">{t.text}</p>
                <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-900 text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.role}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold text-blue-600">{t.metric}</p>
                    <p className="text-[10px] text-gray-400 uppercase">{t.label}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 lg:py-24 bg-gray-50 border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="text-xs font-bold text-blue-600 uppercase tracking-widest bg-blue-50 px-3 py-1 rounded-full">Simple Pricing</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mt-4 mb-4">
              Start with a $1,500 Pilot. Convert to Monthly.
            </h2>
            <p className="text-lg text-gray-500 max-w-2xl mx-auto">
              We prove outcomes in 14 days, then transition to ongoing coverage based on your maintenance volume.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            <div className="bg-white p-7 rounded-2xl border border-gray-100 shadow-sm">
              <p className="text-xs uppercase tracking-widest text-blue-600 font-bold mb-2">Step 1</p>
              <h3 className="text-xl font-bold text-gray-900 mb-1">14-Day Pilot</h3>
              <p className="text-sm text-gray-500 mb-4">Setup + configuration + live performance reporting</p>
              <p className="text-4xl font-extrabold text-gray-900 mb-5">$1,500</p>
              <ul className="space-y-2 text-sm text-gray-600 mb-6">
                {['24/7 intake setup', 'Emergency escalation rules', 'Vendor routing workflows', 'Pilot Success Report'].map((f, j) => (
                  <li key={j} className="flex items-start gap-2"><Check size={15} className="text-green-500 mt-0.5 shrink-0" /> {f}</li>
                ))}
              </ul>
              <button onClick={() => setPilotOpen(true)}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition">
                Start Your $1,500 Pilot
              </button>
            </div>

            <div className="bg-white p-7 rounded-2xl border-2 border-blue-100 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-blue-600 text-white text-[10px] font-bold px-4 py-1 uppercase tracking-widest rounded-bl-lg">
                Core Offer
              </div>
              <p className="text-xs uppercase tracking-widest text-blue-600 font-bold mb-2">Step 2</p>
              <h3 className="text-xl font-bold text-gray-900 mb-1">AI Maintenance Desk</h3>
              <p className="text-sm text-gray-500 mb-4">Ongoing maintenance coordination for your portfolio</p>
              <p className="text-4xl font-extrabold text-gray-900 mb-5">$799<span className="text-base text-gray-400">/mo</span></p>
              <ul className="space-y-2 text-sm text-gray-600 mb-6">
                {['24/7 request triage', 'Emergency call handling', 'Vendor coordination', 'Monthly performance summary'].map((f, j) => (
                  <li key={j} className="flex items-start gap-2"><Check size={15} className="text-green-500 mt-0.5 shrink-0" /> {f}</li>
                ))}
              </ul>
              <a href={demoBookingUrl}
                className="w-full bg-white border border-gray-200 text-gray-700 py-3 rounded-xl font-bold hover:border-blue-300 hover:text-blue-700 transition inline-flex items-center justify-center">
                Book a Demo
              </a>
            </div>

            <div className="bg-white p-7 rounded-2xl border border-gray-100 shadow-sm">
              <p className="text-xs uppercase tracking-widest text-blue-600 font-bold mb-2">Step 3</p>
              <h3 className="text-xl font-bold text-gray-900 mb-1">AI Voice + Maintenance</h3>
              <p className="text-sm text-gray-500 mb-4">Voice-first operations package for high-volume teams</p>
              <p className="text-4xl font-extrabold text-gray-900 mb-5">$1,500<span className="text-base text-gray-400">/mo</span></p>
              <ul className="space-y-2 text-sm text-gray-600 mb-6">
                {['AI voice call handling', 'Maintenance desk coverage', 'CRM + AppFolio sync', 'Priority optimization support'].map((f, j) => (
                  <li key={j} className="flex items-start gap-2"><Check size={15} className="text-green-500 mt-0.5 shrink-0" /> {f}</li>
                ))}
              </ul>
              <Link to="/voice-demo"
                className="w-full bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition inline-flex items-center justify-center gap-2">
                <Play size={15} /> Try Voice Simulator
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ROI Section */}
      <section className="py-20 lg:py-24 bg-gradient-to-br from-gray-900 to-gray-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest bg-emerald-900/30 px-3 py-1 rounded-full">ROI Projection</span>
            <h2 className="text-3xl sm:text-4xl font-extrabold mt-4 mb-4">
              What a 500-Unit Firm Saves
            </h2>
            <p className="text-lg text-gray-300 max-w-2xl mx-auto">
              The pilot pays for itself in the first month. Here's the math.
            </p>
          </div>
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-2 gap-0 rounded-2xl overflow-hidden border border-gray-700">
              <div className="p-6 bg-gray-800/50 border-r border-gray-700">
                <p className="text-xs text-gray-400 uppercase tracking-widest font-bold mb-4">Before AI</p>
                <div className="space-y-4">
                  {[
                    { label: 'Maintenance admin hours', value: '10 hrs/week' },
                    { label: 'Annual labor cost', value: '~$13,000' },
                    { label: 'After-hours response', value: '12+ hours' },
                    { label: 'Missed after-hours calls', value: '15-20/week' },
                  ].map((item, i) => (
                    <div key={i} className="flex justify-between">
                      <span className="text-sm text-gray-400">{item.label}</span>
                      <span className="text-sm font-bold text-red-400">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="p-6 bg-gray-800/50">
                <p className="text-xs text-emerald-400 uppercase tracking-widest font-bold mb-4">After AI</p>
                <div className="space-y-4">
                  {[
                    { label: 'Maintenance admin hours', value: '2 hrs/week' },
                    { label: 'Annual labor cost', value: '~$2,600' },
                    { label: 'After-hours response', value: '30 seconds' },
                    { label: 'Missed after-hours calls', value: '0' },
                  ].map((item, i) => (
                    <div key={i} className="flex justify-between">
                      <span className="text-sm text-gray-400">{item.label}</span>
                      <span className="text-sm font-bold text-emerald-400">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-6 p-6 bg-emerald-900/20 border border-emerald-800/30 rounded-2xl text-center">
              <p className="text-lg">
                <span className="text-emerald-400 font-extrabold text-2xl">~$10,000+</span>
                <span className="text-gray-300 ml-2">net annual savings</span>
              </p>
              <p className="text-sm text-gray-400 mt-1">Pilot pays for itself in the first month. Success Report included.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-br from-blue-600 to-indigo-700 py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 bg-white/15 text-white px-4 py-1.5 rounded-full text-sm font-medium mb-6 border border-white/20">
            <Target size={14} /> Houston Property Managers — This Is For You
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-4">
            See the AI Voice Desk. Then Launch Your Pilot.
          </h2>
          <p className="text-lg text-blue-100 mb-10 max-w-xl mx-auto">
            Book a walkthrough, run the voice simulator, and launch your $1,500 pilot with clear ROI checkpoints.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a href={demoBookingUrl}
              className="bg-white text-blue-700 px-7 py-3.5 rounded-xl text-base font-bold hover:bg-blue-50 transition shadow-xl inline-flex items-center gap-2 w-full sm:w-auto justify-center">
              Book a Demo <ArrowRight size={18} />
            </a>
            <Link to="/voice-demo"
              className="bg-blue-500/25 backdrop-blur-sm text-white border border-white/20 px-7 py-3.5 rounded-xl text-base font-bold hover:bg-blue-500/35 transition inline-flex items-center gap-2 w-full sm:w-auto justify-center">
              <Play size={16} /> Try Voice Simulator
            </Link>
            <button onClick={() => setPilotOpen(true)}
              className="bg-blue-900/30 text-white border border-white/20 px-7 py-3.5 rounded-xl text-base font-bold hover:bg-blue-900/40 transition w-full sm:w-auto">
              Start $1,500 Pilot
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Sparkles size={16} className="text-white" />
                </div>
                <span className="text-lg font-bold text-white">Prop Pulse</span>
              </div>
              <p className="text-sm leading-relaxed">The AI Maintenance Desk for modern property management.</p>
            </div>
            <div>
              <h4 className="text-white font-bold text-sm mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#solution" className="hover:text-white transition">How It Works</a></li>
                <li><a href="#pricing" className="hover:text-white transition">Pricing</a></li>
                <li><button onClick={() => setPilotOpen(true)} className="hover:text-white transition">Start Pilot</button></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold text-sm mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><span className="hover:text-white transition cursor-pointer">About</span></li>
                <li><span className="hover:text-white transition cursor-pointer">Blog</span></li>
                <li><span className="hover:text-white transition cursor-pointer">Contact</span></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-bold text-sm mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><span className="hover:text-white transition cursor-pointer">Privacy</span></li>
                <li><span className="hover:text-white transition cursor-pointer">Terms</span></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-gray-800 text-sm text-center">
            &copy; {new Date().getFullYear()} Prop Pulse. All rights reserved.
          </div>
        </div>
      </footer>

      <DemoModal isOpen={pilotOpen} onClose={() => setPilotOpen(false)} />
    </div>
  );
}

export default Landing;