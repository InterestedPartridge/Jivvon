import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { medicationAPI } from '../services/api';
import {
  Plus,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Bell,
  Clock,
  Menu,
} from 'lucide-react';
import { format, addDays, subDays, startOfWeek, isSameDay } from 'date-fns';
import { NavLink } from 'react-router-dom';

const TIMING_SCHEDULE = [
  { key: 'PRE_BREAKFAST', label: 'Morning', time: '8:00 AM' },
  { key: 'POST_BREAKFAST', label: 'After Breakfast', time: '9:00 AM' },
  { key: 'PRE_LUNCH', label: 'Before Lunch', time: '12:00 PM' },
  { key: 'POST_LUNCH', label: 'After Lunch', time: '1:00 PM' },
  { key: 'PRE_DINNER', label: 'Before Dinner', time: '7:00 PM' },
  { key: 'POST_DINNER', label: 'After Dinner', time: '8:00 PM' },
  { key: 'BEDTIME', label: 'Bedtime', time: '10:00 PM' },
];

export default function Reminders() {
  const { patient } = useAuth();
  const toast = useToast();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [medications, setMedications] = useState([]);
  const [doseHistory, setDoseHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(null);

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  useEffect(() => {
    if (patient?.id) {
      loadData();
    }
  }, [patient?.id, selectedDate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [medsRes, historyRes] = await Promise.all([
        medicationAPI.list(patient.id, format(selectedDate, 'yyyy-MM-dd')),
        medicationAPI.doseHistory(patient.id, format(selectedDate, 'yyyy-MM-dd'), format(selectedDate, 'yyyy-MM-dd')).catch(() => ({ data: [] })),
      ]);
      setMedications(medsRes.data || []);
      setDoseHistory(historyRes.data || []);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getMedicationsForTiming = (timing) => {
    return medications.filter((med) => med.timing === timing);
  };

  const isDoseTaken = (medId, timing) => {
    return doseHistory.some(
      (dose) => dose.medicationId === medId && dose.timing === timing
    );
  };

  const handleMarkDose = async (medication) => {
    setMarking(medication.id);
    try {
      await medicationAPI.markDose(medication.id, {
        timing: medication.timing,
        date: format(selectedDate, 'yyyy-MM-dd'),
      });
      toast.success(`${medication.name} marked as taken`);
      loadData();
    } catch (error) {
      toast.error('Failed to mark dose');
    } finally {
      setMarking(null);
    }
  };

  return (
    <div className="flex gap-6 fade-in">
      {/* Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div
          className="rounded-xl border p-4 sticky top-24"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}
        >
          {/* Logo */}
          <div className="flex items-center gap-3 pb-4 border-b mb-4" style={{ borderColor: 'var(--border-primary)' }}>
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <span className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              HealthTrack
            </span>
          </div>

          {/* Navigation */}
          <nav className="space-y-1">
            {[
              { icon: '🏠', label: 'Dashboard', path: '/dashboard' },
              { icon: '👥', label: 'Patients', path: '/family' },
              { icon: '💊', label: 'Medications', path: '/medications', active: true },
              { icon: '📅', label: 'Appointments', path: '#' },
              { icon: '📊', label: 'Reports', path: '#' },
            ].map((item, i) => (
              <NavLink
                key={i}
                to={item.path}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors"
                style={{
                  backgroundColor: item.active ? 'var(--info-bg)' : 'transparent',
                  color: item.active ? 'var(--accent-primary)' : 'var(--text-primary)',
                }}
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* User */}
          <div className="pt-4 mt-auto border-t" style={{ borderColor: 'var(--border-primary)' }}>
            <div className="flex items-center gap-3 px-2">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                style={{ backgroundColor: 'var(--success)' }}
              >
                {patient?.fullName?.charAt(0) || 'D'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  Dr. {patient?.fullName?.split(' ')[0] || 'User'}
                </p>
                <p className="text-xs truncate" style={{ color: 'var(--text-tertiary)' }}>
                  Cardiologist
                </p>
              </div>
              <div className="relative">
                <Bell className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
                <span
                  className="absolute -top-1 -right-1 w-2 h-2 rounded-full"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                />
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button className="lg:hidden p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-card)' }}>
              <Menu className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
            </button>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
              Medication Schedule
            </h1>
          </div>
          <NavLink
            to="/medications"
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium text-white transition-all hover:opacity-90"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus className="w-5 h-5" />
            Add Medication
          </NavLink>
        </div>

        {/* Date Navigation */}
        <div
          className="rounded-xl border p-6"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}
        >
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => setSelectedDate(subDays(selectedDate, 7))}
              className="p-2 rounded-lg transition-colors"
              style={{ backgroundColor: 'var(--bg-tertiary)' }}
            >
              <ChevronLeft className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
            </button>
            <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
              Today, {format(selectedDate, 'MMMM d')}
            </h2>
            <button
              onClick={() => setSelectedDate(addDays(selectedDate, 7))}
              className="p-2 rounded-lg transition-colors"
              style={{ backgroundColor: 'var(--bg-tertiary)' }}
            >
              <ChevronRight className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
            </button>
          </div>

          {/* Week Days */}
          <div className="flex justify-between gap-2">
            {weekDays.map((date, i) => {
              const isSelected = isSameDay(date, selectedDate);
              const isToday = isSameDay(date, new Date());
              
              return (
                <button
                  key={i}
                  onClick={() => setSelectedDate(date)}
                  className="flex-1 py-3 rounded-lg text-center transition-all"
                  style={{
                    backgroundColor: isSelected ? 'var(--accent-primary)' : 'transparent',
                    color: isSelected ? 'white' : 'var(--text-primary)',
                  }}
                >
                  <p className="text-sm font-medium mb-1">
                    {format(date, 'EEE')}
                  </p>
                  <div
                    className={`w-8 h-1 mx-auto rounded-full ${isToday && !isSelected ? '' : 'opacity-0'}`}
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Medication Schedule */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--accent-primary)' }} />
          </div>
        ) : medications.length === 0 ? (
          <div
            className="rounded-xl border p-12 text-center"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-primary)' }}
          >
            <Bell className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--text-tertiary)' }} />
            <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              No Medications Scheduled
            </h2>
            <p className="mb-6" style={{ color: 'var(--text-secondary)' }}>
              Add medications to see your daily schedule
            </p>
            <NavLink
              to="/medications"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-medium text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus className="w-5 h-5" />
              Add Medication
            </NavLink>
          </div>
        ) : (
          <div className="space-y-6">
            {TIMING_SCHEDULE.map((timing) => {
              const meds = getMedicationsForTiming(timing.key);
              if (meds.length === 0) return null;

              return (
                <div key={timing.key}>
                  <h3 className="font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                    {timing.label} ({timing.time})
                  </h3>
                  <div className="space-y-3">
                    {meds.map((med) => {
                      const taken = isDoseTaken(med.id, timing.key);
                      const isMarking = marking === med.id;

                      return (
                        <div
                          key={med.id}
                          className="flex items-center justify-between p-4 rounded-xl border transition-all"
                          style={{ 
                            backgroundColor: 'var(--bg-card)', 
                            borderColor: 'var(--border-primary)',
                            opacity: taken ? 0.7 : 1,
                          }}
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className="w-10 h-10 rounded-lg flex items-center justify-center"
                              style={{ backgroundColor: 'var(--info-bg)' }}
                            >
                              <span className="text-lg">💊</span>
                            </div>
                            <div>
                              <h4 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                                {med.name}
                              </h4>
                              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                                {med.dosage}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => !taken && handleMarkDose(med)}
                            disabled={taken || isMarking}
                            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                              taken ? 'cursor-default' : 'cursor-pointer hover:scale-105'
                            }`}
                            style={{
                              backgroundColor: taken ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                              color: taken ? 'white' : 'var(--text-tertiary)',
                            }}
                          >
                            {isMarking ? (
                              <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                              <Check className="w-6 h-6" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
