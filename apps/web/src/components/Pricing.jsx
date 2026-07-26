import React from 'react';
import { Check } from 'lucide-react';

function Pricing() {
  const plans = [
    {
      name: 'Starter Agent',
      price: '$199',
      features: ['1 AI Employee', 'Email Handling', 'Basic Scheduling', 'Community Support'],
      cta: 'Start Free Trial',
      highlight: false
    },
    {
      name: 'Pro Workforce',
      price: '$499',
      features: ['3 AI Employees', 'Voice Calls', 'CRM Integration', '24/7 Priority Support', 'Custom Knowledge Base'],
      cta: 'Upgrade to Pro',
      highlight: true
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      features: ['Unlimited Agents', 'API Access', 'Dedicated Account Manager', 'SLA Guarantees', 'On-prem Deployment'],
      cta: 'Contact Sales',
      highlight: false
    }
  ];

  return (
    <div className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900">Simple, Transparent Pricing</h2>
          <p className="text-gray-500 mt-2">Hire your first AI employee in minutes. Scale as you grow.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan, i) => (
            <div key={i} className={`p-8 rounded-2xl bg-white border ${
              plan.highlight ? 'border-blue-500 ring-4 ring-blue-50' : 'border-gray-200'
            } shadow-sm relative overflow-hidden`}>
              {plan.highlight && (
                <div className="absolute top-0 right-0 bg-blue-500 text-white text-[10px] font-bold px-3 py-1 uppercase tracking-widest rounded-bl-lg">
                  Most Popular
                </div>
              )}
              <h3 className="text-xl font-bold mb-2">{plan.name}</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-extrabold">{plan.price}</span>
                {plan.price !== 'Custom' && <span className="text-gray-400">/mo</span>}
              </div>
              
              <ul className="space-y-4 mb-8">
                {plan.features.map((f, j) => (
                  <li key={j} className="flex items-center gap-3 text-sm text-gray-600">
                    <Check size={18} className="text-green-500" /> {f}
                  </li>
                ))}
              </ul>

              <button className={`w-full py-3 rounded-xl font-bold transition ${
                plan.highlight 
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}>
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Pricing;
