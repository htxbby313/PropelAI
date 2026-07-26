import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Sparkles, Check, ArrowRight, ArrowLeft, Bot, Mail, Phone, Calendar,
  Building2, Loader2, Shield, ChevronRight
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
    color: 'text-emerald-500',
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
  },
  {
    id: 'scheduling',
    title: 'Scheduling Agent',
    desc: 'Manages viewings, inspections, and appointment booking.',
    icon: Calendar,
    color: 'text-purple-500',
    bg: 'bg-purple-50',
    border: 'border-purple-200',
  },
  {
    id: 'voice',
    title: 'Voice Agent',
    desc: 'Answers calls, handles inquiries, and logs maintenance requests via phone.',
    icon: Phone,
    color: 'text-blue-500',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
  },
];

function StepIndicator({ current }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-12">
      {steps.map((s, i) => (
        <React.Fragment key={s.num}>
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition ${
              current >= s.num ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'
            }`}>
              {current > s.num ? <Check size={14} /> : s.num}
            </div>
            <span className={`text-xs font-medium hidden sm:block ${
              current >= s.num ? 'text-blue-600' : 'text-gray-400'
            }`}>{s.label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`w-12 h-0.5 rounded-full ${
              current > s.num ? 'bg-blue-600' : 'bg-gray-200'
            }`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function Signup() {
  const navigate = useNavigate();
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

  const update = (field, value) => setForm(f => ({ ...f, [field]: value }));

  const validateStep1 = () => {
    if (!form.company.trim()) return 'Company name is required';
    if (!form.name.trim()) return 'Your name is required';
    if (!form.email.trim()) return 'Email is required';
    if (!form.email.includes('@')) return 'Invalid email address';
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
    setStep(s => Math.min(s + 1, 3));
  };

  const handleSubmit = async () => {
    if (!form.contactEmail.trim()) {
      setError('Please enter your primary contact email');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      // 1. Unified Signup & Provisioning
      const signupRes = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: form.company,
          email: form.email,
          password: form.password,
          name: form.name,
          agent_type: form.agentType
        }),
      });

      if (!signupRes.ok) {
        const data = await signupRes.json();
        throw new Error(data.error || 'Failed to create account');
      }

      const signupData = await signupRes.json();

      // 2. Log details to a lead record for sales follow-up
      try {
        await fetch('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            company_name: form.company,
            contact_name: form.name,
            email: form.email,
            notes: `Self-serve signup. Portfolio: ${form.portfolioSize}. Contact Email: ${form.contactEmail}`,
            status: 'qualified'
          }),
        });
      } catch (e) {
        console.log('Lead logging deferred:', e.message);
      }

      setDone(true);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again or contact support.');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-10 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check size={32} className="text-green-600" />
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Welcome to Prop Pulse!</h2>
          <p className="text-gray-500 mb-6">
            Your account has been created. Your <strong className="text-gray-700">{form.agentType}</strong> AI employee is being provisioned.
            Check your email for next steps.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-200"
          >
            Go to Dashboard <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex relative">
      {/* Left decorative panel on desktop */}
      <div className="hidden lg:flex w-1/3 bg-gradient-to-br from-blue-600 to-indigo-700 p-12 flex-col justify-between relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-12">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
              <Sparkles size={16} className="text-white" />
            </div>
            <span className="text-lg font-bold text-white">Prop Pulse</span>
          </div>
          <h2 className="text-3xl font-extrabold text-white mb-4">Hire Your First AI Employee</h2>
          <p className="text-blue-200 text-lg leading-relaxed">
            Join hundreds of property managers who've automated their operations with Prop Pulse.
          </p>
        </div>
        <div className="relative z-10 space-y-6">
          {[
            'No credit card required',
            '14-day free trial',
            'Set up in under 5 minutes',
            'Cancel anytime',
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 text-white">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center">
                <Check size={12} className="text-white" />
              </div>
              <span className="text-sm">{item}</span>
            </div>
          ))}
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-64 bg-gradient-to-t from-blue-700/50 to-transparent" />
      </div>

      {/* Right panel - Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="max-w-lg w-full">
          {/* Mobile brand */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            <span className="text-lg font-bold text-gray-900">Prop Pulse</span>
          </div>

          <StepIndicator current={step} />

          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
            {/* Step 1: Account */}
            {step === 1 && (
              <div className="space-y-5">
                <div className="mb-6">
                  <h2 className="text-2xl font-extrabold text-gray-900">Create Your Account</h2>
                  <p className="text-gray-500 text-sm mt-1">Start your free trial — no credit card needed.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Company Name</label>
                    <input
                      className="input-field"
                      placeholder="Your Property Management Co."
                      value={form.company}
                      onChange={e => update('company', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Your Name</label>
                    <input
                      className="input-field"
                      placeholder="John Smith"
                      value={form.name}
                      onChange={e => update('name', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Email</label>
                    <input
                      type="email"
                      className="input-field"
                      placeholder="john@yourcompany.com"
                      value={form.email}
                      onChange={e => update('email', e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">Password</label>
                    <input
                      type="password"
                      className="input-field"
                      placeholder="12+ characters with upper/lowercase and a number"
                      value={form.password}
                      onChange={e => update('password', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Hire First Agent */}
            {step === 2 && (
              <div className="space-y-5">
                <div className="mb-6">
                  <h2 className="text-2xl font-extrabold text-gray-900">Hire Your First AI Employee</h2>
                  <p className="text-gray-500 text-sm mt-1">Choose the role that matters most to your team.</p>
                </div>
                <div className="space-y-3">
                  {agentTypes.map((agent) => {
                    const Icon = agent.icon;
                    const selected = form.agentType === agent.id;
                    return (
                      <button
                        key={agent.id}
                        onClick={() => update('agentType', agent.id)}
                        className={`w-full text-left p-4 rounded-xl border-2 transition ${
                          selected
                            ? `${agent.bg} ${agent.border}`
                            : 'border-gray-100 hover:border-gray-200'
                        }`}
                      >
                        <div className="flex items-start gap-4">
                          <div className={`w-10 h-10 ${agent.bg} rounded-xl flex items-center justify-center`}>
                            <Icon size={20} className={agent.color} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-gray-900">{agent.title}</h3>
                              {selected && (
                                <div className="w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                                  <Check size={12} className="text-white" />
                                </div>
                              )}
                            </div>
                            <p className="text-sm text-gray-500 mt-0.5">{agent.desc}</p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 3: Configure */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="mb-6">
                  <h2 className="text-2xl font-extrabold text-gray-900">Almost Done</h2>
                  <p className="text-gray-500 text-sm mt-1">Configure your AI employee's initial settings.</p>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">
                      Primary Maintenance Contact Email
                    </label>
                    <input
                      type="email"
                      className="input-field"
                      placeholder="maintenance@yourcompany.com"
                      value={form.contactEmail}
                      onChange={e => update('contactEmail', e.target.value)}
                    />
                    <p className="text-xs text-gray-400 mt-1">Your AI agent will forward urgent issues here.</p>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">
                      Portfolio Size
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { value: 'small', label: '< 50 Units' },
                        { value: 'medium', label: '50-200 Units' },
                        { value: 'large', label: '200+ Units' },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => update('portfolioSize', opt.value)}
                          className={`p-3 rounded-xl border-2 text-sm font-medium transition ${
                            form.portfolioSize === opt.value
                              ? 'border-blue-500 bg-blue-50 text-blue-700'
                              : 'border-gray-100 text-gray-500 hover:border-gray-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3 mt-4">
                    <Shield size={18} className="text-blue-500 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-blue-700">Your data is safe</p>
                      <p className="text-xs text-blue-600/70 mt-0.5">
                        We use enterprise-grade encryption. Your information will never be shared.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex gap-3 mt-8">
              {step > 1 ? (
                <button
                  onClick={() => { setStep(s => s - 1); setError(''); }}
                  className="flex items-center gap-2 px-5 py-3 rounded-xl text-gray-600 font-medium hover:bg-gray-50 transition border border-gray-200"
                >
                  <ArrowLeft size={18} /> Back
                </button>
              ) : (
                <div />
              )}
              <div className="flex-1" />
              {step < 3 ? (
                <button
                  onClick={handleContinue}
                  className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition shadow-lg shadow-blue-200"
                >
                  Continue <ChevronRight size={18} />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50 shadow-lg shadow-blue-200"
                >
                  {submitting ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
                  {submitting ? 'Creating Account...' : 'Hire My AI Employee'}
                </button>
              )}
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            Already have an account?{' '}
            <Link to="/" className="text-blue-600 hover:text-blue-700 font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Signup;
