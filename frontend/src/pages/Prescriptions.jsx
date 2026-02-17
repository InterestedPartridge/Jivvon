import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Plus, Filter, ArrowUpDown, Eye, Download, Search, Upload as UploadIcon, X } from 'lucide-react';
import { formatDateIST } from '../utils/dateUtils';

export default function Prescriptions() {
  const { theme } = useTheme();
  const { patient } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    doctorName: '',
    clinicName: '',
    visitDate: '',
    file: null
  });

  // Colors - JIVVON Blue theme (matching other pages)
  const cardBg = '#ffffff';
  const textColor = '#1e293b';
  const subtextColor = '#64748b';
  const accentColor = '#0B39A8'; // JIVVON Blue
  const borderColor = '#e2e8f0';
  const errorColor = '#ef4444';

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!patient?.id) {
      alert('Patient profile not loaded');
      return;
    }

    if (!formData.file) {
      alert('Please upload a prescription file');
      return;
    }

    const uploadData = new FormData();
    uploadData.append('file', formData.file);
    uploadData.append('patientId', patient.id);
    uploadData.append('doctorName', formData.doctorName);
    uploadData.append('clinicName', formData.clinicName);
    uploadData.append('visitDate', formData.visitDate);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8080/api/v1/patients/prescriptions/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: uploadData
      });

      if (response.ok) {
        alert('Prescription uploaded successfully!');
        setShowAddModal(false);
        setFormData({ doctorName: '', clinicName: '', visitDate: '', file: null });
        fetchPrescriptions();
      } else {
        alert('Failed to upload prescription');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload prescription');
    }
  };

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  const fetchPrescriptions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:8080/api/v1/patients/prescriptions/getAll', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setPrescriptions(data);
      } else {
        setPrescriptions([]);
      }
    } catch (error) {
      console.error('Failed to load prescriptions:', error);
      setPrescriptions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (prescriptionId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8080/api/v1/patients/prescriptions/${prescriptionId}/view`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const newWindow = window.open(url, '_blank');
        
        // Clean up the URL after a delay to ensure the window has loaded
        if (newWindow) {
          newWindow.onload = () => {
            setTimeout(() => window.URL.revokeObjectURL(url), 1000);
          };
        } else {
          // If popup was blocked, revoke after a longer delay
          setTimeout(() => window.URL.revokeObjectURL(url), 5000);
        }
      } else {
        alert('Failed to view prescription');
      }
    } catch (error) {
      console.error('View error:', error);
      alert('Failed to view prescription');
    }
  };

  const handleDownload = async (prescriptionId, fileName) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8080/api/v1/patients/prescriptions/${prescriptionId}/download`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName || 'prescription.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } else {
        alert('Failed to download prescription');
      }
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download prescription');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 rounded-full animate-spin" 
             style={{ borderColor: accentColor, borderTopColor: 'transparent' }}></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: textColor }}>
          Prescriptions
        </h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-medium transition-all hover:opacity-90"
          style={{ backgroundColor: accentColor }}
        >
          <Plus className="w-5 h-5" />
          Add New Prescription
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center justify-end gap-4">
        <button 
          className="flex items-center gap-2 text-sm"
          style={{ color: subtextColor }}
        >
          <Filter className="w-4 h-4" />
          Filter
        </button>
        <button 
          className="flex items-center gap-2 text-sm"
          style={{ color: subtextColor }}
        >
          <ArrowUpDown className="w-4 h-4" />
          Sort by Date
        </button>
      </div>

      {/* Prescription Cards */}
      <div className="space-y-4">
        {prescriptions.map((rx) => (
          <div 
            key={rx.id}
            className="rounded-2xl p-6 border"
            style={{ backgroundColor: cardBg, borderColor }}
          >
            <div className="flex items-start justify-between">
              {/* Left side - Prescription info */}
              <div>
                <h3 className="text-lg font-bold" style={{ color: textColor }}>
                  {rx.prescriptionName || rx.fileName || 'Prescription'}
                </h3>
                <p className="mt-1" style={{ color: subtextColor }}>
                  {rx.clinicName} • Dr. {rx.doctorName}
                </p>
              </div>

              {/* Right side - Date and actions */}
              <div className="text-right">
                <p className="text-sm" style={{ color: subtextColor }}>
                  Visit Date: <span style={{ color: textColor }}>
                    {formatDateIST(rx.visitDate)}
                  </span>
                </p>

                {/* Action buttons */}
                <div className="flex items-center gap-2 mt-4 justify-end">
                  <button 
                    onClick={() => handleView(rx.id)}
                    className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all hover:opacity-80"
                    style={{ 
                      borderColor: accentColor,
                      color: accentColor,
                      backgroundColor: 'transparent'
                    }}
                  >
                    <Eye className="w-4 h-4" />
                    View
                  </button>
                  <button 
                    onClick={() => handleDownload(rx.id, rx.fileName)}
                    className="flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all hover:opacity-80"
                    style={{ 
                      borderColor: accentColor,
                      color: accentColor,
                      backgroundColor: 'transparent'
                    }}
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {prescriptions.length === 0 && (
        <div className="text-center py-12">
          <p style={{ color: subtextColor }}>No prescriptions found</p>
        </div>
      )}

      {/* Add Prescription Modal */}
      {showAddModal && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowAddModal(false)}
          onKeyDown={(e) => e.key === 'Escape' && setShowAddModal(false)}
          tabIndex={-1}
          ref={(el) => el?.focus()}
        >
          <div 
            className="w-full max-w-2xl rounded-2xl p-6"
            style={{ backgroundColor: cardBg }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-bold" style={{ color: textColor }}>
                Add New Prescription
              </h2>
              <button onClick={() => setShowAddModal(false)} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                <X className="w-5 h-5" style={{ color: subtextColor }} />
              </button>
            </div>
            <p className="text-sm mb-5" style={{ color: subtextColor }}>Upload and save your prescription details.</p>
            
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: subtextColor }}>
                    Doctor Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Dr. Smith"
                    value={formData.doctorName}
                    onChange={(e) => setFormData({...formData, doctorName: e.target.value})}
                    required
                    className="w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2"
                    style={{ 
                      backgroundColor: '#ffffff',
                      borderColor,
                      color: textColor,
                      '--tw-ring-color': accentColor
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: subtextColor }}>
                    Clinic/Hospital Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., City Hospital"
                    value={formData.clinicName}
                    onChange={(e) => setFormData({...formData, clinicName: e.target.value})}
                    required
                    className="w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2"
                    style={{ 
                      backgroundColor: '#ffffff',
                      borderColor,
                      color: textColor,
                      '--tw-ring-color': accentColor
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: subtextColor }}>
                    Visit Date
                  </label>
                  <input
                    type="date"
                    value={formData.visitDate}
                    onChange={(e) => setFormData({...formData, visitDate: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2"
                    style={{ 
                      backgroundColor: '#ffffff',
                      borderColor,
                      color: textColor,
                      '--tw-ring-color': accentColor
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: subtextColor }}>
                  Upload Prescription File
                </label>
                <label 
                  className="border-2 border-dashed rounded-xl p-6 block text-center cursor-pointer hover:opacity-80"
                  style={{ borderColor }}
                >
                  <input 
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setFormData({...formData, file: e.target.files[0]})}
                    className="hidden"
                  />
                  <UploadIcon className="w-8 h-8 mx-auto mb-2" style={{ color: subtextColor }} />
                  <p style={{ color: subtextColor }}>
                    {formData.file ? formData.file.name : 'Click to upload prescription'}
                  </p>
                  <p className="text-xs mt-1" style={{ color: subtextColor }}>
                    PDF, JPG, PNG (max 10MB)
                  </p>
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-3 rounded-xl font-medium border"
                  style={{ borderColor, color: textColor }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl font-medium text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  Add Prescription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
