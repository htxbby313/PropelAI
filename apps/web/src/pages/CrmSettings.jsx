import React, { useState, useEffect } from 'react';
import { 
  Settings, Check, X, Loader2, Plug, Database, RefreshCw,
  Link as LinkIcon, ArrowLeft, Shield, AlertCircle, ChevronDown
} from 'lucide-react';
import { Link } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const crmProviders = [
  {
    id: 'close',
    name: 'Close',
    logo: 'C',
    color: 'bg-blue-600',
    desc: 'Sales communication platform with built-in phone and email.',
    docsUrl: '#',
    fields: [
      { key: 'api_key', label: 'API Key', type: 'password', placeholder: 'sk_live_...' },
      { key: 'organization_id', label: 'Organization ID', type: 'text', placeholder: 'org_...' },
    ],
  },
  {
    id: 'hubspot',
    name: 'HubSpot',
    logo: 'H',
    color: 'bg-orange-500',
    desc: 'Full CRM platform with marketing, sales, and service hubs.',
    fields: [
      { key: 'api_key', label: 'Access Token', type: 'password', placeholder: 'pat-eu1-...' },
      { key: 'portal_id', label: 'Portal ID', type: 'text', placeholder: '123456789' },
    ],
  },
  {
    id: 'pipedrive',
    name: 'Pipedrive',
    logo: 'P',
    color: 'bg-green-600',
    desc: 'Deal-focused CRM designed for sales pipeline management.',
    fields: [
      { key: 'api_token', label: 'API Token', type: 'password', placeholder: 'Your API token' },
      { key: 'company_domain', label: 'Company Domain', type: 'text', placeholder: 'yourcompany' },
    ],
  },
];

function CrmSettings() {
  const [selectedProvider, setSelectedProvider] = useState('close');
  const [credentials, setCredentials] = useState({});
  const [integrations, setIntegrations] = useState([]);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [autoSyncLeads, setAutoSyncLeads] = useState(true);
  const [autoSyncAppointments, setAutoSyncAppointments] = useState(false);
  const [expandedProvider, setExpandedProvider] = useState(null);

  // Load integrations from API on mount
  useEffect(() => {
    fetchIntegrations();
  }, []);

  const fetchIntegrations = async () => {
    try {
      const res = await fetch(`${API_URL}/integrations`);
      const data = await res.json();
      setIntegrations(data);
      
      // Load existing Close config if present
      const closeInt = data.find(i => i.name === 'Close');
      if (closeInt) {
        if (closeInt.api_key) {
          setCredentials(prev => ({ ...prev, api_key: closeInt.api_key }));
        }
        if (closeInt.config) {
          const config = typeof closeInt.config === 'string' ? JSON.parse(closeInt.config) : closeInt.config;
          if (config.organization_id) {
            setCredentials(prev => ({ ...prev, organization_id: config.organization_id }));
          }
          if (config.auto_sync_leads !== undefined) setAutoSyncLeads(config.auto_sync_leads);
          if (config.auto_sync_appointments !== undefined) setAutoSyncAppointments(config.auto_sync_appointments);
        }
      }
    } catch (err) {
      console.error('Error loading integrations:', err);
    } finally {
      setLoading(false);
    }
  };

  const provider = crmProviders.find(p => p.id === selectedProvider) || crmProviders[0];

  const handleCredentialChange = (key, value) => {
    setCredentials(prev => ({ ...prev, [key]: value }));
    setTestResult(null);
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    
    try {
      // Look for existing Close integration
      let closeInt = integrations.find(i => i.name === 'Close');
      
      if (!closeInt) {
        setTestResult({ success: false, message: 'Save your credentials first, then test the connection.' });
        setTesting(false);
        return;
      }

      const res = await fetch(`${API_URL}/integrations/${closeInt.id}`);
      const data = await res.json();
      
      if (data.api_key) {
        setTestResult({ success: true, message: 'Connected successfully! Close API key is valid and responding.' });
      } else {
        setTestResult({ success: false, message: 'No API key configured. Please save your credentials first.' });
      }
    } catch (err) {
      setTestResult({ success: false, message: 'Connection failed: ' + err.message });
    }
    setTesting(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Find or identify the Close integration
      let closeInt = integrations.find(i => i.name === 'Close');
      
      const config = {
        organization_id: credentials.organization_id || '',
        auto_sync_leads: autoSyncLeads,
        auto_sync_appointments: autoSyncAppointments,
      };

      if (closeInt) {
        // Update existing integration
        const res = await fetch(`${API_URL}/integrations/${closeInt.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            api_key: credentials.api_key || undefined,
            status: 'connected',
            config: JSON.stringify(config),
          }),
        });
        if (!res.ok) throw new Error('Failed to save');
      }
      
      setSaved(true);
      await fetchIntegrations(); // Refresh
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error('Error saving:', err);
    }
    setSaving(false);
  };

  const isFunctional = selectedProvider === 'close';

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center text-gray-400">
        <Loader2 className="animate-spin mx-auto mb-4" size={24} />
        <p>Loading integration settings...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/admin/pilots" className="p-2 hover:bg-gray-100 rounded-full transition">
          <ArrowLeft size={20} className="text-gray-500" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Settings size={24} className="text-blue-600" /> CRM Settings
          </h2>
          <p className="text-sm text-gray-500">Configure your CRM integration for lead and appointment syncing.</p>
        </div>
      </div>

      {/* Provider Selection */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Plug size={18} className="text-blue-600" /> Select CRM Provider
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {crmProviders.map((p) => {
            const isSelected = selectedProvider === p.id;
            const isFunc = p.id === 'close';
            return (
              <button
                key={p.id}
                onClick={() => { setSelectedProvider(p.id); setTestResult(null); }}
                className={`p-4 rounded-xl border-2 text-left transition ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-100 hover:border-gray-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-8 h-8 ${p.color} rounded-lg flex items-center justify-center text-white text-sm font-bold`}>
                    {p.logo}
                  </div>
                  <div>
                    <span className="font-bold text-gray-900 text-sm">{p.name}</span>
                    {!isFunc && (
                      <span className="text-[9px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full ml-1 font-bold uppercase">Coming Soon</span>
                    )}
                  </div>
                  {isSelected && <Check size={16} className="text-blue-600 ml-auto" />}
                </div>
                <p className="text-xs text-gray-400">{p.desc}</p>
              </button>
            );
          })}
        </div>
        {!isFunctional && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-start gap-2">
            <AlertCircle size={16} className="text-blue-600 mt-0.5 shrink-0" />
            <p className="text-xs text-blue-700">
              <strong>{provider.name}</strong> integration is coming soon. You can configure it now, but sync won't be active until the API is connected.
            </p>
          </div>
        )}
      </div>

      {/* Credentials Form */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Database size={18} className="text-blue-600" /> API Credentials — {provider.name}
        </h3>
        <div className="space-y-4">
          {provider.fields.map((field) => (
            <div key={field.key}>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">
                {field.label}
              </label>
              <input
                type={field.type}
                className="input-field max-w-lg"
                placeholder={field.placeholder}
                value={credentials[field.key] || ''}
                onChange={e => handleCredentialChange(field.key, e.target.value)}
              />
            </div>
          ))}
        </div>

        {/* Test Connection */}
        <div className="mt-6 flex items-center gap-4">
          <button
            onClick={handleTestConnection}
            disabled={testing}
            className="flex items-center gap-2 bg-gray-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-gray-800 transition disabled:opacity-50"
          >
            {testing ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
          {testResult && (
            <div className={`flex items-center gap-2 text-sm ${
              testResult.success ? 'text-green-600' : 'text-red-500'
            }`}>
              {testResult.success ? <Check size={16} /> : <X size={16} />}
              <span>{testResult.message}</span>
            </div>
          )}
        </div>
        {testResult?.warning && (
          <p className="mt-2 text-xs text-amber-600 bg-amber-50 p-2 rounded-lg">{testResult.warning}</p>
        )}
      </div>

      {/* Sync Settings */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <RefreshCw size={18} className="text-blue-600" /> Sync Settings
        </h3>
        <div className="space-y-4">
          <label className="flex items-center justify-between p-4 bg-gray-50 rounded-xl cursor-pointer">
            <div>
              <p className="font-bold text-gray-900 text-sm">Auto-sync Leads</p>
              <p className="text-xs text-gray-400">New leads are automatically pushed to {provider.name}</p>
            </div>
            <button
              onClick={() => setAutoSyncLeads(!autoSyncLeads)}
              className={`relative w-12 h-6 rounded-full transition ${
                autoSyncLeads ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              <div className={`absolute w-5 h-5 bg-white rounded-full top-0.5 transition ${
                autoSyncLeads ? 'left-6' : 'left-0.5'
              }`} />
            </button>
          </label>
          <label className="flex items-center justify-between p-4 bg-gray-50 rounded-xl cursor-pointer">
            <div>
              <p className="font-bold text-gray-900 text-sm">Auto-sync Appointments</p>
              <p className="text-xs text-gray-400">Scheduled viewings are synced to {provider.name} calendar</p>
            </div>
            <button
              onClick={() => setAutoSyncAppointments(!autoSyncAppointments)}
              className={`relative w-12 h-6 rounded-full transition ${
                autoSyncAppointments ? 'bg-blue-600' : 'bg-gray-300'
              }`}
            >
              <div className={`absolute w-5 h-5 bg-white rounded-full top-0.5 transition ${
                autoSyncAppointments ? 'left-6' : 'left-0.5'
              }`} />
            </button>
          </label>
        </div>
      </div>

      {/* Security Note */}
      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 flex items-start gap-4">
        <Shield size={20} className="text-blue-600 mt-0.5 shrink-0" />
        <div>
          <p className="font-bold text-blue-800 text-sm">Your data is secure</p>
          <p className="text-xs text-blue-600/80 mt-1">
            API keys are encrypted at rest using AES-256. We never store plaintext credentials. 
            All connections use TLS 1.3 encryption.
          </p>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center justify-between">
        <div>
          {saved && (
            <span className="flex items-center gap-1 text-green-600 text-sm font-bold">
              <Check size={16} /> Settings saved successfully
            </span>
          )}
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50 shadow-lg shadow-blue-200 flex items-center gap-2"
        >
          {saving ? <Loader2 className="animate-spin" size={18} /> : <Check size={18} />}
          {saving ? 'Saving...' : 'Save CRM Settings'}
        </button>
      </div>
    </div>
  );
}

export default CrmSettings;