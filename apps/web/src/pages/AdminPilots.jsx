import React, { useState, useEffect } from 'react';
import {
  Users, CheckCircle2, Circle, Clock, DollarSign,
  ChevronRight, ArrowRight, AlertCircle, BarChart3, Copy, Check
} from 'lucide-react';
import { Link } from 'react-router-dom';
import MaintenanceFeed from './MaintenanceFeed';
import AppFolioImportPanel from './AppFolioImportPanel';

export default function AdminPilots() {
  const [pilots, setPilots] = useState([]);
  const [selectedPilot, setSelectedPilot] = useState(null);
  const [checklist, setChecklist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [copiedPortalLink, setCopiedPortalLink] = useState(false);

  const fetchPilots = async () => {
    try {
      const res = await fetch('/api/admin/pilots');
      const data = await res.json();
      setPilots(data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching pilots:', err);
      setLoading(false);
    }
  };

  const fetchChecklist = async (pilotId) => {
    try {
      const res = await fetch(`/api/admin/pilots/${pilotId}/checklist`);
      const data = await res.json();
      setChecklist(data);
    } catch (err) {
      console.error('Error fetching checklist:', err);
    }
  };

  useEffect(() => {
    fetchPilots();
  }, []);

  const handleSelectPilot = (pilot) => {
    setSelectedPilot(pilot);
    setActiveTab('overview');
    setCopiedPortalLink(false);
    fetchChecklist(pilot.id);
  };

  const toggleChecklistItem = async (item) => {
    const newStatus = item.status === 'completed' ? 'pending' : 'completed';
    try {
      const res = await fetch(`/api/admin/pilots/${selectedPilot.id}/checklist/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchChecklist(selectedPilot.id);
      }
    } catch (err) {
      console.error('Error updating checklist:', err);
    }
  };

  const updatePilotStatus = async (pilotId, status) => {
    try {
      const res = await fetch(`/api/admin/pilots/${pilotId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchPilots();
        if (selectedPilot?.id === pilotId) {
          setSelectedPilot({ ...selectedPilot, status });
        }
      }
    } catch (err) {
      console.error('Error updating pilot status:', err);
    }
  };

  const handleCopyTenantPortalLink = async () => {
    if (!selectedPilot) return;

    const portalUrl = `${window.location.origin}/tenant/portal/${selectedPilot.id}`;

    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopiedPortalLink(true);
      setTimeout(() => setCopiedPortalLink(false), 2500);
    } catch (err) {
      console.error('Clipboard copy failed:', err);
      window.prompt('Copy this tenant portal link:', portalUrl);
    }
  };

  if (loading) return <div className="p-8 text-gray-500">Loading pilots...</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="text-blue-600" /> Admin: Pilot Management
          </h2>
          <p className="text-gray-500 text-sm mt-1">Monitor and manage property manager pilots</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Pilots List */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Active Pilots</h3>
          <div className="space-y-3">
            {pilots.map((pilot) => (
              <div 
                key={pilot.id}
                onClick={() => handleSelectPilot(pilot)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  selectedPilot?.id === pilot.id 
                    ? 'border-blue-600 bg-blue-50 shadow-sm' 
                    : 'border-gray-200 bg-white hover:border-blue-300'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-gray-900">{pilot.company_name}</h4>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    pilot.status === 'active' ? 'bg-green-100 text-green-700' : 
                    pilot.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {pilot.status}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Clock size={12} />
                  <span>Ends: {new Date(pilot.end_date).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pilot Detail View */}
        <div className="lg:col-span-2 space-y-6">
          {selectedPilot ? (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{selectedPilot.company_name} Pilot Details</h3>
                  <p className="text-sm text-gray-500">Managing onboarding and activation</p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/admin/settings/appfolio?company_id=${selectedPilot.company_id}`}
                    className="bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-lg text-xs font-bold hover:border-blue-300 hover:text-blue-700 transition inline-flex items-center gap-1"
                  >
                    AppFolio Settings
                  </Link>

                  <button
                    onClick={handleCopyTenantPortalLink}
                    className="bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-lg text-xs font-bold hover:border-blue-300 hover:text-blue-700 transition inline-flex items-center gap-1"
                  >
                    {copiedPortalLink ? <Check size={14} /> : <Copy size={14} />}
                    {copiedPortalLink ? 'Link Copied' : 'Copy Tenant Portal Link'}
                  </button>

                  {selectedPilot.status === 'pending' && (
                    <button
                      onClick={() => updatePilotStatus(selectedPilot.id, 'active')}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 transition"
                    >
                      Activate Account
                    </button>
                  )}
                  {selectedPilot.status === 'active' && (
                    <span className="flex items-center gap-1 text-green-600 text-sm font-bold">
                      <CheckCircle2 size={16} /> Fully Active
                    </span>
                  )}
                </div>
              </div>
              
              <div className="p-6 space-y-6">
                <div className="inline-flex items-center gap-2 bg-gray-100 p-1 rounded-xl">
                  <button
                    onClick={() => setActiveTab('overview')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                      activeTab === 'overview'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Overview
                  </button>
                  <button
                    onClick={() => setActiveTab('live-feed')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                      activeTab === 'live-feed'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Live Feed
                  </button>
                  <button
                    onClick={() => setActiveTab('appfolio')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg transition ${
                      activeTab === 'appfolio'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    AppFolio
                  </button>
                </div>

                {activeTab === 'overview' ? (
                  <div className="space-y-8">
                    {/* Checklist Section */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-gray-700 flex items-center gap-2 uppercase tracking-tight">
                        Onboarding Checklist
                      </h4>
                      <div className="bg-gray-50 rounded-xl p-4 space-y-3">
                        {checklist.map((item) => (
                          <div
                            key={item.id}
                            onClick={() => toggleChecklistItem(item)}
                            className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg cursor-pointer hover:border-blue-300 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              {item.status === 'completed' ? (
                                <CheckCircle2 size={20} className="text-green-500" />
                              ) : (
                                <Circle size={20} className="text-gray-300" />
                              )}
                              <span className={`text-sm ${item.status === 'completed' ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
                                {item.step_name}
                              </span>
                            </div>
                            {item.completed_at && (
                              <span className="text-[10px] text-gray-400">
                                Done: {new Date(item.completed_at).toLocaleDateString()}
                              </span>
                            )}
                            {item.step_name === 'Setup Fee Paid' && item.status === 'completed' && (
                              <div className="flex items-center gap-1 px-2 py-0.5 bg-green-50 text-green-700 rounded text-[10px] font-bold">
                                <DollarSign size={10} /> $1,500
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Info Cards */}
                    <div className="grid grid-cols-3 gap-4">
                      <div className="p-4 border border-gray-100 rounded-xl bg-gray-50/50">
                        <p className="text-[10px] text-gray-400 uppercase font-bold mb-1">Pilot Period</p>
                        <div className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                          <span>{new Date(selectedPilot.start_date).toLocaleDateString()}</span>
                          <ArrowRight size={14} className="text-gray-400" />
                          <span>{new Date(selectedPilot.end_date).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="p-4 border border-gray-100 rounded-xl bg-gray-50/50">
                        <p className="text-[10px] text-gray-400 uppercase font-bold mb-1">Setup Fee</p>
                        <div className="flex items-center gap-1 text-sm font-bold text-gray-900">
                          <DollarSign size={14} className="text-green-600" />
                          {selectedPilot.setup_fee?.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-4 border border-gray-100 rounded-xl bg-gray-50/50">
                        <p className="text-[10px] text-gray-400 uppercase font-bold mb-1">Conversion Status</p>
                        <div className="flex items-center gap-2 text-sm font-semibold text-blue-600 uppercase tracking-wide">
                          {selectedPilot.conversion_status?.replace('_', ' ')}
                        </div>
                      </div>
                    </div>

                    {/* Success Report Link */}
                    <Link
                      to={`/admin/pilots/${selectedPilot.id}/report`}
                      className="bg-blue-600 rounded-xl p-4 text-white flex items-center justify-between shadow-lg shadow-blue-200 group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center group-hover:scale-110 transition">
                          <BarChart3 size={20} />
                        </div>
                        <div>
                          <p className="font-bold">Pilot Success Report</p>
                          <p className="text-xs text-blue-100">Click to view ROI metrics and conversion data</p>
                        </div>
                      </div>
                      <div className="bg-white text-blue-600 p-2 rounded-lg group-hover:translate-x-1 transition">
                        <ChevronRight size={20} />
                      </div>
                    </Link>
                  </div>
                ) : activeTab === 'live-feed' ? (
                  <MaintenanceFeed companyId={selectedPilot.company_id} />
                ) : (
                  <AppFolioImportPanel companyId={selectedPilot.company_id} />
                )}
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] border-2 border-dashed border-gray-200 rounded-3xl flex flex-col items-center justify-center text-gray-400 space-y-4">
              <AlertCircle size={48} className="opacity-20" />
              <p>Select a pilot from the list to view and manage</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
