import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { appointmentsAPI } from '../services/api';
import { format, parseISO } from 'date-fns';
import { X, AlertCircle } from 'lucide-react';

// Material Symbols icon helper
const Icon = ({ name, className = '', style = {} }) => (
  <span className={`material-symbols-outlined ${className}`} style={style}>{name}</span>
);

export default function Appointments() {
  const { theme } = useTheme();
  const { patient } = useAuth();
  const toast = useToast();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' | 'past' | 'all'
  const [formError, setFormError] = useState('');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [sortBy, setSortBy] = useState('date'); // 'date' | 'doctor' | 'specialty'

  const isDark = theme === 'dark';
  const bgColor = isDark ? '#1A202C' : '#FFFFFF';
  const mainBg = isDark ? '#0f172a' : '#f8fafc';
  const textColor = isDark ? '#ffffff' : '#001F5C';
  const subtextColor = isDark ? '#94a3b8' : '#64748B';
  const borderColor = isDark ? '#334155' : '#E2E8F0';
  const accentColor = '#0038A8';
  const royalBlue = '#0047AB';

  const specialties = [
    'General Physician', 'Cardiology', 'Dermatology', 'ENT (Ear, Nose, Throat)',
    'Gastroenterology', 'Neurology', 'Ophthalmology', 'Orthopedics',
    'Pediatrics', 'Psychiatry', 'Urology', 'Other',
  ];

  useEffect(() => {
    loadAppointments();
  }, [activeTab]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showFilterMenu && !event.target.closest('.filter-dropdown-container')) {
        setShowFilterMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showFilterMenu]);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      let response;
      if (activeTab === 'upcoming') {
        response = await appointmentsAPI.getUpcoming();
      } else if (activeTab === 'past') {
        response = await appointmentsAPI.getPast();
      } else {
        response = await appointmentsAPI.list();
      }
      setAppointments(response.data);
    } catch (error) {
      console.error('Failed to load appointments:', error);
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  const handleAddAppointment = async (e) => {
    e.preventDefault();
    setFormError('');
    const formData = new FormData(e.target);
    
    const doctorName = formData.get('doctorName');
    if (!doctorName || !doctorName.trim()) {
      setFormError('Doctor name is required');
      toast.error('Doctor name is required');
      return;
    }
    
    const dateTimeValue = formData.get('appointmentDate');
    if (!dateTimeValue) {
      setFormError('Date and time is required');
      toast.error('Please select a date and time');
      return;
    }
    
    const selectedDate = new Date(dateTimeValue);
    const now = new Date();
    if (selectedDate < now) {
      setFormError('Cannot schedule an appointment in the past');
      toast.error('Cannot schedule an appointment in the past');
      return;
    }
    
    try {
      const appointmentDate = `${dateTimeValue}:00`;
      
      await appointmentsAPI.create({
        doctorName: formData.get('doctorName'),
        clinicName: formData.get('clinicName'),
        specialty: formData.get('specialty'),
        appointmentDate,
        durationMinutes: parseInt(formData.get('duration')) || 30,
        reason: formData.get('reason'),
        notes: formData.get('notes'),
        reminderEnabled: true,
      });
      setShowAddModal(false);
      loadAppointments();
      e.target.reset();
      toast.success('Appointment scheduled successfully!');
    } catch (error) {
      console.error('Failed to add appointment:', error);
      const errorMsg = error.response?.data?.message || 'Failed to schedule appointment';
      setFormError(errorMsg);
      toast.error(errorMsg);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    
    try {
      await appointmentsAPI.cancel(id);
      loadAppointments();
      toast.success('Appointment cancelled');
    } catch (error) {
      console.error('Failed to cancel appointment:', error);
      toast.error('Failed to cancel appointment');
    }
  };

  // Date formatting helpers
  const formatDate = (dateStr) => {
    try {
      const date = parseISO(dateStr);
      return {
        month: format(date, 'MMM').toUpperCase(),
        day: format(date, 'd')
      };
    } catch {
      return { month: 'N/A', day: '?' };
    }
  };

  const formatTime = (dateStr) => {
    try {
      return format(parseISO(dateStr), 'h:mm a');
    } catch {
      return 'N/A';
    }
  };

  // Statistics
  const totalAppointments = appointments.length;
  const completedAppointments = appointments.filter(a => a.status === 'COMPLETED').length;
  const upcomingAppointments = appointments.filter(a => a.status === 'SCHEDULED').length;
  const requiresAction = appointments.filter(a => a.status === 'RESCHEDULED').length;
  const consultationHours = appointments.reduce((sum, a) => sum + (a.durationMinutes || 30), 0) / 60;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: accentColor, borderTopColor: 'transparent' }} />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6" style={{ backgroundColor: mainBg, minHeight: '100vh' }}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: textColor }}>Appointments</h1>
            <p className="text-sm mt-1" style={{ color: subtextColor }}>Schedule and manage your healthcare visits</p>
          </div>
        </div>

        {/* Main Layout - 2 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Appointments List (2/3 width) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tabs & Filter */}
            <div className="flex items-center justify-between">
              <div className="flex p-1 rounded-xl shadow-sm" style={{ backgroundColor: bgColor, border: `1px solid ${borderColor}` }}>
                {[
                  { key: 'upcoming', label: 'Upcoming' },
                  { key: 'past', label: 'Past' },
                  { key: 'all', label: 'All' }
                ].map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className="px-6 py-2 rounded-lg font-semibold transition-all text-sm"
                    style={{
                      backgroundColor: activeTab === tab.key ? accentColor : 'transparent',
                      color: activeTab === tab.key ? '#ffffff' : subtextColor,
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="relative filter-dropdown-container">
                <button 
                  onClick={() => setShowFilterMenu(!showFilterMenu)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl shadow-sm text-sm font-semibold"
                  style={{ backgroundColor: bgColor, color: subtextColor }}
                >
                  <Icon name="filter_list" className="text-lg" style={{ color: accentColor }} />
                  Filter
                </button>
                {showFilterMenu && (
                  <div 
                    className="absolute right-0 mt-2 w-48 rounded-xl shadow-lg z-50 py-2"
                    style={{ backgroundColor: bgColor, border: `1px solid ${borderColor}` }}
                  >
                    <div className="px-3 py-2 text-xs font-bold uppercase" style={{ color: subtextColor }}>Sort By</div>
                    {[
                      { value: 'date', label: 'Date', icon: 'calendar_today' },
                      { value: 'doctor', label: 'Doctor Name', icon: 'person' },
                      { value: 'specialty', label: 'Specialty', icon: 'medical_services' }
                    ].map(option => (
                      <button
                        key={option.value}
                        onClick={() => { setSortBy(option.value); setShowFilterMenu(false); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-slate-50 transition-colors"
                        style={{ color: sortBy === option.value ? accentColor : textColor }}
                      >
                        <Icon name={option.icon} className="text-lg" style={{ color: sortBy === option.value ? accentColor : subtextColor }} />
                        <span className={sortBy === option.value ? 'font-semibold' : ''}>{option.label}</span>
                        {sortBy === option.value && <Icon name="check" className="text-lg ml-auto" style={{ color: accentColor }} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Appointments List */}
            <div className="space-y-4">
              {appointments.length === 0 ? (
                <div className="text-center py-16 px-6 rounded-[28px]" style={{ backgroundColor: bgColor, border: `1px solid ${borderColor}` }}>
                  <Icon name="event" className="text-5xl mb-3" style={{ color: subtextColor }} />
                  <p className="font-semibold text-lg mb-1" style={{ color: textColor }}>No appointments found</p>
                  <p className="text-sm" style={{ color: subtextColor }}>Schedule your first appointment to get started</p>
                </div>
              ) : (
                [...appointments].sort((a, b) => {
                  if (sortBy === 'date') {
                    return new Date(a.appointmentDate) - new Date(b.appointmentDate);
                  } else if (sortBy === 'doctor') {
                    return (a.doctorName || '').localeCompare(b.doctorName || '');
                  } else if (sortBy === 'specialty') {
                    return (a.specialty || '').localeCompare(b.specialty || '');
                  }
                  return 0;
                }).map(apt => {
                  const { month, day } = formatDate(apt.appointmentDate);
                  const time = formatTime(apt.appointmentDate);
                  
                  return (
                    <div
                      key={apt.id}
                      className="flex items-start gap-4 p-5 rounded-[28px] shadow-sm border transition-shadow hover:shadow-md"
                      style={{ backgroundColor: bgColor, borderColor }}
                    >
                      {/* Date Block */}
                      <div
                        className="flex flex-col items-center justify-center w-16 h-20 rounded-2xl flex-shrink-0"
                        style={{ backgroundColor: '#EFF6FF' }}
                      >
                        <span className="text-xs font-bold" style={{ color: accentColor }}>{month}</span>
                        <span className="text-2xl font-bold" style={{ color: accentColor }}>{day}</span>
                      </div>

                      {/* Appointment Details */}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold mb-1" style={{ color: textColor }}>
                          {apt.doctorName}
                        </h3>
                        {apt.specialty && (
                          <p className="text-sm mb-2" style={{ color: subtextColor }}>{apt.specialty}</p>
                        )}
                        
                        {/* Metadata */}
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm" style={{ color: subtextColor }}>
                          {apt.clinicName && (
                            <div className="flex items-center gap-1">
                              <Icon name="person" className="text-lg" style={{ color: '#60A5FA' }} />
                              <span>{apt.clinicName}</span>
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <Icon name="schedule" className="text-lg" style={{ color: '#60A5FA' }} />
                            <span>{time}</span>
                          </div>
                          {apt.durationMinutes && (
                            <div className="flex items-center gap-1">
                              <Icon name="hourglass_empty" className="text-lg" style={{ color: '#60A5FA' }} />
                              <span>{apt.durationMinutes} min</span>
                            </div>
                          )}
                        </div>

                        {apt.reason && (
                          <p className="text-sm mt-2 p-2 rounded-lg" style={{ backgroundColor: '#F8FAFC', color: textColor }}>
                            <strong>Reason:</strong> {apt.reason}
                          </p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {apt.status === 'SCHEDULED' && (
                          <>
                            <button
                              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all hover:bg-[var(--primary)] hover:text-white"
                              style={{ backgroundColor: '#EFF6FF', color: accentColor }}
                            >
                              <Icon name="event_repeat" className="text-lg" />
                              <span>Reschedule</span>
                            </button>
                            <button
                              onClick={() => handleDelete(apt.id)}
                              className="w-10 h-10 rounded-xl flex items-center justify-center bg-slate-50 text-slate-400 hover:text-[var(--primary)] transition-colors"
                            >
                              <Icon name="more_vert" className="text-xl" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Statistics & Insights (1/3 width) */}
          <div className="space-y-6">
            {/* Statistics */}
            <div className="p-6 rounded-[28px] shadow-sm border" style={{ backgroundColor: bgColor, borderColor }}>
              <div className="flex items-center justify-between mb-6">
                <h4 className="font-bold text-sm uppercase tracking-wider" style={{ color: textColor }}>
                  Schedule Statistics
                </h4>
                <Icon name="more_horiz" className="text-lg" style={{ color: subtextColor }} />
              </div>
              
              <div className="space-y-6">
                {/* Total & Completed - Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-2xl" style={{ backgroundColor: '#EFF6FF' }}>
                    <p className="text-[10px] font-bold uppercase mb-1" style={{ color: accentColor }}>
                      Total
                    </p>
                    <p className="text-xl font-bold" style={{ color: textColor }}>{totalAppointments}</p>
                  </div>
                  <div className="p-3 rounded-2xl" style={{ backgroundColor: bgColor, border: `1px solid ${borderColor}` }}>
                    <p className="text-[10px] font-bold uppercase mb-1" style={{ color: textColor }}>
                      Completed
                    </p>
                    <p className="text-xl font-bold" style={{ color: textColor }}>{completedAppointments}</p>
                  </div>
                </div>

                {/* Consultation Hours */}
                <div className="space-y-3">
                  <div className="flex justify-between items-end">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold uppercase" style={{ color: subtextColor }}>
                        Consultation hours
                      </span>
                      <span className="text-sm font-bold" style={{ color: textColor }}>
                        {consultationHours.toFixed(1)} hrs this week
                      </span>
                    </div>
                    <span 
                      className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      +12%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ backgroundColor: '#E2E8F0' }}>
                    <div
                      className="h-full rounded-full"
                      style={{ 
                        backgroundColor: accentColor, 
                        width: '70%'
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Insights */}
            <div 
              className="p-8 rounded-[28px] text-white relative overflow-hidden shadow-xl"
              style={{ backgroundColor: royalBlue }}
            >
              <div className="relative z-10 flex flex-col gap-6">
                <h4 className="font-bold text-xs uppercase tracking-widest opacity-80">
                  Quick Insights
                </h4>
                
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}>
                    <Icon name="calendar_today" className="text-white text-2xl" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold leading-none">{upcomingAppointments}</p>
                    <p className="text-xs mt-1" style={{ color: 'rgba(191, 219, 254, 0.8)' }}>
                      Total Scheduled
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}>
                    <Icon name="notifications" className="text-white text-2xl" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold leading-none">{requiresAction}</p>
                    <p className="text-xs mt-1" style={{ color: 'rgba(191, 219, 254, 0.8)' }}>
                      Requires Action
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="w-full py-4 bg-white rounded-xl text-sm font-bold transition-all hover:bg-blue-50 flex items-center justify-center"
                    style={{ color: textColor }}
                  >
                    New Appointment
                  </button>
                </div>
              </div>
              
              {/* Decorative background circle */}
              <div 
                className="absolute -bottom-10 -right-10 w-40 h-40 rounded-full"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Add Appointment Modal */}
      {showAddModal && (
        <AddAppointmentModal
          onClose={() => setShowAddModal(false)}
          onSubmit={handleAddAppointment}
          formError={formError}
          setFormError={setFormError}
          theme={theme}
          specialties={specialties}
          bgColor={bgColor}
          textColor={textColor}
          subtextColor={subtextColor}
          borderColor={borderColor}
          accentColor={accentColor}
        />
      )}
    </div>
  );
}

// Add Appointment Modal Component
function AddAppointmentModal({ 
  onClose, 
  onSubmit, 
  formError, 
  setFormError,
  theme,
  specialties,
  bgColor, 
  textColor, 
  subtextColor, 
  borderColor, 
  accentColor 
}) {
  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div 
        className="w-full max-w-2xl p-6 rounded-[28px] max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: bgColor }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold" style={{ color: textColor }}>New Appointment</h2>
            <p className="text-sm mt-1" style={{ color: subtextColor }}>Schedule a new healthcare visit</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
          >
            <X className="w-6 h-6" style={{ color: subtextColor }} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>
                Doctor Name *
              </label>
              <input
                type="text"
                name="doctorName"
                className="w-full px-4 py-3 rounded-xl border text-sm"
                style={{ 
                  backgroundColor: bgColor, 
                  borderColor: formError && formError.includes('Doctor') ? '#EF4444' : borderColor, 
                  color: textColor 
                }}
                placeholder="Dr. John Smith"
                onChange={() => formError && formError.includes('Doctor') && setFormError('')}
              />
              {formError && formError.includes('Doctor') && (
                <div className="flex items-center gap-2 mt-2 p-3 rounded-xl" style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA' }}>
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <p className="text-red-600 text-sm font-medium">{formError}</p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>
                Clinic/Hospital
              </label>
              <input
                type="text"
                name="clinicName"
                className="w-full px-4 py-3 rounded-xl border text-sm"
                style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                placeholder="City Medical Center"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>
                Specialty
              </label>
              <select
                name="specialty"
                className="w-full px-4 py-3 rounded-xl border text-sm"
                style={{ backgroundColor: bgColor, borderColor, color: textColor }}
              >
                <option value="">Select Specialty</option>
                {specialties.map(spec => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>
                Date & Time *
              </label>
              <input
                type="datetime-local"
                name="appointmentDate"
                className="w-full px-4 py-3 rounded-xl border text-sm"
                style={{ 
                  backgroundColor: bgColor, 
                  borderColor: formError && !formError.includes('Doctor') ? '#EF4444' : borderColor, 
                  color: textColor 
                }}
                onChange={() => formError && !formError.includes('Doctor') && setFormError('')}
              />
              {formError && !formError.includes('Doctor') && (
                <div className="flex items-center gap-2 mt-2 p-3 rounded-xl" style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA' }}>
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <p className="text-red-600 text-sm font-medium">{formError}</p>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>
                Duration (minutes)
              </label>
              <input
                type="number"
                name="duration"
                defaultValue="30"
                min="15"
                step="15"
                className="w-full px-4 py-3 rounded-xl border text-sm"
                style={{ backgroundColor: bgColor, borderColor, color: textColor }}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>
                Reason for Visit
              </label>
              <input
                type="text"
                name="reason"
                className="w-full px-4 py-3 rounded-xl border text-sm"
                style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                placeholder="Annual checkup"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>
              Additional Notes
            </label>
            <textarea
              name="notes"
              rows="3"
              className="w-full px-4 py-3 rounded-xl border resize-none text-sm"
              style={{ backgroundColor: bgColor, borderColor, color: textColor }}
              placeholder="Any special requirements or information..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 rounded-xl font-semibold border transition-colors"
              style={{ borderColor, color: textColor }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 rounded-xl font-semibold text-white transition-colors"
              style={{ backgroundColor: accentColor }}
            >
              Schedule Appointment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
