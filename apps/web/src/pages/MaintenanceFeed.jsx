import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock3,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Siren,
  Wrench,
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || '/api';
const MAX_ITEMS = 20;
const REFRESH_INTERVAL_MS = 15000;

const FALLBACK_CATEGORY = {
  high: 'Emergency (Level 1): Immediate response required',
  normal: 'Routine (Level 2): Standard maintenance workflow',
};

const FALLBACK_ESCALATION = {
  high: 'Escalate to on-call manager + dispatch emergency vendor',
  normal: 'Route to maintenance queue and vendor dispatch board',
};

function formatTimestamp(timestamp) {
  if (!timestamp) return 'Unknown time';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'Unknown time';

  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleString();
}

function priorityClasses(priority) {
  if (priority === 'high') {
    return 'bg-red-100 text-red-700 border-red-200';
  }
  return 'bg-blue-100 text-blue-700 border-blue-200';
}

function buildTriageMap(tasks) {
  const map = new Map();

  tasks
    .filter((task) => task.type === 'maintenance_triage' && task.payload)
    .forEach((task) => {
      try {
        const payload = typeof task.payload === 'string' ? JSON.parse(task.payload) : task.payload;
        const key = `${payload.property_id || ''}|${payload.tenant_name || ''}|${payload.issue || ''}`;
        if (!map.has(key)) {
          map.set(key, payload);
        }
      } catch (err) {
        console.warn('Unable to parse triage payload', err);
      }
    });

  return map;
}

export default function MaintenanceFeed({ companyId }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const query = useMemo(() => {
    if (!companyId) return '';
    return `?company_id=${companyId}`;
  }, [companyId]);

  const loadFeed = useCallback(async ({ silent = false } = {}) => {
    try {
      setError('');
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [maintenanceRes, tasksRes] = await Promise.all([
        fetch(`${API_URL}/maintenance${query}`),
        fetch(`${API_URL}/tasks${query}`),
      ]);

      if (!maintenanceRes.ok) {
        throw new Error('Could not load maintenance requests');
      }

      const maintenance = await maintenanceRes.json();
      const taskData = tasksRes.ok ? await tasksRes.json() : [];
      const triageMap = buildTriageMap(Array.isArray(taskData) ? taskData : []);

      const latest = (Array.isArray(maintenance) ? maintenance : [])
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
        .slice(0, MAX_ITEMS)
        .map((request) => {
          const key = `${request.property_id || ''}|${request.tenant_name || ''}|${request.issue || ''}`;
          const triage = triageMap.get(key) || {};

          return {
            ...request,
            triageCategory:
              triage.category || FALLBACK_CATEGORY[request.priority] || 'Needs manual review',
            escalationAction:
              triage.escalation || FALLBACK_ESCALATION[request.priority] || 'Escalate to manager for routing',
          };
        });

      setRequests(latest);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || 'Failed to fetch maintenance feed');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [query]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadFeed({ silent: true });
    }, REFRESH_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [loadFeed]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-500 flex items-center gap-2">
        <Loader2 className="animate-spin" size={16} /> Loading live triage feed...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-gray-700 flex items-center gap-2 uppercase tracking-tight">
          <Siren size={16} className="text-red-500" /> Live Triage Feed
        </h4>
        <button
          onClick={() => loadFeed({ silent: true })}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {lastUpdated && (
        <p className="text-[11px] text-gray-400">Updated {formatTimestamp(lastUpdated.toISOString())}</p>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm p-3 flex items-start gap-2">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!error && requests.length === 0 && (
        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-sm text-gray-500">
          No maintenance requests yet. Incoming requests will appear here automatically.
        </div>
      )}

      <div className="space-y-3">
        {requests.map((request) => {
          const isHighPriority = request.priority === 'high';

          return (
            <div key={request.id} className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-gray-900">{request.tenant_name || 'Unknown Tenant'}</p>
                  <p className="text-xs text-gray-400">{request.property_name || 'Unassigned property'}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wide ${priorityClasses(
                    request.priority
                  )}`}
                >
                  {isHighPriority ? 'High Priority' : 'Normal'}
                </span>
              </div>

              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xs text-gray-500 mb-1 uppercase font-semibold tracking-wide">Issue</p>
                <p className="text-sm text-gray-800">{request.issue || 'No issue description provided.'}</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="rounded-lg border border-gray-100 bg-white p-3">
                  <p className="text-[11px] text-gray-500 mb-1 uppercase font-semibold tracking-wide flex items-center gap-1">
                    <ShieldAlert size={13} className="text-amber-500" /> Triage Category
                  </p>
                  <p className="text-sm text-gray-800">{request.triageCategory}</p>
                </div>
                <div className="rounded-lg border border-gray-100 bg-white p-3">
                  <p className="text-[11px] text-gray-500 mb-1 uppercase font-semibold tracking-wide flex items-center gap-1">
                    <Wrench size={13} className="text-blue-500" /> Escalation Action
                  </p>
                  <p className="text-sm text-gray-800">{request.escalationAction}</p>
                </div>
              </div>

              <div className="text-[11px] text-gray-400 flex items-center gap-1">
                <Clock3 size={12} /> {formatTimestamp(request.created_at)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
