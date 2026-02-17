import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Calendar, Users, FileText, Upload, Heart, Check, Beaker, X } from 'lucide-react';

export default function Dashboard() {
  const { theme } = useTheme();
  const { patient } = useAuth();

  const isDark = theme === 'dark';

  return (
    <div className="space-y-8">
      {/* Quick Actions Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <button className="bg-[#0B39A8] text-white p-4 rounded-3xl shadow-lg shadow-[#0B39A8]/20 hover:transform hover:-translate-y-1 transition-all group">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-white/20 group-hover:bg-white/30 flex items-center justify-center transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-left">
              <p className="text-[10px] font-bold opacity-90 uppercase tracking-wider">Quick Log</p>
              <p className="text-xs font-bold">Add Vitals</p>
            </div>
          </div>
        </button>

        <button className="bg-white border border-slate-100 p-4 rounded-3xl hover:transform hover:-translate-y-1 transition-all group">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-[#EEF2FF] flex items-center justify-center text-[#0B39A8] group-hover:bg-[#0B39A8] group-hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="text-left">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Appointment</p>
              <p className="text-xs font-bold text-[#1A1D21]">Schedule</p>
            </div>
          </div>
        </button>

        <button className="bg-white border border-slate-100 p-4 rounded-3xl hover:transform hover:-translate-y-1 transition-all group">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-[#EEF2FF] flex items-center justify-center text-[#0B39A8] group-hover:bg-[#0B39A8] group-hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="text-left">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Reports</p>
              <p className="text-xs font-bold text-[#1A1D21]">View Labs</p>
            </div>
          </div>
        </button>

        <button className="bg-white border border-slate-100 p-4 rounded-3xl hover:transform hover:-translate-y-1 transition-all group">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-2xl bg-[#EEF2FF] flex items-center justify-center text-[#0B39A8] group-hover:bg-[#0B39A8] group-hover:text-white transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <div className="text-left">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Messages</p>
              <p className="text-xs font-bold text-[#1A1D21]">Doctor Chat</p>
            </div>
          </div>
        </button>
      </div>

      {/* Vital Stats Grid - Continue with the rest of your design */}
    </div>
  );
}

  const days = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const timeSlots = ['Morning', 'Afternoon', 'Evening'];

  // Empty tracker - will be populated with real data
  const [trackerData, setTrackerData] = useState({
    Morning: { MON: null, TUE: null, WED: null, THU: null, FRI: null, SAT: null, SUN: null },
    Afternoon: { MON: null, TUE: null, WED: null, THU: null, FRI: null, SAT: null, SUN: null },
    Evening: { MON: null, TUE: null, WED: null, THU: null, FRI: null, SAT: null, SUN: null }
  });

  // Empty prescriptions - will load from backend
  const prescriptions = [];

  const renderCheckbox = (status, slot, day) => {
    if (status === 'current') {
      return (
        <div 
          className="w-8 h-8 rounded-full flex items-center justify-center animate-pulse"
          style={{ backgroundColor: accentColor }}
        >
          <div className="w-3 h-3 rounded-full bg-white" />
        </div>
      );
    }
    if (status === true) {
      return (
        <div 
          className="w-8 h-8 rounded-full flex items-center justify-center"
          style={{ backgroundColor: successColor }}
        >
          <Check className="w-4 h-4 text-white" />
        </div>
      );
    }
    if (status === false) {
      return (
        <div 
          className="w-8 h-8 rounded-full flex items-center justify-center"
          style={{ backgroundColor: errorColor }}
        >
          <X className="w-4 h-4 text-white" />
        </div>
      );
    }
    return (
      <div 
        className="w-8 h-8 rounded-full border-2"
        style={{ borderColor: theme === 'dark' ? '#475569' : '#cbd5e1' }}
      />
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight" style={{ color: textColor }}>
          Family Health Overview
        </h2>
        <p className="mt-1 text-sm font-medium" style={{ color: subtextColor }}>
          Real-time status for your family health records.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div 
          className="p-5 rounded-2xl border"
          style={{ 
            backgroundColor: cardBg, 
            borderColor: borderColor,
            boxShadow: '0 2px 8px -1px rgba(0, 0, 0, 0.05)'
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <div 
              className="p-2 rounded-lg"
              style={{ backgroundColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#dbeafe', color: accentColor }}
            >
              <Users className="w-4 h-4" />
            </div>
            <span 
              className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase"
              style={{ backgroundColor: '#d1fae5', color: '#059669' }}
            >
              +1 new
            </span>
          </div>
          <p className="text-xs font-bold" style={{ color: subtextColor }}>Family Members</p>
          <p className="text-3xl font-extrabold mt-0.5 tracking-tight" style={{ color: textColor }}>4</p>
        </div>

        <div 
          className="p-5 rounded-2xl border"
          style={{ 
            backgroundColor: cardBg, 
            borderColor: borderColor,
            boxShadow: '0 2px 8px -1px rgba(0, 0, 0, 0.05)'
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <div 
              className="p-2 rounded-lg"
              style={{ backgroundColor: isDark ? 'rgba(168, 85, 247, 0.1)' : '#f3e8ff', color: '#9333ea' }}
            >
              <Calendar className="w-4 h-4" />
            </div>
            <span 
              className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase"
              style={{ backgroundColor: '#f3f4f6', color: '#6b7280' }}
            >
              Next in 2h
            </span>
          </div>
          <p className="text-xs font-bold" style={{ color: subtextColor }}>Upcoming Appts</p>
          <p className="text-3xl font-extrabold mt-0.5 tracking-tight" style={{ color: textColor }}>2</p>
        </div>

        <div 
          className="p-5 rounded-2xl border"
          style={{ 
            backgroundColor: cardBg, 
            borderColor: borderColor,
            boxShadow: '0 2px 8px -1px rgba(0, 0, 0, 0.05)'
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <div 
              className="p-2 rounded-lg"
              style={{ backgroundColor: isDark ? 'rgba(251, 191, 36, 0.1)' : '#fef3c7', color: '#d97706' }}
            >
              <FileText className="w-4 h-4" />
            </div>
            <span 
              className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase"
              style={{ backgroundColor: '#fef3c7', color: '#d97706' }}
            >
              Requires sign
            </span>
          </div>
          <p className="text-xs font-bold" style={{ color: subtextColor }}>Pending Scripts</p>
          <p className="text-3xl font-extrabold mt-0.5 tracking-tight" style={{ color: textColor }}>1</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column - Medication Tracker & Activity */}
        <div className="lg:col-span-2 space-y-5">
          {/* Medication Tracker Card */}
          <div 
            className="rounded-2xl p-6 border"
            style={{ 
              backgroundColor: cardBg, 
              borderColor: borderColor,
              boxShadow: '0 2px 8px -1px rgba(0, 0, 0, 0.05)'
            }}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-extrabold tracking-tight" style={{ color: textColor }}>
                Weekly Medication Tracker
              </h2>
              <button className="flex items-center gap-1 text-xs font-bold transition-opacity hover:opacity-80" style={{ color: accentLight }}>
                View detailed log 
                <span className="text-xs">→</span>
              </button>
            </div>

            <div className="space-y-5">
              {/* Medication 1 */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: isDark ? 'rgba(59, 130, 246, 0.05)' : '#dbeafe', color: accentColor }}
                  >
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-sm" style={{ color: textColor }}>Lisinopril 10mg</p>
                    <p className="text-[11px] font-semibold mt-0.5" style={{ color: subtextColor }}>
                      Morning Dose • Rahul Sharma
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((day, idx) => (
                    <div key={day} className="flex flex-col items-center gap-1.5">
                      <span className="text-[9px] font-bold uppercase" style={{ color: '#9ca3af' }}>
                        {day}
                      </span>
                      <div 
                        className={`w-3 h-3 rounded-full ${idx < 4 ? 'ring-2' : 'border-2'}`}
                        style={{ 
                          backgroundColor: idx < 4 ? accentColor : 'transparent',
                          borderColor: idx < 4 ? 'transparent' : borderColor,
                          ringColor: idx < 4 ? `${accentColor}20` : 'transparent',
                          opacity: idx >= 5 ? 0.4 : 1
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Divider */}
              <div className="h-px" style={{ backgroundColor: isDark ? '#1e293b' : '#f3f4f6' }} />

              {/* Medication 2 */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: isDark ? 'rgba(99, 102, 241, 0.1)' : '#eef2ff', color: '#6366f1' }}
                  >
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-bold text-sm" style={{ color: textColor }}>Metformin 500mg</p>
                    <p className="text-[11px] font-semibold mt-0.5" style={{ color: subtextColor }}>
                      Post-lunch • Rahul Sharma
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((day, idx) => (
                    <div key={day} className="flex flex-col items-center gap-1.5">
                      <span className="text-[9px] font-bold uppercase" style={{ color: idx === 1 ? '#ef4444' : '#9ca3af' }}>
                        {day}
                      </span>
                      {idx === 1 ? (
                        <X className="w-3 h-3 font-bold" style={{ color: '#ef4444' }} />
                      ) : (
                        <div 
                          className={`w-3 h-3 rounded-full ${idx < 4 && idx !== 1 ? 'ring-2' : 'border-2'}`}
                          style={{ 
                            backgroundColor: idx < 4 && idx !== 1 ? accentColor : 'transparent',
                            borderColor: idx < 4 && idx !== 1 ? 'transparent' : borderColor,
                            ringColor: idx < 4 && idx !== 1 ? `${accentColor}20` : 'transparent',
                            opacity: idx >= 5 ? 0.4 : 1
                          }}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity & Health Goals */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Recent Activity */}
            <div 
              className="rounded-2xl p-5 border"
              style={{ 
                backgroundColor: cardBg, 
                borderColor: borderColor,
                boxShadow: '0 2px 8px -1px rgba(0, 0, 0, 0.05)'
              }}
            >
              <h2 className="text-base font-extrabold tracking-tight mb-4" style={{ color: textColor }}>
                Recent Activity
              </h2>
              <div className="space-y-4">
                <div className="flex gap-3 group">
                  <div 
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
                    style={{ backgroundColor: '#dbeafe', color: '#3b82f6' }}
                  >
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold" style={{ color: textColor }}>New Lab Result Added</p>
                    <p className="text-[11px] font-medium mb-1 mt-0.5" style={{ color: subtextColor }}>
                      Blood Work - CBC Panel for Priya Sharma
                    </p>
                    <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: accentLight }}>
                      2 hours ago
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 group">
                  <div 
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
                    style={{ backgroundColor: '#d1fae5', color: '#059669' }}
                  >
                    <Heart className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold" style={{ color: textColor }}>Vitals Update</p>
                    <p className="text-[11px] font-medium mb-1 mt-0.5" style={{ color: subtextColor }}>
                      Blood Pressure: 120/80 mmHg (Normal)
                    </p>
                    <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: accentLight }}>
                      5 hours ago
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Health Goals */}
            <div 
              className="rounded-2xl p-5 border"
              style={{ 
                backgroundColor: cardBg, 
                borderColor: borderColor,
                boxShadow: '0 2px 8px -1px rgba(0, 0, 0, 0.05)'
              }}
            >
              <h2 className="text-base font-extrabold tracking-tight mb-4" style={{ color: textColor }}>
                Family Health Goals
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {/* Adherence */}
                <div 
                  className="flex flex-col items-center justify-center p-4 rounded-2xl border"
                  style={{ 
                    backgroundColor: isDark ? 'rgba(248, 250, 252, 0.02)' : 'rgba(249, 250, 251, 0.5)',
                    borderColor: borderColor
                  }}
                >
                  <div className="relative w-20 h-20 mb-3">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <circle 
                        cx="18" cy="18" r="16" 
                        fill="none" 
                        strokeWidth="2.5"
                        style={{ stroke: isDark ? '#334155' : '#f3f4f6' }}
                      />
                      <circle 
                        cx="18" cy="18" r="16" 
                        fill="none" 
                        strokeWidth="2.5"
                        strokeDasharray="100" 
                        strokeDashoffset="25"
                        strokeLinecap="round"
                        style={{ stroke: accentColor }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-extrabold" style={{ color: textColor }}>75%</span>
                    </div>
                  </div>
                  <p className="text-xs font-extrabold" style={{ color: textColor }}>Adherence</p>
                  <p className="text-[9px] uppercase font-bold mt-0.5 tracking-wider" style={{ color: subtextColor }}>
                    Medication
                  </p>
                </div>

                {/* Hydration */}
                <div 
                  className="flex flex-col items-center justify-center p-4 rounded-2xl border"
                  style={{ 
                    backgroundColor: isDark ? 'rgba(248, 250, 252, 0.02)' : 'rgba(249, 250, 251, 0.5)',
                    borderColor: borderColor
                  }}
                >
                  <div className="relative w-20 h-20 mb-3">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <circle 
                        cx="18" cy="18" r="16" 
                        fill="none" 
                        strokeWidth="2.5"
                        style={{ stroke: isDark ? '#334155' : '#f3f4f6' }}
                      />
                      <circle 
                        cx="18" cy="18" r="16" 
                        fill="none" 
                        strokeWidth="2.5"
                        strokeDasharray="100" 
                        strokeDashoffset="60"
                        strokeLinecap="round"
                        style={{ stroke: '#a78bfa' }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-extrabold" style={{ color: textColor }}>40%</span>
                    </div>
                  </div>
                  <p className="text-xs font-extrabold" style={{ color: textColor }}>Hydration</p>
                  <p className="text-[9px] uppercase font-bold mt-0.5 tracking-wider" style={{ color: subtextColor }}>
                    Daily Avg
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right column - Patient Profile */}
        <div>
          <div 
            className="rounded-2xl p-6 border"
            style={{ 
              backgroundColor: cardBg, 
              borderColor: borderColor,
              boxShadow: '0 2px 8px -1px rgba(0, 0, 0, 0.05)'
            }}
          >
            <div className="flex flex-col items-center text-center">
              {/* Avatar with status */}
              <div className="relative mb-4">
                <div 
                  className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-2xl font-bold ring-2 ring-offset-2"
                  style={{ 
                    backgroundColor: isDark ? '#475569' : '#94a3b8',
                    ringColor: isDark ? 'rgba(59, 130, 246, 0.05)' : 'rgba(30, 64, 175, 0.05)',
                    ringOffsetColor: cardBg
                  }}
                >
                  {(patient?.fullName || 'U').charAt(0).toUpperCase()}
                </div>
                <div 
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 shadow-sm"
                  style={{ backgroundColor: '#10b981', borderColor: cardBg }}
                />
              </div>

              {/* Name and info */}
              <h3 className="text-lg font-extrabold" style={{ color: textColor }}>
                {patient?.fullName || 'Rahul Sharma'}
              </h3>
              <p className="font-semibold text-xs mt-0.5" style={{ color: subtextColor }}>
                62 Years • Male
              </p>

              {/* Tags */}
              <div className="mt-3 flex gap-2">
                <span 
                  className="px-2.5 py-1 text-[9px] font-bold rounded-full uppercase tracking-wider"
                  style={{ 
                    backgroundColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#dbeafe',
                    color: accentColor
                  }}
                >
                  Type A+
                </span>
                <span 
                  className="px-2.5 py-1 text-[9px] font-bold rounded-full uppercase tracking-wider border"
                  style={{ 
                    backgroundColor: '#fef2f2',
                    color: '#dc2626',
                    borderColor: '#fecaca'
                  }}
                >
                  Diabetic
                </span>
              </div>
            </div>

            {/* Basic Vitals */}
            <div className="mt-6 space-y-5">
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-widest mb-3" style={{ color: '#9ca3af' }}>
                  Basic Vitals
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div 
                    className="p-3 rounded-xl border transition-transform hover:scale-[1.02]"
                    style={{ 
                      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.05)' : 'rgba(219, 234, 254, 0.5)',
                      borderColor: isDark ? 'rgba(59, 130, 246, 0.1)' : '#bfdbfe'
                    }}
                  >
                    <p className="text-[9px] font-bold uppercase tracking-wide" style={{ color: accentColor }}>
                      Weight
                    </p>
                    <p className="text-base font-extrabold" style={{ color: textColor }}>78.5 kg</p>
                  </div>

                  <div 
                    className="p-3 rounded-xl border transition-transform hover:scale-[1.02]"
                    style={{ 
                      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.05)' : 'rgba(209, 250, 229, 0.5)',
                      borderColor: isDark ? 'rgba(16, 185, 129, 0.1)' : '#a7f3d0'
                    }}
                  >
                    <p className="text-[9px] font-bold uppercase tracking-wide" style={{ color: '#059669' }}>
                      BP
                    </p>
                    <p className="text-base font-extrabold" style={{ color: textColor }}>120/80</p>
                  </div>

                  <div 
                    className="p-3 rounded-xl border transition-transform hover:scale-[1.02]"
                    style={{ 
                      backgroundColor: isDark ? 'rgba(251, 191, 36, 0.05)' : 'rgba(254, 243, 199, 0.5)',
                      borderColor: isDark ? 'rgba(251, 191, 36, 0.1)' : '#fde68a'
                    }}
                  >
                    <p className="text-[9px] font-bold uppercase tracking-wide" style={{ color: '#d97706' }}>
                      SpO2
                    </p>
                    <p className="text-base font-extrabold" style={{ color: textColor }}>98%</p>
                  </div>

                  <div 
                    className="p-3 rounded-xl border transition-transform hover:scale-[1.02]"
                    style={{ 
                      backgroundColor: isDark ? 'rgba(168, 85, 247, 0.05)' : 'rgba(243, 232, 255, 0.5)',
                      borderColor: isDark ? 'rgba(168, 85, 247, 0.1)' : '#e9d5ff'
                    }}
                  >
                    <p className="text-[9px] font-bold uppercase tracking-wide" style={{ color: '#9333ea' }}>
                      Glucose
                    </p>
                    <p className="text-base font-extrabold" style={{ color: textColor }}>110 mg/dL</p>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div>
                <p className="text-[9px] font-extrabold uppercase tracking-widest mb-3" style={{ color: '#9ca3af' }}>
                  Quick Actions
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    className="flex flex-col items-center justify-center p-3 rounded-xl text-white transition-all gap-1.5 group"
                    style={{ 
                      backgroundColor: accentColor,
                      boxShadow: isDark ? '0 4px 12px rgba(59, 130, 246, 0.3)' : '0 4px 12px rgba(30, 64, 175, 0.2)'
                    }}
                  >
                    <Calendar className="w-4 h-4 transition-transform group-hover:scale-110" />
                    <span className="text-[9px] font-bold uppercase tracking-wider">Book Visit</span>
                  </button>

                  <button 
                    className="flex flex-col items-center justify-center p-3 rounded-xl border transition-all gap-1.5 group shadow-sm"
                    style={{ 
                      backgroundColor: cardBg,
                      borderColor: borderColor
                    }}
                  >
                    <Beaker 
                      className="w-4 h-4 transition-colors group-hover:text-current" 
                      style={{ color: subtextColor }}
                    />
                    <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: textColor }}>
                      Message
                    </span>
                  </button>

                  <button 
                    className="flex flex-col items-center justify-center p-3 rounded-xl border transition-all gap-1.5 group shadow-sm"
                    style={{ 
                      backgroundColor: cardBg,
                      borderColor: borderColor
                    }}
                  >
                    <Upload 
                      className="w-4 h-4 transition-colors group-hover:text-current" 
                      style={{ color: subtextColor }}
                    />
                    <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: textColor }}>
                      Add Lab
                    </span>
                  </button>

                  <button 
                    className="flex flex-col items-center justify-center p-3 rounded-xl border transition-all gap-1.5 group shadow-sm"
                    style={{ 
                      backgroundColor: cardBg,
                      borderColor: borderColor
                    }}
                  >
                    <FileText 
                      className="w-4 h-4 transition-colors group-hover:text-current" 
                      style={{ color: subtextColor }}
                    />
                    <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: textColor }}>
                      Prescribe
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Plan Active Card */}
            <div 
              className="mt-6 p-4 rounded-2xl border"
              style={{ 
                backgroundColor: isDark ? 'rgba(59, 130, 246, 0.05)' : 'rgba(59, 130, 246, 0.05)',
                borderColor: isDark ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.1)'
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Check 
                  className="w-4 h-4" 
                  style={{ color: accentColor }}
                />
                <p className="text-[9px] font-extrabold uppercase tracking-widest" style={{ color: accentColor }}>
                  Plan Active
                </p>
              </div>
              <p className="text-[10px] leading-relaxed font-medium" style={{ color: subtextColor }}>
                Premium Family EMR active until Oct 2025. You have 2 remote consultations remaining this month.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
