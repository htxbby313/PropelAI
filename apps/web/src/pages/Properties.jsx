import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Home, Plus, Trash2 } from 'lucide-react';

const API_URL = '/api';

function Properties() {
  const [properties, setProperties] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newProp, setNewProp] = useState({ name: '', address: '', description: '', units: 1 });

  useEffect(() => {
    fetchProperties();
  }, []);

  const fetchProperties = async () => {
    const res = await axios.get(`${API_URL}/properties`);
    setProperties(res.data);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    await axios.post(`${API_URL}/properties`, newProp);
    setNewProp({ name: '', address: '', description: '', units: 1 });
    setShowAdd(false);
    fetchProperties();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Home size={24} /> My Properties
        </h2>
        <button 
          onClick={() => setShowAdd(!showAdd)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus size={20} /> Add Property
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input 
              placeholder="Property Name" 
              className="border p-2 rounded"
              value={newProp.name}
              onChange={e => setNewProp({...newProp, name: e.target.value})}
              required
            />
            <input 
              placeholder="Address" 
              className="border p-2 rounded"
              value={newProp.address}
              onChange={e => setNewProp({...newProp, address: e.target.value})}
            />
            <input 
              type="number" 
              placeholder="Units" 
              className="border p-2 rounded"
              value={newProp.units}
              onChange={e => setNewProp({...newProp, units: parseInt(e.target.value)})}
            />
          </div>
          <textarea 
            placeholder="Description (used for AI knowledge)" 
            className="w-full border p-2 rounded h-24"
            value={newProp.description}
            onChange={e => setNewProp({...newProp, description: e.target.value})}
          />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded-lg">Save Property</button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {properties.map(p => (
          <div key={p.id} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="font-bold text-lg mb-1">{p.name}</h3>
            <p className="text-gray-500 text-sm mb-4">{p.address}</p>
            <div className="text-sm text-gray-600 line-clamp-3 mb-4">{p.description}</div>
            <div className="flex justify-between items-center text-xs text-gray-400">
              <span>{p.units} Units</span>
              <button className="text-red-400 hover:text-red-600"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Properties;
