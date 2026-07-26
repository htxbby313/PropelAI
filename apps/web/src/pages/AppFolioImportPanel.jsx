import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
  AlertCircle,
  ArrowRightLeft,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || '/api';

function formatDate(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString();
}

function normalizeName(name) {
  return (name || '').trim().toLowerCase();
}

export default function AppFolioImportPanel({ companyId }) {
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [importingId, setImportingId] = useState('');
  const [properties, setProperties] = useState([]);
  const [localProperties, setLocalProperties] = useState([]);
  const [error, setError] = useState('');
  const [resultMessage, setResultMessage] = useState('');

  const localPropertyNames = useMemo(() => {
    const set = new Set();
    localProperties.forEach((prop) => set.add(normalizeName(prop.name)));
    return set;
  }, [localProperties]);

  const loadData = async () => {
    if (!companyId) return;

    try {
      setLoading(true);
      setError('');

      const [appfolioRes, localRes] = await Promise.all([
        fetch(`${API_URL}/appfolio/properties?company_id=${companyId}`),
        fetch(`${API_URL}/properties?company_id=${companyId}`),
      ]);

      const appfolioData = await appfolioRes.json();
      const localData = localRes.ok ? await localRes.json() : [];

      if (!appfolioRes.ok) {
        throw new Error(appfolioData?.error || 'Unable to load AppFolio properties');
      }

      setProperties(appfolioData?.properties || []);
      setLocalProperties(Array.isArray(localData) ? localData : []);
    } catch (err) {
      setError(err.message || 'Failed to load AppFolio properties');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  const handleSyncNew = async () => {
    if (!companyId) return;

    try {
      setSyncing(true);
      setResultMessage('');

      const res = await fetch(`${API_URL}/appfolio/sync/new`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company_id: companyId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'AppFolio sync failed');
      }

      setResultMessage(`Sync complete: ${data.new_properties_synced || 0} new properties, ${data.new_units_synced || 0} new units.`);
      await loadData();
    } catch (err) {
      setResultMessage(err.message || 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const handleImportProperty = async (appfolioPropertyId, propertyName) => {
    if (!companyId) return;

    try {
      setImportingId(appfolioPropertyId);
      setResultMessage('');

      const res = await fetch(`${API_URL}/appfolio/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: companyId,
          appfolio_property_id: appfolioPropertyId,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Property import failed');
      }

      setResultMessage(`Property ${data.action === 'created' ? 'imported' : 'updated'}: ${propertyName}`);
      await loadData();
    } catch (err) {
      setResultMessage(err.message || 'Property import failed');
    } finally {
      setImportingId('');
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-500 inline-flex items-center gap-2">
        <Loader2 size={16} className="animate-spin" /> Loading AppFolio property feed...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h4 className="text-sm font-bold text-gray-700 uppercase tracking-tight flex items-center gap-2">
          <Building2 size={16} className="text-blue-600" /> AppFolio Property Import
        </h4>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSyncNew}
            disabled={syncing}
            className="bg-gray-900 text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-gray-800 transition disabled:opacity-50 inline-flex items-center gap-1"
          >
            {syncing ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            {syncing ? 'Syncing...' : 'Pull New From AppFolio'}
          </button>

          <button
            onClick={loadData}
            className="bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-lg text-xs font-bold hover:border-blue-300 hover:text-blue-700 transition inline-flex items-center gap-1"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-start gap-2">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}

      {resultMessage && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">{resultMessage}</div>
      )}

      {properties.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-5 text-sm text-gray-500">
          No AppFolio properties are currently cached for this pilot. Run a sync from AppFolio Settings or click
          <span className="font-semibold"> Pull New From AppFolio</span>.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-100">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-400 bg-gray-50 border-b border-gray-100">
                <th className="py-2.5 px-3 font-semibold">Property</th>
                <th className="py-2.5 px-3 font-semibold">Address</th>
                <th className="py-2.5 px-3 font-semibold">Units</th>
                <th className="py-2.5 px-3 font-semibold">Last Synced</th>
                <th className="py-2.5 px-3 font-semibold">Local Status</th>
                <th className="py-2.5 px-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {properties.map((property) => {
                const imported = localPropertyNames.has(normalizeName(property.name));
                const isImporting = importingId === property.appfolio_id;

                return (
                  <tr key={property.id} className="border-b border-gray-50 last:border-0 align-top">
                    <td className="py-3 px-3">
                      <p className="font-semibold text-gray-900">{property.name}</p>
                      <p className="text-[11px] text-gray-400">AppFolio ID: {property.appfolio_id}</p>
                    </td>
                    <td className="py-3 px-3 text-gray-700">{property.address || '—'}</td>
                    <td className="py-3 px-3 text-gray-700">{property.total_units ?? 0}</td>
                    <td className="py-3 px-3 text-gray-700">{formatDate(property.last_synced)}</td>
                    <td className="py-3 px-3">
                      {imported ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-green-100 text-green-700">
                          <CheckCircle2 size={12} /> Imported
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-700">
                          <ArrowRightLeft size={12} /> Not Imported
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => handleImportProperty(property.appfolio_id, property.name)}
                        disabled={isImporting}
                        className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-700 transition disabled:opacity-50 inline-flex items-center gap-1"
                      >
                        {isImporting ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                        {isImporting ? 'Importing...' : imported ? 'Update Import' : 'Import'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
