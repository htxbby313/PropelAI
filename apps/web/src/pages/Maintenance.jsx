import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Wrench, CheckCircle, Clock } from 'lucide-react';

const API_URL = '/api';

function Maintenance() {
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    fetchRequests();
    const interval = setInterval(fetchRequests, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchRequests = async () => {
    const res = await axios.get(`${API_URL}/maintenance`);
    setRequests(res.data);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Wrench size={24} /> Maintenance Tickets
        </h2>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="p-4 text-xs font-bold text-gray-500 uppercase">Property</th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase">Tenant</th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase">Issue</th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase">Priority</th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase">Status</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-gray-400">No active tickets.</td>
              </tr>
            ) : (
              requests.map(r => (
                <tr key={r.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="p-4 font-medium">{r.property_name}</td>
                  <td className="p-4">{r.tenant_name}</td>
                  <td className="p-4 text-sm text-gray-600">{r.issue}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${
                      r.priority === 'urgent' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'
                    }`}>
                      {r.priority}
                    </span>
                  </td>
                  <td className="p-4 flex items-center gap-2">
                    {r.status === 'open' ? (
                      <span className="flex items-center gap-1 text-orange-500 text-xs font-bold">
                        <Clock size={14} /> Open
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-green-500 text-xs font-bold">
                        <CheckCircle size={14} /> Resolved
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Maintenance;
