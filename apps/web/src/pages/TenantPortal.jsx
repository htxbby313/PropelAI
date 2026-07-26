import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Send, MapPin, Phone, Mail, Loader2, AlertTriangle } from 'lucide-react';
import { useParams } from 'react-router-dom';

const API_URL = '/api';

const defaultPortal = {
  pilotId: null,
  companyId: 1,
  companyName: 'Prop Pulse Maintenance Desk',
  propertyId: 1,
  propertyName: 'Tenant Support',
  propertyAddress: 'Houston, TX',
  supportPhone: '24/7 Maintenance Hotline',
  supportEmail: 'support@proppulse.tech',
};

function TenantPortal() {
  const { pilotId } = useParams();
  const [loading, setLoading] = useState(Boolean(pilotId));
  const [error, setError] = useState('');
  const [portalConfig, setPortalConfig] = useState(defaultPortal);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    issue: '',
  });

  const resolvedPilotId = useMemo(() => pilotId || null, [pilotId]);

  useEffect(() => {
    if (!resolvedPilotId) {
      setPortalConfig(defaultPortal);
      setLoading(false);
      return;
    }

    const loadPortal = async () => {
      try {
        setLoading(true);
        setError('');

        const res = await axios.get(`${API_URL}/public/pilots/${resolvedPilotId}`);
        const data = res.data || {};

        const company = data.company || {};
        const property = data.primary_property || data.properties?.[0] || {};
        const companyName = company.name || defaultPortal.companyName;

        setPortalConfig({
          pilotId: data.pilot?.id || resolvedPilotId,
          companyId: data.pilot?.company_id || company.id || defaultPortal.companyId,
          companyName,
          propertyId: property.id || defaultPortal.propertyId,
          propertyName: property.name || `${companyName} Properties`,
          propertyAddress: property.address || 'Address available on request',
          supportPhone: '24/7 Maintenance Hotline',
          supportEmail: company.email || 'support@proppulse.tech',
        });
      } catch (err) {
        console.error('Error loading tenant portal:', err);
        setError('We could not load this pilot portal. Please confirm the link and try again.');
      } finally {
        setLoading(false);
      }
    };

    loadPortal();
  }, [resolvedPilotId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/maintenance/triage`, {
        property_id: portalConfig.propertyId,
        tenant_name: formData.name,
        issue: formData.issue,
        company_id: portalConfig.companyId,
      });
      setSubmitted(true);
    } catch (err) {
      console.error('Error submitting maintenance request:', err);
      alert('Failed to submit request. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-6 flex items-center gap-2 text-gray-600 shadow-sm">
          <Loader2 className="animate-spin" size={18} />
          Loading tenant portal...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-2xl p-6 text-red-700 shadow-sm">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 shrink-0" size={18} />
            <div>
              <h1 className="font-bold mb-1">Portal Unavailable</h1>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-blue-600 flex items-center justify-center p-6 text-white text-center">
        <div className="max-w-md">
          <h1 className="text-3xl font-bold mb-4">Request Received!</h1>
          <p className="opacity-90">Our AI Maintenance Coordinator has received your request and is assigning a technician. You will receive an update shortly.</p>
          <button
            onClick={() => {
              setSubmitted(false);
              setFormData({ name: '', issue: '' });
            }}
            className="mt-8 bg-white text-blue-600 px-6 py-2 rounded-lg font-bold"
          >
            Submit Another Request
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 font-sans">
      <div className="max-w-xl w-full bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
        <div className="bg-blue-600 p-8 text-white md:w-2/5 flex flex-col justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">Tenant Support</h2>
            <p className="text-sm opacity-80">{portalConfig.companyName}</p>
          </div>
          <div className="space-y-4 text-xs opacity-80">
            <div className="flex items-center gap-2"><MapPin size={14} /> {portalConfig.propertyAddress}</div>
            <div className="flex items-center gap-2"><Phone size={14} /> {portalConfig.supportPhone}</div>
            <div className="flex items-center gap-2"><Mail size={14} /> {portalConfig.supportEmail}</div>
          </div>
        </div>

        <div className="p-8 md:w-3/5">
          <h3 className="text-xl font-bold mb-1 text-gray-900">How can we help?</h3>
          <p className="text-xs text-gray-400 mb-6">{portalConfig.propertyName}</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">Full Name</label>
              <input
                className="w-full border-b border-gray-200 py-2 outline-none focus:border-blue-500 transition"
                required
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-gray-400 mb-1 block">Issue Description</label>
              <textarea
                placeholder="e.g. Leaky faucet in kitchen"
                className="w-full border-b border-gray-200 py-2 outline-none focus:border-blue-500 transition h-24"
                required
                value={formData.issue}
                onChange={e => setFormData({ ...formData, issue: e.target.value })}
              />
            </div>
            <button className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 transition">
              <Send size={18} /> Submit Request
            </button>
          </form>
          <p className="text-[10px] text-gray-400 mt-6 text-center italic">
            Powered by Prop Pulse Employees
          </p>
        </div>
      </div>
    </div>
  );
}

export default TenantPortal;
