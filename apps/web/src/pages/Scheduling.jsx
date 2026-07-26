import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, User, Clock, MapPin, Plus } from 'lucide-react';

const API_URL = '/api';

function Scheduling() {
  const [appointments, setAppointments] = useState([]);
  const [properties, setProperties] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newApp, setNewApp] = useState({ property_id: '', prospect_name: '', time: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [appsRes, propsRes] = await Promise.all([
      axios.get(`${API_URL}/appointments`),
      axios.get(`${API_URL}/properties`)
    ]);
    setAppointments(appsRes.data);
    setProperties(propsRes.data);
    if (propsRes.data.length > 0) {
      setNewApp(prev => ({ ...prev, property_id: propsRes.data[0].id }));
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    await axios.post(`${API_URL}/appointments`, newApp);
    setShowAdd(false);
    fetchData();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Calendar size={24} /> Showing Schedule
        </h2>
        <button 
          onClick={() => setShowAdd(!showAdd)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus size={20} /> Schedule Viewing
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4 max-w-xl">
          <div className="grid grid-cols-1 gap-4">
            <select 
              className="border p-2 rounded"
              value={newApp.property_id}
              onChange={e => setNewApp({...newApp, property_id: e.target.value})}
            >
              {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input 
              placeholder="Prospect Name" 
              className="border p-2 rounded"
              value={newApp.prospect_name}
              onChange={e => setNewApp({...newApp, prospect_name: e.target.value})}
              required
            />
            <input 
              type="datetime-local" 
              className="border p-2 rounded"
              value={newApp.time}
              onChange={e => setNewApp({...newApp, time: e.target.value})}
              required
            />
          </div>
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-lg">Confirm AI Booking</button>
        </form>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 border-collapse">
          {appointments.length === 0 ? (
            <div className="p-12 text-center text-gray-400 col-span-3">No viewings scheduled.</div>
          ) : (
            appointments.map(app => (
              <div key={app.id} className="p-6 border border-gray-50 hover:bg-gray-50 transition">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-blue-50 text-blue-600 p-2 rounded-lg">
                    <Calendar size={20} />
                  </div>
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full uppercase">
                    {app.status}
                  </span>
                </div>
                <h3 className="font-bold text-lg mb-1 flex items-center gap-2"><User size={16} /> {app.prospect_name}</h3>
                <p className="text-sm text-gray-500 mb-2 flex items-center gap-2"><MapPin size={14} /> {app.property_name}</p>
                <p className="text-xs text-blue-600 font-bold flex items-center gap-2 mt-4">
                  <Clock size={14} /> {new Date(app.time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Scheduling;
