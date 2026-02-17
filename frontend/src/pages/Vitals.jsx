import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { vitalsAPI } from '../services/api';
import { Activity, Heart, Droplet, Weight, Thermometer, Wind, Plus, Trash2, X } from 'lucide-react';
import { formatDateTimeIST } from '../utils/dateUtils';
import useUrlState from '../hooks/useUrlState';

export default function Vitals() {
  const { theme } = useTheme();
  const { patient } = useAuth();
  const [vitals, setVitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedType, setSelectedType] = useUrlState('type', 'BLOOD_PRESSURE');

  const isDark = theme === 'dark';
  const bgColor = isDark ? '#1A202C' : '#FFFFFF';
  const textColor = isDark ? '#ffffff' : '#111827';
  const subtextColor = isDark ? '#94a3b8' : '#64748B';
  const borderColor = isDark ? '#334155' : '#F1F5F9';
  const accentColor = '#0B39A8';

  const vitalTypes = [
    { value: 'BLOOD_PRESSURE', label: 'Blood Pressure', icon: Heart, unit: 'mmHg', placeholder: '120/80' },
    { value: 'BLOOD_SUGAR', label: 'Blood Sugar', icon: Droplet, unit: 'mg/dL', placeholder: '100' },
    { value: 'HEART_RATE', label: 'Heart Rate', icon: Activity, unit: 'BPM', placeholder: '72' },
    { value: 'WEIGHT', label: 'Weight', icon: Weight, unit: 'kg', placeholder: '70' },
    { value: 'TEMPERATURE', label: 'Temperature', icon: Thermometer, unit: '°C', placeholder: '37' },
    { value: 'OXYGEN_SATURATION', label: 'Oxygen Saturation', icon: Wind, unit: '%', placeholder: '98' },
  ];

  useEffect(() => {
    loadVitals();
  }, []);

  const loadVitals = async () => {
    try {
      setLoading(true);
      const response = await vitalsAPI.list();
      setVitals(response.data);
    } catch (error) {
      console.error('Failed to load vitals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddVital = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const selectedVitalType = vitalTypes.find(v => v.value === selectedType);
    
    // Build value based on vital type
    let value;
    if (selectedType === 'BLOOD_PRESSURE') {
      const systolic = formData.get('systolic');
      const diastolic = formData.get('diastolic');
      value = `${systolic}/${diastolic}`;
    } else {
      value = formData.get('value');
    }
    
    try {
      // Format: 2026-01-29T14:30:00 (local time, without Z or milliseconds)
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const recordedAt = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      
      await vitalsAPI.add({
        vitalType: selectedType,
        value,
        unit: selectedVitalType.unit,
        recordedAt,
        notes: formData.get('notes') || null,
      });
      setShowAddModal(false);
      loadVitals();
      e.target.reset();
    } catch (error) {
      console.error('Failed to add vital:', error);
      alert('Failed to add vital sign');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this vital sign?')) return;
    try {
      await vitalsAPI.delete(id);
      loadVitals();
    } catch (error) {
      console.error('Failed to delete vital:', error);
    }
  };

  const getVitalIcon = (type) => {
    const vitalType = vitalTypes.find(v => v.value === type);
    return vitalType ? vitalType.icon : Activity;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: accentColor, borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: textColor }}>My Vitals</h1>
          <p className="text-sm mt-1" style={{ color: subtextColor }}>Track your health measurements</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white transition-transform hover:scale-105"
          style={{ backgroundColor: accentColor }}
        >
          <Plus className="w-4 h-4" />
          Add Vital
        </button>
      </div>

      {/* Latest Vitals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {vitalTypes.map((type) => {
          const Icon = type.icon;
          const latest = vitals.find(v => v.vitalType === type.value);
          return (
            <div key={type.value} className="p-4 rounded-2xl border" style={{ backgroundColor: bgColor, borderColor }}>
              <div className="flex items-center gap-3 mb-3">
                <div className="size-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${accentColor}15`, color: accentColor }}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: subtextColor }}>{type.label}</p>
                  {latest ? (
                    <p className="text-xl font-bold" style={{ color: textColor }}>{latest.value} <span className="text-sm font-normal" style={{ color: subtextColor }}>{type.unit}</span></p>
                  ) : (
                    <p className="text-sm" style={{ color: subtextColor }}>No data</p>
                  )}
                </div>
              </div>
              {latest && (
                <p className="text-xs" style={{ color: subtextColor }}>
                  {formatDateTimeIST(latest.recordedAt)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Vitals History */}
      <div className="p-6 rounded-2xl border" style={{ backgroundColor: bgColor, borderColor }}>
        <h2 className="text-lg font-bold mb-4" style={{ color: textColor }}>Recent Readings</h2>
        <div className="space-y-3">
          {vitals.length === 0 ? (
            <p className="text-center py-8" style={{ color: subtextColor }}>No vitals recorded yet</p>
          ) : (
            vitals.slice(0, 20).map((vital) => {
              const Icon = getVitalIcon(vital.vitalType);
              const vitalType = vitalTypes.find(v => v.value === vital.vitalType);
              return (
                <div key={vital.id} className="flex items-center justify-between p-3 rounded-xl border" style={{ borderColor }}>
                  <div className="flex items-center gap-3">
                    <div className="size-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${accentColor}10`, color: accentColor }}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-semibold" style={{ color: textColor }}>{vitalType?.label}</p>
                      <p className="text-sm" style={{ color: subtextColor }}>
                        {formatDateTimeIST(vital.recordedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-lg font-bold" style={{ color: textColor }}>{vital.value}</p>
                      <p className="text-xs" style={{ color: subtextColor }}>{vital.unit}</p>
                    </div>
                    <button onClick={() => handleDelete(vital.id)} className="p-2 rounded-lg hover:bg-red-50 transition-colors">
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add Vital Modal */}
      {showAddModal && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowAddModal(false)}
          onKeyDown={(e) => e.key === 'Escape' && setShowAddModal(false)}
          tabIndex={-1}
          ref={(el) => el?.focus()}
        >
          <div className="w-full max-w-lg p-6 rounded-2xl" style={{ backgroundColor: bgColor }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold" style={{ color: textColor }}>Add Vital Sign</h2>
              <button onClick={() => setShowAddModal(false)} className="p-2 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5" style={{ color: subtextColor }} />
              </button>
            </div>
            <form onSubmit={handleAddVital} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Vital Type</label>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border"
                  style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                >
                  {vitalTypes.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>
                  Value ({vitalTypes.find(v => v.value === selectedType)?.unit})
                </label>
                {selectedType === 'BLOOD_PRESSURE' ? (
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <input
                        type="number"
                        name="systolic"
                        required
                        min="60"
                        max="200"
                        placeholder="Systolic"
                        className="w-full px-4 py-2 rounded-xl border"
                        style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                      />
                      <p className="text-xs mt-1" style={{ color: subtextColor }}>Systolic (60-200)</p>
                    </div>
                    <div className="flex items-center text-2xl font-bold" style={{ color: subtextColor }}>/</div>
                    <div className="flex-1">
                      <input
                        type="number"
                        name="diastolic"
                        required
                        min="40"
                        max="130"
                        placeholder="Diastolic"
                        className="w-full px-4 py-2 rounded-xl border"
                        style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                      />
                      <p className="text-xs mt-1" style={{ color: subtextColor }}>Diastolic (40-130)</p>
                    </div>
                  </div>
                ) : selectedType === 'BLOOD_SUGAR' ? (
                  <>
                    <input
                      type="number"
                      name="value"
                      required
                      min="50"
                      max="500"
                      step="1"
                      placeholder="100"
                      className="w-full px-4 py-2 rounded-xl border"
                      style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                    />
                    <p className="text-xs mt-1" style={{ color: subtextColor }}>Range: 50-500 mg/dL</p>
                  </>
                ) : selectedType === 'HEART_RATE' ? (
                  <>
                    <input
                      type="number"
                      name="value"
                      required
                      min="40"
                      max="200"
                      step="1"
                      placeholder="72"
                      className="w-full px-4 py-2 rounded-xl border"
                      style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                    />
                    <p className="text-xs mt-1" style={{ color: subtextColor }}>Range: 40-200 BPM</p>
                  </>
                ) : selectedType === 'WEIGHT' ? (
                  <>
                    <input
                      type="number"
                      name="value"
                      required
                      min="20"
                      max="300"
                      step="0.1"
                      placeholder="70"
                      className="w-full px-4 py-2 rounded-xl border"
                      style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                    />
                    <p className="text-xs mt-1" style={{ color: subtextColor }}>Range: 20-300 kg</p>
                  </>
                ) : selectedType === 'TEMPERATURE' ? (
                  <>
                    <input
                      type="number"
                      name="value"
                      required
                      min="35"
                      max="42"
                      step="0.1"
                      placeholder="37.0"
                      className="w-full px-4 py-2 rounded-xl border"
                      style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                    />
                    <p className="text-xs mt-1" style={{ color: subtextColor }}>Range: 35-42 °C</p>
                  </>
                ) : selectedType === 'OXYGEN_SATURATION' ? (
                  <>
                    <input
                      type="number"
                      name="value"
                      required
                      min="70"
                      max="100"
                      step="1"
                      placeholder="98"
                      className="w-full px-4 py-2 rounded-xl border"
                      style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                    />
                    <p className="text-xs mt-1" style={{ color: subtextColor }}>Range: 70-100%</p>
                  </>
                ) : (
                  <input
                    type="text"
                    name="value"
                    required
                    placeholder={vitalTypes.find(v => v.value === selectedType)?.placeholder}
                    className="w-full px-4 py-2 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Notes (Optional)</label>
                <textarea
                  name="notes"
                  rows="3"
                  className="w-full px-4 py-2 rounded-xl border resize-none"
                  style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  placeholder="Any additional notes..."
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl font-semibold border"
                  style={{ borderColor, color: textColor }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-xl font-semibold text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  Add Vital
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
