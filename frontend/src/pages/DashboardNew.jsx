import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function DashboardNew() {
  const { theme } = useTheme();
  const { patient, user } = useAuth();
  const navigate = useNavigate();

  const displayName = patient?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'User';

  return (
    <div className="space-y-8 max-w-[1400px] mx-auto">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center py-4">
          <h1 className="text-5xl tracking-tight text-[#1A1D21]">
            <span className="font-normal">Good Morning,</span> <span className="font-extrabold text-[#0B39A8]">{displayName}</span>
          </h1>
          <p className="text-[#64748B] text-lg mt-4 font-light max-w-lg leading-relaxed">
            You've completed 85% of your health goals this week. Here is what's happening with your family's health today.
          </p>
          <div className="flex gap-4 mt-8">
            <button 
              onClick={() => navigate('/appointments')}
              className="bg-[#0B39A8] text-white px-8 py-4 rounded-2xl font-extrabold shadow-xl shadow-[#0B39A8]/20 hover:scale-[1.02] transition-transform"
            >
              Schedule Visit
            </button>
            <button 
              onClick={() => navigate('/lab-reports')}
              className="bg-white text-[#1A1D21] px-8 py-4 rounded-2xl font-extrabold border border-slate-100 hover:bg-slate-50 transition-colors"
            >
              View Labs
            </button>
          </div>
        </div>

        {/* AI Health Insight Card */}
        <div className="lg:col-span-5">
          <div className="bg-[#0B39A8] p-8 rounded-3xl text-white relative overflow-hidden h-full shadow-2xl shadow-[#0B39A8]/20">
            <div className="relative z-10 flex flex-col h-full">
              <div className="flex items-center gap-3 mb-6">
                <div className="size-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-md">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <span className="font-bold tracking-wide text-xs uppercase">AI Health Insight</span>
              </div>
              <p className="text-xl font-medium leading-relaxed mb-6">
                Based on your recent BP readings, your cardiovascular health is improving. Keep up the 30-min morning walks.
              </p>
              <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-6">
                <div className="flex -space-x-3">
                  <div className="size-8 rounded-full border-2 border-[#0B39A8] bg-slate-200 flex items-center justify-center text-xs font-bold">
                    {displayName.charAt(0)}
                  </div>
                  <div className="size-8 rounded-full border-2 border-[#0B39A8] bg-slate-800 text-[10px] flex items-center justify-center font-bold text-white">D</div>
                  <div className="size-8 rounded-full border-2 border-[#0B39A8] bg-[#EEF2FF] text-[#0B39A8] text-[10px] flex items-center justify-center font-bold">M</div>
                </div>
                <button className="text-sm font-extrabold bg-white/10 px-4 py-2 rounded-xl hover:bg-white/20 transition-colors">
                  See Plan
                </button>
              </div>
            </div>
            <div className="absolute -right-12 -bottom-12 size-48 bg-white/5 rounded-full blur-3xl"></div>
            <div className="absolute -left-12 -top-12 size-48 bg-white/10 rounded-full blur-3xl"></div>
          </div>
        </div>
      </section>

      {/* Compact Vitals Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-100 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-5">
            <div className="size-14 rounded-2xl bg-[#EEF2FF] flex items-center justify-center text-[#0B39A8]">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Blood Pressure</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-[#0B39A8]">118/75</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase">mmHg</span>
              </div>
            </div>
          </div>
          <div className="text-[#10B981] bg-emerald-50 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider">Normal</div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-100 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-5">
            <div className="size-14 rounded-2xl bg-green-50 flex items-center justify-center text-[#10B981]">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
              </svg>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Current Weight</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-[#0B39A8]">68.4</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase">kg</span>
              </div>
            </div>
          </div>
          <div className="text-slate-400 text-[10px] font-bold">-0.5kg</div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-100 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center gap-5">
            <div className="size-14 rounded-2xl bg-red-50 flex items-center justify-center text-[#EF4444]">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Heart Rate</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-[#0B39A8]">72</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase">BPM</span>
              </div>
            </div>
          </div>
          <div className="text-[#10B981] bg-emerald-50 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider">Steady</div>
        </div>
      </section>

      {/* Medication Timeline + Action Hub */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Medication Timeline */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-100 p-10 shadow-sm">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h3 className="text-2xl font-extrabold tracking-tight">Medication Timeline</h3>
              <p className="text-slate-400 text-sm font-normal">Weekly adherence tracking</p>
            </div>
            <div className="flex gap-2">
              <button className="size-10 flex items-center justify-center rounded-xl border border-slate-100 hover:bg-slate-50 text-slate-400 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button className="size-10 flex items-center justify-center rounded-xl border border-slate-100 hover:bg-slate-50 text-slate-400 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-8">
            {/* Week Days */}
            <div className="grid grid-cols-7 gap-4">
              <div className="flex flex-col items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100/50">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mon</span>
                <div className="size-10 rounded-full bg-[#10B981]/10 text-[#10B981] flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
              <div className="flex flex-col items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100/50">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tue</span>
                <div className="size-10 rounded-full bg-[#10B981]/10 text-[#10B981] flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
              <div className="flex flex-col items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100/50">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Wed</span>
                <div className="size-10 rounded-full bg-[#10B981]/10 text-[#10B981] flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              </div>
              <div className="flex flex-col items-center gap-3 p-4 bg-[#0B39A8] text-white rounded-2xl shadow-lg shadow-[#0B39A8]/20 ring-4 ring-[#EEF2FF]">
                <span className="text-[10px] font-bold opacity-70 uppercase tracking-widest">Thu</span>
                <div className="size-10 rounded-full bg-white/20 flex items-center justify-center">
                  <span className="text-xs font-extrabold">2/3</span>
                </div>
              </div>
              <div className="flex flex-col items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Fri</span>
                <div className="size-10 rounded-full border-2 border-dashed border-slate-200"></div>
              </div>
              <div className="flex flex-col items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sat</span>
                <div className="size-10 rounded-full border-2 border-dashed border-slate-200"></div>
              </div>
              <div className="flex flex-col items-center gap-3 p-4 bg-white rounded-2xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sun</span>
                <div className="size-10 rounded-full border-2 border-dashed border-slate-200"></div>
              </div>
            </div>

            {/* Scheduled Medications */}
            <div className="mt-2">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Scheduled for Today</p>
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-3 bg-[#EEF2FF] text-[#0B39A8] px-5 py-3 rounded-full border border-[#0B39A8]/10">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                  </svg>
                  <span className="text-sm font-extrabold">Amoxicillin <span className="text-[#0B39A8]/60 font-normal ml-1">500mg</span></span>
                  <div className="size-5 bg-[#0B39A8] text-white rounded-full flex items-center justify-center">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-[#EEF2FF] text-[#0B39A8] px-5 py-3 rounded-full border border-[#0B39A8]/10">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                  </svg>
                  <span className="text-sm font-extrabold">Vitamin D <span className="text-[#0B39A8]/60 font-normal ml-1">2000IU</span></span>
                  <div className="size-5 bg-[#0B39A8] text-white rounded-full flex items-center justify-center">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-white text-slate-400 px-5 py-3 rounded-full border border-slate-200">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                  </svg>
                  <span className="text-sm font-extrabold">Omega-3 <span className="text-slate-400 font-normal ml-1">1000mg</span></span>
                  <div className="size-5 border border-slate-200 rounded-full"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Hub */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-[#0B39A8] text-white p-8 rounded-[3rem] shadow-2xl shadow-[#0B39A8]/30 h-full flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-extrabold mb-1">Action Hub</h3>
              <p className="text-white/70 text-sm font-normal mb-8">Priority healthcare tasks</p>
            </div>
            <div className="space-y-4">
              <button 
                onClick={() => navigate('/medications')}
                className="w-full bg-white/10 hover:bg-white/20 py-5 px-6 rounded-3xl flex items-center gap-4 transition-colors text-left border border-white/10 backdrop-blur-sm"
              >
                <div className="size-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                  </svg>
                </div>
                <span className="text-sm font-extrabold">Request Refill</span>
              </button>
              <button className="w-full bg-white text-[#0B39A8] hover:bg-slate-50 py-5 px-6 rounded-3xl flex items-center gap-4 transition-colors text-left shadow-lg">
                <div className="size-10 rounded-xl bg-[#EEF2FF] flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <span className="text-sm font-extrabold">Message Doctor</span>
              </button>
              <button 
                onClick={() => navigate('/appointments')}
                className="w-full bg-white/10 hover:bg-white/20 py-5 px-6 rounded-3xl flex items-center gap-4 transition-colors text-left border border-white/10 backdrop-blur-sm"
              >
                <div className="size-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <span className="text-sm font-extrabold">Book Tele-visit</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Family Activity */}
      <section>
        <div className="bg-white rounded-3xl border border-slate-100 p-10 shadow-sm">
          <div className="flex items-center justify-between mb-10">
            <div>
              <h3 className="text-2xl font-extrabold tracking-tight">Family Activity</h3>
              <p className="text-slate-400 text-sm font-normal">Recent health updates from family</p>
            </div>
            <button 
              onClick={() => navigate('/family')}
              className="text-[#0B39A8] text-sm font-extrabold hover:underline transition-all flex items-center gap-2"
            >
              Manage Family 
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex items-start gap-5 p-2 rounded-2xl hover:bg-slate-50 transition-colors">
              <div className="size-14 rounded-2xl bg-slate-200 flex items-center justify-center font-bold text-[#0B39A8] shrink-0 shadow-sm">
                {displayName.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-extrabold">{displayName}</p>
                <p className="text-xs text-slate-500 font-normal mt-1">Logged morning BP</p>
                <span className="text-[10px] font-extrabold text-[#0B39A8] bg-[#EEF2FF] px-3 py-1 rounded-full mt-3 inline-block">10m ago</span>
              </div>
            </div>
            <div className="flex items-start gap-5 p-2 rounded-2xl hover:bg-slate-50 transition-colors">
              <div className="size-14 rounded-2xl bg-slate-800 text-white flex items-center justify-center font-bold shrink-0 shadow-sm">D</div>
              <div>
                <p className="text-sm font-extrabold">Dad</p>
                <p className="text-xs text-slate-500 font-normal mt-1">Lab results ready</p>
                <span className="text-[10px] font-extrabold text-slate-400 bg-slate-100 px-3 py-1 rounded-full mt-3 inline-block">2h ago</span>
              </div>
            </div>
            <div className="flex items-start gap-5 p-2 rounded-2xl hover:bg-slate-50 transition-colors">
              <div className="size-14 rounded-2xl bg-[#0B39A8] text-white flex items-center justify-center font-bold shrink-0 shadow-sm">M</div>
              <div>
                <p className="text-sm font-extrabold">Mom</p>
                <p className="text-xs text-slate-500 font-normal mt-1">Steps goal met (10k)</p>
                <span className="text-[10px] font-extrabold text-slate-400 bg-slate-100 px-3 py-1 rounded-full mt-3 inline-block">5h ago</span>
              </div>
            </div>
            <div className="flex items-start gap-5 p-2 rounded-2xl hover:bg-slate-50 transition-colors">
              <div className="size-14 rounded-2xl bg-[#EEF2FF] text-[#0B39A8] flex items-center justify-center shrink-0 shadow-sm">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-extrabold">Kids</p>
                <p className="text-xs text-slate-500 font-normal mt-1">Pediatric checkup set</p>
                <span className="text-[10px] font-extrabold text-[#F59E0B] bg-amber-50 px-3 py-1 rounded-full mt-3 inline-block">Tomorrow</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
