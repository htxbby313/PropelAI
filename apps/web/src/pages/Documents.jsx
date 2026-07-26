import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FileText, Upload, CheckCircle2, Loader2, Info } from 'lucide-react';

const API_URL = '/api';

function Documents() {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchDocs();
    const interval = setInterval(fetchDocs, 3000);
    return () => clearInterval(interval);
  }, []);

  const fetchDocs = async () => {
    const res = await axios.get(`${API_URL}/documents`);
    setDocuments(res.data);
  };

  const uploadMock = async () => {
    setUploading(true);
    const names = ['Lease_Agreement_Unit_402.pdf', 'Notice_to_Vacate_Smith.docx', 'Maintenance_Invoice_March.pdf'];
    const types = ['Lease', 'Notice', 'Invoice'];
    const idx = Math.floor(Math.random() * names.length);
    
    await axios.post(`${API_URL}/documents`, { name: names[idx], type: types[idx] });
    setUploading(false);
    fetchDocs();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <FileText size={24} /> Document Processing
        </h2>
        <button 
          onClick={uploadMock}
          disabled={uploading}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition disabled:opacity-50"
        >
          {uploading ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />} 
          Upload Lease/Notice
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {documents.length === 0 ? (
          <div className="p-12 text-center text-gray-400 bg-white rounded-xl border border-dashed border-gray-200">
            No documents uploaded. AI is ready to review your leases.
          </div>
        ) : (
          documents.map(doc => (
            <div key={doc.id} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
                  <FileText size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{doc.name}</h3>
                  <p className="text-xs text-gray-500 uppercase font-semibold">{doc.type}</p>
                </div>
              </div>

              <div className="flex-1 max-w-md">
                {doc.status === 'processing' ? (
                  <div className="flex items-center gap-2 text-blue-600 text-sm font-medium">
                    <Loader2 className="animate-spin" size={16} /> AI Reviewing document...
                  </div>
                ) : (
                  <div className="flex items-start gap-2 bg-gray-50 p-3 rounded-lg text-xs text-gray-600">
                    <Info size={16} className="text-blue-500 shrink-0" />
                    <p>{doc.summary}</p>
                  </div>
                )}
              </div>

              <div>
                {doc.status === 'completed' && (
                  <span className="flex items-center gap-1 text-green-600 text-xs font-bold uppercase tracking-wider">
                    <CheckCircle2 size={16} /> Verified
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Documents;
