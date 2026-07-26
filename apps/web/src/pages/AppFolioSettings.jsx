import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock3,
  Database,
  Loader2,
  PlugZap,
  RefreshCw,
  Shield,
  AlertCircle,
  Link as LinkIcon,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const statusClasses = {
  connected: 'bg-green-100 text-green-700 border-green-200',
  disconnected: 'bg-gray-100 text-gray-700 border-gray-200',
  failed: 'bg-red-100 text-red-700 border-red-200',
};

function formatDate(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString();
}

export default function AppFolioSettings() {
  const [searchParams] = useSearchParams();
  const companyId = useMemo(() => {
    const value = Number(searchParams.get('company_id'));
    return Number.isFinite(value) && value > 0 ? value : 1;
  }, [searchParams]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingNew, setSyncingNew] = useState(false);

  const [subdomain, setSubdomain] = useState('');
  const [apiKey, setApiKey] = useState('');

  const [settings, setSettings] = useState(null);
  const [logs, setLogs] = useState([]);
  const [propertyCount, setPropertyCount] = useState(0);

  const [saveResult, setSaveResult] = useState(null);
  const [syncResult, setSyncResult] = useState(null);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setError('');
      setLoading(true);

      const [settingsRes, logsRes, propertiesRes] = await Promise.all([
        fetch(`${API_URL}/appfolio/settings?company_id=${companyId}`),
        fetch(`${API_URL}/appfolio/sync-logs?company_id=${companyId}`),
        fetch(`${API_URL}/appfolio/properties?company_id=${companyId}`),
      ]);

      if (!settingsRes.ok) {
        throw new Error('Unable to load AppFolio settings');
      }

      const settingsData = await settingsRes.json();
      const logsData = logsRes.ok ? await logsRes.json() : [];
      const propertyData = propertiesRes.ok ? await propertiesRes.json() : { total: 0 };

      setSettings(settingsData);
      setLogs(Array.isArray(logsData) ? logsData : []);
      setPropertyCount(propertyData?.total || 0);

      if (settingsData?.configured && settingsData.subdomain) {
        setSubdomain(settingsData.subdomain);
      }
    } catch (err) {
      setError(err.message || 'Failed to load AppFolio integration data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  const handleSaveSettings = async () => {
    setSaving(true);
    setSaveResult(null);

    try {
      const res = await fetch(`${API_URL}/appfolio/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: companyId,
          subdomain,
          api_key: apiKey,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to save AppFolio settings');
      }

      setSaveResult({
        success: data.connection_status === 'connected',
        message:
          data.connection_status === 'connected'
            ? 'Credentials saved. AppFolio connection verified.'
            : `Credentials saved, but connection test failed: ${data.error || 'Unknown error'}`,
      });

      setApiKey('');
      await loadData();
    } catch (err) {
      setSaveResult({ success: false, message: err.message || 'Save failed' });
    } finally {
      setSaving(false);
    }
  };

  const handleSync = async ({ mode }) => {
    const isAll = mode === 'all';
    if (isAll) setSyncingAll(true);
    else setSyncingNew(true);

    setSyncResult(null);

    try {
      const endpoint = isAll ? '/appfolio/sync' : '/appfolio/sync/new';
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company_id: companyId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Sync failed');
      }

      setSyncResult({ success: true, data, mode });
      await loadData();
    } catch (err) {
      setSyncResult({ success: false, message: err.message || 'Sync failed', mode });
    } finally {
      if (isAll) setSyncingAll(false);
      else setSyncingNew(false);
    }
  };

  const statusText = settings?.configured ? settings.status || 'disconnected' : 'not configured';

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-8 text-center text-gray-500">
        <Loader2 className="animate-spin mx-auto mb-3" size={24} />
        Loading AppFolio settings...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Link to="/admin/pilots" className="p-2 hover:bg-gray-100 rounded-full transition">
            <ArrowLeft size={18} className="text-gray-500" />
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Building2 size={24} className="text-blue-600" /> AppFolio Settings
            </h2>
            <p className="text-sm text-gray-500">Connect AppFolio and sync properties + units into Prop Pulse.</p>
          </div>
        </div>

        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-gray-100 text-gray-700">
          Company ID: {companyId}
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-start gap-2">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h3 className="font-bold text-gray-900 flex items-center gap-2">
            <PlugZap size={18} className="text-blue-600" /> API Credentials
          </h3>

          <div>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">AppFolio Subdomain</label>
            <div className="relative max-w-lg">
              <LinkIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                className="input-field pl-9"
                placeholder="yourcompany"
                value={subdomain}
                onChange={(e) => setSubdomain(e.target.value)}
              />
            </div>
            <p className="text-[11px] text-gray-400 mt-1">Use only your subdomain (e.g. `yourcompany` from `yourcompany.appfolio.com`).</p>
          </div>

          <div>
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 block">API Key</label>
            <input
              type="password"
              className="input-field max-w-lg"
              placeholder="Enter AppFolio API key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p className="text-[11px] text-gray-400 mt-1">For security, existing keys are never shown. Enter a key to create/update connection.</p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={handleSaveSettings}
              disabled={saving || !subdomain || !apiKey}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-700 transition disabled:opacity-50 inline-flex items-center gap-2"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              {saving ? 'Saving...' : 'Save & Verify'}
            </button>

            {saveResult && (
              <span className={`text-sm ${saveResult.success ? 'text-green-600' : 'text-red-600'}`}>
                {saveResult.message}
              </span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h3 className="font-bold text-gray-900 flex items-center gap-2">
            <Shield size={18} className="text-blue-600" /> Connection Status
          </h3>

          <div className={`inline-flex px-3 py-1 rounded-full border text-xs font-bold uppercase ${statusClasses[settings?.status] || 'bg-gray-100 text-gray-700 border-gray-200'}`}>
            {statusText}
          </div>

          <div className="space-y-2 text-sm">
            <p><span className="text-gray-400">Configured:</span> <span className="font-semibold text-gray-800">{settings?.configured ? 'Yes' : 'No'}</span></p>
            <p><span className="text-gray-400">Subdomain:</span> <span className="font-semibold text-gray-800">{settings?.subdomain || '—'}</span></p>
            <p><span className="text-gray-400">Last Sync:</span> <span className="font-semibold text-gray-800">{formatDate(settings?.last_sync)}</span></p>
            <p><span className="text-gray-400">Synced Properties:</span> <span className="font-semibold text-gray-800">{propertyCount}</span></p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h3 className="font-bold text-gray-900 flex items-center gap-2">
          <RefreshCw size={18} className="text-blue-600" /> Manual Sync Controls
        </h3>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => handleSync({ mode: 'all' })}
            disabled={syncingAll}
            className="bg-gray-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-gray-800 transition disabled:opacity-50 inline-flex items-center gap-2"
          >
            {syncingAll ? <Loader2 size={16} className="animate-spin" /> : <Database size={16} />}
            {syncingAll ? 'Syncing All...' : 'Sync All Properties & Units'}
          </button>

          <button
            onClick={() => handleSync({ mode: 'new' })}
            disabled={syncingNew}
            className="bg-white border border-gray-200 text-gray-700 px-5 py-2.5 rounded-xl text-sm font-bold hover:border-blue-300 hover:text-blue-700 transition disabled:opacity-50 inline-flex items-center gap-2"
          >
            {syncingNew ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            {syncingNew ? 'Syncing New...' : 'Sync New Only'}
          </button>

          <button
            onClick={loadData}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {syncResult && (
          <div className={`rounded-xl p-3 text-sm ${syncResult.success ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
            {syncResult.success ? (
              <div className="space-y-1">
                <p className="font-semibold">Sync completed successfully.</p>
                <p>
                  {syncResult.mode === 'all'
                    ? `${syncResult.data?.properties_synced || 0} properties + ${syncResult.data?.units_synced || 0} units`
                    : `${syncResult.data?.new_properties_synced || 0} new properties + ${syncResult.data?.new_units_synced || 0} new units`}
                </p>
              </div>
            ) : (
              <p>{syncResult.message}</p>
            )}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Clock3 size={18} className="text-blue-600" /> Sync Log History
        </h3>

        {logs.length === 0 ? (
          <div className="text-sm text-gray-500 bg-gray-50 rounded-xl p-4">No AppFolio sync logs yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-400 border-b border-gray-100">
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 pr-4 font-semibold">Started</th>
                  <th className="py-2 pr-4 font-semibold">Completed</th>
                  <th className="py-2 pr-4 font-semibold">Records</th>
                  <th className="py-2 font-semibold">Error</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-gray-50 align-top">
                    <td className="py-3 pr-4">
                      <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${statusClasses[log.status] || 'bg-gray-100 text-gray-700'}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-gray-700">{formatDate(log.started_at)}</td>
                    <td className="py-3 pr-4 text-gray-700">{formatDate(log.completed_at)}</td>
                    <td className="py-3 pr-4 text-gray-700">{log.records_processed ?? 0}</td>
                    <td className="py-3 text-red-600 text-xs">{log.error || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
