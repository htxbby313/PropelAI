import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles, Check, ArrowRight, ArrowLeft, Mail, Phone, Calendar,
  Loader2, Shield, ChevronRight
} from 'lucide-react';

const steps = [
  { num: 1, label: 'Account' },
  { num: 2, label: 'Hire AI' },
  { num: 3, label: 'Configure' },
];

const agentTypes = [
  {
    id: 'maintenance',
    title: 'Maintenance Coordinator',
    desc: 'Handles maintenance triage, contractor dispatch, and tenant updates.',
    icon: Mail,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-300',
  },
  {
    id: 'scheduling',
    title: 'Scheduling Agent',
    desc: 'Manages viewings, inspections, and appointment booking.',
    icon: Calendar,
    color: 'text-indigo-600',
    bg: 'bg-indigo-50',
    border: 'border-indigo-300',
  },
  {
    id: 'voice',
    title: 'Voice Agent',
    desc: 'Answers calls, handles inquiries, and logs maintenance requests via phone.',
    icon: Phone,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-300',
  },
];

function StepIndicator({ current }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-10">
      {steps.map((s, i) => (
        <React.Fragment key={s.num}>
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
              current >= s.num ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-200 text-slate-500'
            }`}>
              {current > s.num ? <Check size={14} /> : s.num}
            </div>
            <span className={`text-xs font-semibold hidden sm:block ${
              current >= s.num ? 'text-blue-700' : 'text-slate-400'
            }`}>{s.label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`w-12 h-0.5 rounded-full ${
              current > s.num ? 'bg-blue-600' : 'bg-slate-200'
            }`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function Signup() {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    company: '',
    name: '',
    email: '',
    password: '',
    agentType: '',
    contactEmail: '',
    portfolioSize: 'small',
  });

  const update = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const validateStep1 = () => {
    if (!form.company.trim()) return 'Company name is required';
    if (!form.name.trim()) return 'Your name is required';
    if (!form.email.trim() || !form.email.includes('@')) return 'Valid email address is required';
    if (
      !form.password
      || form.password.length < 12
      || !/[a-z]/.test(form.password)
      || !/[A-Z]/.test(form.password)
      || !/\d/.test(form.password)
    ) {
      return 'Password must be at least 12 characters and include uppercase, lowercase, and a number';
    }
    return '';
  };

  const handleContinue = () => {
    if (step === 1) {
      const err = validateStep1();
      if (err) { setError(err); return; }
    }
    if (step === 2 && !form.agentType) {
      setError('Please select an AI employee type');
      return;
    }
    setError('');
    setStep((s) => Math.min(s + 1, 3));
  };

  const handleSubmit = async () => {
    if (!form.contactEmail.trim()) {
      setError('Please enter your primary contact email');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      const signupRes = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: form.company,
          email: form.email,
          password: form.password,
          name: form.name,
          agent_type: form.agentType,
        }),
      });

      if (!signupRes.ok) {
        const data = await signupRes.json();
        throw new Error(data.error || 'Failed to create account');
      }

      await signupRes.json();

      try {
        await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            company_name: form.company,
            contact_name: form.name,
            email: form.email,
            notes: `Self-serve signup. Portfolio: ${form.portfolioSize}. Contact Email: ${form.contactEmail}`,
            status: 'qualified',
          }),
        });
      } catch {
        // Lead enrichment is optional after provisioning
      }

      setDone(true);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-10 text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check size={32} className="text-emerald-600" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Welcome to PropelAI!</h2>
          <p className="text-slate-500 text-sm mb-6 leading-relaxed">
            Your company workspace is ready and your <strong className="text-slate-800">{form.agentType}</strong> AI employee is active.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-600/20"
          >
            Open Command Center <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <div className="hidden lg:flex w-1/3 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-12 flex-col justify-between">
        <div>
          <Link to="/landing" className="flex items-center gap-2.5 mb-12">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <Sparkles size={17} className="text-white" />
            </div>
            <div>
              <span className="text-lg font-extrabold text-white block leading-none">PropelAI</span>
              <span className="text-[11px] text-slate-400">Prop Pulse Operations</span>
            </div>
          </Link>
          <h2 className="text-3xl font-extrabold text-white mb-4 leading-tight">Deploy Your AI Operations Desk</h2>
          <p className="text-slate-300 text-base leading-relaxed">
            Company-scoped workspaces, automated emergency triage, and fail-closed tenant safeguards from day one.
          </p>
        </div>
        <div className="space-y-4">
          {[
            'Company-isolated sessions & scrypt auth',
            '24/7 emergency maintenance escalation',
            'AppFolio & CRM integration controls',
            '14-day pilot success reporting',
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 text-slate-200">
              <div className="w-6 h-6 bg-blue-500/20 border border-blue-400/30 rounded-full flex items-center justify-center shrink-0">
                <Check size={12} className="text-blue-300" />
              </div>
              <span className="text-sm">{item}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="max-w-lg w-full">
          <div className="lg:hidden flex items-center justify-between mb-8">
            <Link to="/landing" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Sparkles size={16} className="text-white" />
              </div>
              <span className="text-lg font-extrabold text-slate-900">PropelAI · Prop Pulse</span>
            </Link>
          </div>

          <StepIndicator current={step} />

          <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 p-8">
            {step === 1 && (
              <div className="space-y-5">
                <div className="mb-6">
                  <h2 className="text-2xl font-extrabold text-slate-900">Create Workspace Account</h2>
                  <p className="text-slate-500 text-sm mt-1">Provision a dedicated property-management workspace.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Company Name</label>
                    <input
                      className="input-field"
                      placeholder="Your Property Management Co."
                      value={form.company}
                      onChange={(e) => update('company', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Your Name</label>
                    <input
                      className="input-field"
                      placeholder="Taylor Coleman"
                      value={form.name}
                      onChange={(e) => update('name', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Work Email</label>
                    <input
                      type="email"
                      className="input-field"
                      placeholder="you@company.com"
                      value={form.email}
                      onChange={(e) => update('email', e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Password</label>
                    <input
                      type="password"
                      className="input-field"
                      placeholder="12+ chars, upper/lowercase, and a number"
                      value={form.password}
                      onChange={(e) => update('password', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="mb-6">
                  <h2 className="text-2xl font-extrabold text-slate-900">Hire Your First AI Employee</h2>
                  <p className="text-slate-500 text-sm mt-1">Select the specialist role to deploy first.</p>
                </div>
                <div className="space-y-3">
                  {agentTypes.map((agent) => {
                    const Icon = agent.icon;
                    const selected = form.agentType === agent.id;
                    return (
                      <button
                        type="button"
                        key={agent.id}
                        onClick={() => update('agentType', agent.id)}
                        className={`w-full text-left p-4 rounded-2xl border-2 transition ${
                          selected
                            ? `${agent.bg} ${agent.border}`
                            : 'border-slate-100 hover:border-slate-200'
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <div className={`w-10 h-10 ${agent.bg} rounded-xl flex items-center justify-center shrink-0`}>
                            <Icon size={20} className={agent.color} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-slate-900">{agent.title}</h3>
                              {selected && (
                                <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                                  <Check size={12} className="text-white" />
                                </div>
                              )}
                            </div>
                            <p className="text-sm text-slate-500 mt-0.5">{agent.desc}</p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="mb-6">
                  <h2 className="text-2xl font-extrabold text-slate-900">Configure Escalation Rules</h2>
                  <p className="text-slate-500 text-sm mt-1">Set your primary dispatch contact and portfolio tier.</p>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                      Primary Maintenance Escalation Email
                    </label>
                    <input
                      type="email"
                      className="input-field"
                      placeholder="maintenance@yourcompany.com"
                      value={form.contactEmail}
                      onChange={(e) => update('contactEmail', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                      Portfolio Size
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { value: 'small', label: '< 50 Units' },
                        { value: 'medium', label: '50-200 Units' },
                        { value: 'large', label: '200+ Units' },
                      ].map((opt) => (
                        <button
                          type="button"
                          key={opt.value}
                          onClick={() => update('portfolioSize', opt.value)}
                          className={`p-3 rounded-xl border-2 text-sm font-semibold transition ${
                            form.portfolioSize === opt.value
                              ? 'border-blue-600 bg-blue-50 text-blue-700'
                              : 'border-slate-100 text-slate-500 hover:border-slate-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
                    <Shield size={18} className="text-blue-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-blue-900">Fail-closed security defaults</p>
                      <p className="text-xs text-blue-700/80 mt-0.5">
                        Public portals and external CRM/AppFolio writes remain gated until explicitly approved.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="flex gap-3 mt-8">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => { setStep((s) => s - 1); setError(''); }}
                  className="flex items-center gap-2 px-5 py-3 rounded-xl text-slate-600 font-semibold hover:bg-slate-50 transition border border-slate-200"
                >
                  <ArrowLeft size={17} /> Back
                </button>
              ) : (
                <div />
              )}
              <div className="flex-1" />
              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleContinue}
                  className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-600/20"
                >
                  Continue <ChevronRight size={18} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50 shadow-lg shadow-blue-600/20"
                >
                  {submitting ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
                  {submitting ? 'Provisioning...' : 'Launch Workspace'}
                </button>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-slate-500 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 hover:text-blue-700 font-semibold">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Signup;
