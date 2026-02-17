import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { medicationAPI } from '../services/api';
import useUrlState from '../hooks/useUrlState';
import {
  format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, addDays, addMonths,
  subDays, subMonths, isToday, eachDayOfInterval
} from 'date-fns';
import { Sunrise, Sun, Sunset, Moon } from 'react-feather';

const FEATHER_ICONS = {
  MORNING:   (props) => <Sunrise {...props} />,
  AFTERNOON: (props) => <Sun {...props} />,
  EVENING:   (props) => <Sunset {...props} />,
  NIGHT:     (props) => <Moon {...props} />,
};

/* ───────── Material Symbol helper ───────── */
const Icon = ({ name, className = '', style }) => (
  <span className={`material-symbols-outlined ${className}`} style={style}>{name}</span>
);

/* ====================== CONSTANTS ====================== */
const TIMING_PERIODS = {
  MORNING:   { label: 'Morning',   range: '06:00 AM - 11:59 AM', timings: ['PRE_BREAKFAST','POST_BREAKFAST'] },
  AFTERNOON: { label: 'Afternoon', range: '12:00 PM - 05:59 PM', timings: ['PRE_LUNCH','POST_LUNCH'] },
  EVENING:   { label: 'Evening',   range: '06:00 PM - 09:59 PM', timings: ['PRE_DINNER','POST_DINNER'] },
  NIGHT:     { label: 'Night',     range: '10:00 PM - 05:59 AM', timings: ['BEDTIME'] },
};

const TIMING_TO_PERIOD = {};
Object.entries(TIMING_PERIODS).forEach(([p, c]) => c.timings.forEach(t => { TIMING_TO_PERIOD[t] = p; }));

const TIMING_LABELS = {
  PRE_BREAKFAST: 'Before Breakfast', POST_BREAKFAST: 'After Breakfast',
  PRE_LUNCH: 'Before Lunch', POST_LUNCH: 'After Lunch',
  PRE_DINNER: 'Before Dinner', POST_DINNER: 'After Dinner',
  BEDTIME: 'Bedtime',
};

const TIMING_OPTIONS = [
  { value: 'PRE_BREAKFAST', label: 'Pre Breakfast' },
  { value: 'POST_BREAKFAST', label: 'Post Breakfast' },
  { value: 'PRE_LUNCH', label: 'Pre Lunch' },
  { value: 'POST_LUNCH', label: 'Post Lunch' },
  { value: 'PRE_DINNER', label: 'Pre Dinner' },
  { value: 'POST_DINNER', label: 'Post Dinner' },
  { value: 'BEDTIME', label: 'Bedtime' },
];

/* ====================== HELPERS ====================== */
const fmtApi = (d) => format(d, 'yyyy-MM-dd');

function getCurrentPeriod() {
  const h = new Date().getHours();
  if (h >= 6 && h < 12) return 'MORNING';
  if (h >= 12 && h < 18) return 'AFTERNOON';
  if (h >= 18 && h < 22) return 'EVENING';
  return 'NIGHT';
}

function isMedActiveOn(med, ds) {
  if (ds < med.startDate) return false;
  if (med.endDate && ds > med.endDate) return false;
  return true;
}

function isMedDueOn(med, ds) {
  if (!isMedActiveOn(med, ds)) return false;
  const date = new Date(ds + 'T12:00:00');
  const start = new Date(med.startDate + 'T12:00:00');
  switch (med.frequency) {
    case 'DAILY': return true;
    case 'WEEKLY': return date.getDay() === start.getDay();
    case 'BI_WEEKLY': { const diff = Math.round((date - start) / 864e5); return diff >= 0 && diff % 14 === 0; }
    case 'MONTHLY': return date.getDate() === Math.min(start.getDate(), new Date(date.getFullYear(), date.getMonth()+1, 0).getDate());
    case 'CUSTOM': return (med.customDays || []).includes(date.getDay());
    default: return false;
  }
}

const expectedDoses = (meds, ds) => meds.reduce((s, m) => s + (isMedDueOn(m, ds) ? (m.timings?.length || 0) : 0), 0);
const takenDoses = (logs, ds) => logs.filter(l => l.takenAt?.split('T')[0] === ds).length;
const logPeriod = (log) => {
  const h = parseInt(log.takenAt?.split('T')[1]?.split(':')[0] || '0');
  if (h >= 6 && h < 12) return 'MORNING';
  if (h >= 12 && h < 18) return 'AFTERNOON';
  if (h >= 18 && h < 22) return 'EVENING';
  return 'NIGHT';
};

/** Only count missed doses (not upcoming). Past dates = all untaken, today = only past-period untaken, future = 0  */
function missedDoses(meds, logs, ds) {
  const todayStr = fmtApi(new Date());
  if (ds > todayStr) return 0;
  if (ds < todayStr) return Math.max(0, expectedDoses(meds, ds) - takenDoses(logs, ds));
  // Today: only past periods count as missed
  const periods = Object.keys(TIMING_PERIODS);
  const curIdx = periods.indexOf(getCurrentPeriod());
  let pastSched = 0, pastTaken = 0;
  meds.forEach(m => {
    if (!isMedDueOn(m, ds)) return;
    (m.timings || []).forEach(t => { const p = TIMING_TO_PERIOD[t]; if (p && periods.indexOf(p) < curIdx) pastSched++; });
  });
  logs.filter(l => l.takenAt?.split('T')[0] === ds).forEach(l => {
    const p = l.timing ? TIMING_TO_PERIOD[l.timing] : logPeriod(l);
    if (p && periods.indexOf(p) < curIdx) pastTaken++;
  });
  return Math.max(0, pastSched - pastTaken);
}

function getWeekRange(date) {
  const s = startOfWeek(date, { weekStartsOn: 1 });
  return { start: s, end: addDays(s, 6), days: Array.from({ length: 7 }, (_, i) => addDays(s, i)) };
}

function formatRelDate(ds) {
  const today = fmtApi(new Date());
  const yest = fmtApi(subDays(new Date(), 1));
  if (ds === today) return 'Today';
  if (ds === yest) return 'Yesterday';
  try { return format(new Date(ds + 'T12:00:00'), 'EEE, MMM d'); } catch { return ds; }
}

function computeStreak(meds, logs) {
  let streak = 0, d = new Date(); d.setHours(0,0,0,0);
  for (let i = 0; i < 365; i++) {
    const ds = fmtApi(d);
    const exp = expectedDoses(meds, ds);
    if (exp === 0) { d = subDays(d, 1); continue; }
    if (takenDoses(logs, ds) >= exp) { streak++; d = subDays(d, 1); } else break;
  }
  return streak;
}

/* ====================== DoseHistoryTable ====================== */
function DoseHistoryTable({ title, logs }) {
  return (
    <section className="mt-8">
      <h3 className="text-sm font-extrabold text-slate-400 uppercase tracking-widest mb-6">{title}</h3>
      <div className="bg-white rounded-[28px] border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100">
              {['Date & Time','Status','Details','Notes'].map(h => (
                <th key={h} className="py-4 px-6 text-xs font-extrabold text-slate-400 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm font-medium">
            {logs.slice(0, 10).map(log => (
              <tr key={log.id} className="group hover:bg-slate-50 transition-colors">
                <td className="py-4 px-6">
                  <div className="font-bold text-slate-900">{formatRelDate(log.takenAt?.split('T')[0])}</div>
                  <div className="text-xs text-slate-500">{(() => { try { return format(new Date(log.takenAt), 'hh:mm a'); } catch { return ''; } })()}</div>
                </td>
                <td className="py-4 px-6">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-[#0B39A8]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0B39A8]" /> Taken
                  </span>
                </td>
                <td className="py-4 px-6">
                  <div className="font-bold text-slate-900">{log.medicineName} {log.dosage}</div>
                </td>
                <td className="py-4 px-6 text-slate-500">{log.notes || '—'}</td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr><td colSpan={4} className="py-8 text-center text-sm text-slate-400">No dose history for this period</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ====================== COMPONENT ====================== */
export default function Medications() {
  const { patient } = useAuth();
  const toast = useToast();

  /* ── State (persisted in URL) ── */
  const [activeTab, setActiveTab] = useUrlState('tab', 'day');
  const [selectedDate, setSelectedDate] = useUrlState('date', new Date(), { type: 'date' });
  const [allMeds, setAllMeds] = useState([]);
  const [doseLogs, setDoseLogs] = useState([]);
  const [selectedMed, setSelectedMed] = useState(null);
  const [medDoseLogs, setMedDoseLogs] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [addForm, setAddForm] = useState({
    medicineName: '', dosage: '', timings: [],
    startDate: fmtApi(new Date()), endDate: '', frequency: 'DAILY', notes: '',
    doctorName: '', clinicName: '', customDays: [],
  });

  /* ── Date range ── */
  const dateRange = useMemo(() => {
    const d = selectedDate;
    if (activeTab === 'day') return { from: fmtApi(d), to: fmtApi(d) };
    if (activeTab === 'week') { const w = getWeekRange(d); return { from: fmtApi(w.start), to: fmtApi(w.end) }; }
    if (activeTab === 'month') return { from: fmtApi(startOfMonth(d)), to: fmtApi(endOfMonth(d)) };
    return { from: fmtApi(subDays(new Date(), 90)), to: fmtApi(new Date()) };
  }, [selectedDate, activeTab]);

  /* ── Fetch ── */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [medsRes, logsRes] = await Promise.all([
        medicationAPI.listMy('ALL'),
        medicationAPI.allDoseHistory(dateRange.from, dateRange.to).catch(() => ({ data: [] })),
      ]);
      setAllMeds(medsRes.data || []);
      setDoseLogs(logsRes.data || []);
    } catch (e) {
      console.error('Fetch error:', e);
      try { const r = await medicationAPI.listMy('ALL'); setAllMeds(r.data || []); } catch {}
    } finally { setLoading(false); }
  }, [dateRange]);

  useEffect(() => { if (!selectedMed) fetchData(); }, [fetchData, selectedMed]);

  const fetchMedDetail = useCallback(async (med) => {
    try {
      const res = await medicationAPI.doseHistory(med.id, fmtApi(subDays(new Date(), 90)), fmtApi(new Date()));
      setMedDoseLogs(res.data || []);
    } catch { setMedDoseLogs([]); }
  }, []);

  useEffect(() => { if (selectedMed) fetchMedDetail(selectedMed); }, [selectedMed, fetchMedDetail]);

  /* ── Derived ── */
  const dueMeds = useMemo(() => {
    const ds = fmtApi(selectedDate);
    return allMeds.filter(m => isMedDueOn(m, ds));
  }, [allMeds, selectedDate]);

  const adherence = useMemo(() => {
    let totalExp = 0, totalTaken = 0, totalMissed = 0;
    const days = eachDayOfInterval({
      start: new Date(dateRange.from + 'T12:00:00'),
      end: new Date(dateRange.to + 'T12:00:00'),
    });
    days.forEach(d => {
      const ds = fmtApi(d);
      totalExp += expectedDoses(allMeds, ds);
      totalTaken += takenDoses(doseLogs, ds);
      totalMissed += missedDoses(allMeds, doseLogs, ds);
    });
    const pct = totalExp > 0 ? Math.round((totalTaken / totalExp) * 100) : 0;
    return { totalExp, totalTaken, totalMissed, pct };
  }, [allMeds, doseLogs, dateRange]);

  /* ── Handlers ── */
  const handleMarkDose = async (medId, timing) => {
    try {
      await medicationAPI.markDose(medId, { takenAt: format(new Date(), "yyyy-MM-dd'T'HH:mm:ss"), timing: timing || '', notes: '' });
      toast.success('Dose logged!');
      fetchData();
    } catch { toast.error('Failed to log dose'); }
  };

  const handleUnmarkDose = async (doseId) => {
    try {
      await medicationAPI.deleteDose(doseId);
      toast.success('Dose unmarked!');
      fetchData();
    } catch { toast.error('Failed to unmark dose'); }
  };

  const handleDelete = async (medId) => {
    if (!confirm('Delete this medication?')) return;
    try {
      await medicationAPI.delete(medId);
      toast.success('Medication deleted');
      if (selectedMed) setSelectedMed(null);
      fetchData();
    } catch { toast.error('Failed to delete'); }
  };

  const handleAddMedication = async () => {
    if (addForm.startDate < fmtApi(new Date())) {
      toast.error('Start date cannot be in the past');
      return;
    }
    try {
      await medicationAPI.create({
        patientId: patient?.id,
        medicineName: addForm.medicineName,
        dosage: addForm.dosage,
        timings: addForm.timings,
        startDate: addForm.startDate,
        endDate: addForm.endDate || null,
        frequency: addForm.frequency,
        customDays: addForm.frequency === 'CUSTOM' ? addForm.customDays : [],
        reminder: true,
        notes: addForm.notes || '',
        doctorName: addForm.doctorName || null,
        clinicName: addForm.clinicName || null,
      });
      toast.success('Medication added!');
      setShowAddModal(false);
      setAddForm({ medicineName: '', dosage: '', timings: [], startDate: fmtApi(new Date()), endDate: '', frequency: 'DAILY', notes: '', doctorName: '', clinicName: '', customDays: [] });
      fetchData();
    } catch { toast.error('Failed to add medication'); }
  };

  const navigateDate = (dir) => {
    setSelectedDate(prev => {
      if (activeTab === 'day') return dir > 0 ? addDays(prev, 1) : subDays(prev, 1);
      if (activeTab === 'week') return dir > 0 ? addDays(prev, 7) : subDays(prev, 7);
      return dir > 0 ? addMonths(prev, 1) : subMonths(prev, 1);
    });
  };

  const toggleTiming = (t) => {
    setAddForm(prev => ({
      ...prev,
      timings: prev.timings.includes(t) ? prev.timings.filter(x => x !== t) : [...prev.timings, t],
    }));
  };

  /* ── Loading ── */
  if (loading && allMeds.length === 0) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  /* ═══════════════════ MEDICATION DETAIL VIEW ═══════════════════ */
  if (selectedMed) {
    const med = selectedMed;
    const totalLogs = medDoseLogs.length;
    const days90 = eachDayOfInterval({ start: subDays(new Date(), 90), end: new Date() });
    let expected90 = 0;
    days90.forEach(d => { if (isMedDueOn(med, fmtApi(d))) expected90 += (med.timings?.length || 0); });
    const adherenceRate = expected90 > 0 ? ((totalLogs / expected90) * 100).toFixed(1) : 0;
    const streak = computeStreak([med], medDoseLogs);

    return (
      <div className="flex -m-4 sm:-m-5 md:-m-6 min-h-[calc(100vh-120px)]">
        <main className="flex-1 p-10 overflow-auto" style={{ backgroundColor: '#F8F9FB' }}>
          {/* Header */}
          <div className="mb-10 flex items-start gap-6">
            <button onClick={() => setSelectedMed(null)} className="w-14 h-14 flex items-center justify-center rounded-3xl bg-white border border-slate-100 text-slate-900 hover:bg-slate-50 transition-all shadow-sm">
              <Icon name="arrow_back" className="text-xl" />
            </button>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">{med.medicineName}</h1>
              </div>
              <p className="text-slate-400 text-lg font-medium">
                {med.dosage} &bull; {med.frequency?.toLowerCase()} &bull; {(med.timings || []).map(t => TIMING_LABELS[t] || t).join(', ')}
              </p>
            </div>
            <div className="ml-auto">
              <button onClick={() => handleDelete(med.id)} className="px-6 py-3 bg-white border border-slate-200 text-red-500 text-sm font-bold rounded-2xl hover:bg-red-50 transition-colors flex items-center gap-2">
                <Icon name="delete" className="text-lg" /> Delete
              </button>
            </div>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <div className="bg-white p-8 rounded-[28px] border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Adherence Rate</p>
              <span className="text-5xl font-extrabold text-slate-900">{adherenceRate}%</span>
              <div className="w-full h-2 bg-slate-50 rounded-full mt-6 overflow-hidden">
                <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${Math.min(adherenceRate, 100)}%` }} />
              </div>
            </div>
            <div className="bg-white p-8 rounded-[28px] border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Current Streak</p>
              <span className="text-5xl font-extrabold text-slate-900">{streak}</span>
              <span className="text-sm font-bold text-slate-500 ml-2">Days</span>
            </div>
            <div className="bg-white p-8 rounded-[28px] border border-slate-100 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Total Doses Logged</p>
              <span className="text-5xl font-extrabold text-slate-900">{totalLogs}</span>
              <span className="text-sm font-bold text-slate-500 ml-2">Doses</span>
              <p className="text-xs font-bold text-slate-400 mt-6">Started: {format(new Date(med.startDate + 'T12:00:00'), 'MMM d, yyyy')}</p>
            </div>
          </div>

          {/* Dose Ingestion History */}
          <div className="bg-white rounded-[28px] border border-slate-100 shadow-sm overflow-hidden">
            <div className="p-8 border-b border-slate-50">
              <h3 className="text-xl font-extrabold text-slate-900">Dose Ingestion History</h3>
            </div>
            <table className="w-full">
              <thead className="bg-slate-50/50">
                <tr>
                  {['Date & Time','Status','Details','Notes'].map(h => (
                    <th key={h} className="px-8 py-4 text-left text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {medDoseLogs.slice(0, 20).map(log => (
                  <tr key={log.id} className="hover:bg-slate-50/30 transition-colors">
                    <td className="px-8 py-6">
                      <p className="font-extrabold text-slate-900">{formatRelDate(log.takenAt.split('T')[0])}</p>
                      <p className="text-sm font-medium text-slate-400">{format(new Date(log.takenAt), 'hh:mm a')}</p>
                    </td>
                    <td className="px-8 py-6">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-[#0B39A8]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0B39A8]" /> Taken
                      </span>
                    </td>
                    <td className="px-8 py-6"><p className="text-sm font-bold text-slate-600">{med.dosage} Dose</p></td>
                    <td className="px-8 py-6"><p className="text-sm text-slate-500 italic">{log.notes || '—'}</p></td>
                  </tr>
                ))}
                {medDoseLogs.length === 0 && (
                  <tr><td colSpan={4} className="px-8 py-12 text-center text-sm text-slate-400">No dose history yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </main>

        {/* Detail Sidebar */}
        <aside className="w-[350px] flex-shrink-0 bg-white p-8 overflow-y-auto hidden lg:flex flex-col gap-6" style={{ scrollbarWidth: 'thin', scrollbarColor: '#E2E8F0 transparent' }}>
          <h3 className="text-sm font-extrabold text-slate-400 uppercase tracking-widest px-2">Prescription Details</h3>
          <div className="bg-blue-50/50 p-6 rounded-[28px] border border-blue-100/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center">
                <Icon name="medication" className="text-2xl" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#2563EB] uppercase tracking-wider">Medication</p>
                <p className="text-lg font-extrabold text-slate-900">{med.medicineName}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-blue-100">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Started</p>
                <p className="text-sm font-extrabold text-slate-800">{format(new Date(med.startDate + 'T12:00:00'), 'MMM d, yyyy')}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">End Date</p>
                <p className="text-sm font-extrabold text-slate-800">{med.endDate ? format(new Date(med.endDate + 'T12:00:00'), 'MMM d, yyyy') : 'Ongoing'}</p>
              </div>
            </div>
          </div>
          <div className="px-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Schedule</h4>
            <ul className="space-y-3">
              {(med.timings || []).map(t => (
                <li key={t} className="flex gap-3 items-center">
                  <span className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-[#2563EB]">
                    <Icon name="schedule" className="text-lg" />
                  </span>
                  <p className="text-sm font-medium text-slate-600">{TIMING_LABELS[t] || t}</p>
                </li>
              ))}
            </ul>
          </div>
          {/* Notes Section */}
          {med.notes && (
            <div className="px-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Notes</h4>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                <p className="text-sm text-slate-600 leading-relaxed">{med.notes}</p>
              </div>
            </div>
          )}
          {/* Prescribed By in detail */}
          {med.doctorName && (
            <div className="bg-[#0B39A8] p-8 rounded-[28px] text-white relative overflow-hidden shadow-2xl shadow-blue-900/20">
              <div className="relative z-10">
                <h3 className="text-xl font-extrabold mb-1">Prescribed By</h3>
                <p className="text-sm font-medium text-blue-200/80 mb-6 tracking-wide">{med.clinicName || 'Clinic'}</p>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden ring-2 ring-white/20 shadow-lg bg-white/10 flex items-center justify-center">
                    <Icon name="person" className="text-3xl text-white" />
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-white">{med.doctorName}</h4>
                  </div>
                </div>
              </div>
              <div className="absolute -right-10 -bottom-10 opacity-5">
                <Icon name="health_and_safety" style={{ fontSize: '160px' }} />
              </div>
            </div>
          )}
        </aside>
      </div>
    );
  }

  /* ═══════════════════ MAIN TRACKER ═══════════════════ */
  /* ── Header ── */
  const headerBlock = (
    <div className="mb-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Medication Tracker</h1>
          <p className="text-slate-400 text-sm font-medium mt-1">Granular daily dose monitoring</p>
        </div>
        <div className="flex items-center gap-3 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
          {['day','week','month'].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-6 py-2 text-sm rounded-xl transition-all ${activeTab === tab ? 'font-extrabold bg-[#0B39A8] text-white shadow-md shadow-blue-100' : 'font-bold text-slate-400 hover:text-slate-600'}`}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
          <div className="w-px h-4 bg-slate-200 mx-1" />
          <button onClick={() => setActiveTab('active')}
            className={`px-6 py-2 text-sm font-extrabold rounded-xl transition-all ${activeTab === 'active' ? 'bg-[#0B39A8] text-white shadow-md shadow-blue-100' : 'text-[#0B39A8] bg-blue-50'}`}>
            Active
          </button>
        </div>
      </div>

      {activeTab !== 'active' && (
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => navigateDate(-1)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white border border-slate-100 text-slate-400 hover:text-slate-900 transition-colors shadow-sm">
            <Icon name="chevron_left" />
          </button>
          <h2 className="text-xl font-extrabold text-slate-800">
            {activeTab === 'day' ? format(selectedDate, 'EEEE, MMM d, yyyy') :
             activeTab === 'week' ? `${format(getWeekRange(selectedDate).start, 'MMM d')} – ${format(getWeekRange(selectedDate).end, 'MMM d, yyyy')}` :
             format(selectedDate, 'MMMM yyyy')}
          </h2>
          <button onClick={() => navigateDate(1)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white border border-slate-100 text-slate-400 hover:text-slate-900 transition-colors shadow-sm">
            <Icon name="chevron_right" />
          </button>
        </div>
      )}
    </div>
  );

  /* ═══════════════════ DAY VIEW ═══════════════════ */
  const renderDayView = () => {
    const ds = fmtApi(selectedDate);
    const currentPeriod = getCurrentPeriod();
    const viewToday = isToday(selectedDate);
    const periods = Object.keys(TIMING_PERIODS);
    const currentIdx = periods.indexOf(currentPeriod);

    const periodMeds = {};
    periods.forEach(p => { periodMeds[p] = []; });
    dueMeds.forEach(med => {
      (med.timings || []).forEach(t => {
        const p = TIMING_TO_PERIOD[t];
        if (p) periodMeds[p].push({ ...med, timing: t });
      });
    });

    return (
      <div className="space-y-12">
        {periods.map(period => {
          const cfg = TIMING_PERIODS[period];
          const meds = periodMeds[period];
          const pIdx = periods.indexOf(period);
          const isPast = viewToday && pIdx < currentIdx;
          const isCurrent = viewToday && pIdx === currentIdx;

          return (
            <section key={period}>
              <div className="flex items-center mb-6">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0B39A8] flex items-center justify-center mr-4">
                  {FEATHER_ICONS[period]({ size: 20, strokeWidth: 2 })}
                </div>
                <h3 className="text-lg font-extrabold text-slate-800 uppercase tracking-widest">{cfg.label}</h3>
                <span className="text-xs font-bold text-slate-400 ml-auto tracking-wide">{cfg.range}</span>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {meds.length === 0 && (
                  <div className="bg-white/60 p-6 rounded-[28px] text-center">
                    <p className="text-sm text-slate-400">No medications scheduled</p>
                  </div>
                )}

                {meds.map((med, idx) => {
                  const medLogs = doseLogs.filter(l => l.medicationId === med.id && l.takenAt?.split('T')[0] === ds && (!l.timing || l.timing === med.timing));
                  const taken = medLogs.length > 0;
                  const doseLog = medLogs[0];
                  const missed = !taken && (isPast || (!viewToday && new Date(ds + 'T23:59:59') < new Date()));
                  const upcoming = !taken && !missed;

                  /* ── TAKEN ── */
                  if (taken && doseLog) {
                    return (
                      <div key={`${med.id}-${med.timing}-${idx}`}
                        className="bg-white p-6 rounded-[28px] border border-slate-100 shadow-sm flex items-center hover:border-blue-200 transition-colors group relative">
                        <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center text-[#0B39A8] mr-5 flex-shrink-0">
                          <Icon name="check_circle" className="text-3xl font-bold filled-icon" />
                        </div>
                        <div className="flex-1 min-w-0 mr-6">
                          <h4 className="font-extrabold text-slate-900 text-lg">{med.medicineName} {med.dosage}</h4>
                          <p className="text-sm font-bold text-slate-400 mt-0.5">{TIMING_LABELS[med.timing]}</p>
                        </div>
                        <div className="text-right mr-6 flex-shrink-0">
                          <p className="text-xs font-extrabold text-[#0B39A8] uppercase tracking-wider mb-1">Taken</p>
                          <p className="text-sm font-bold text-slate-500">at {format(new Date(doseLog.takenAt), 'h:mm a')}</p>
                        </div>
                        <button onClick={() => setSelectedMed(med)} className="w-10 h-10 flex items-center justify-center rounded-full border border-slate-100 text-[#0B39A8] hover:bg-blue-50 transition-colors flex-shrink-0">
                          <Icon name="info" className="text-lg" />
                        </button>
                        {/* Unmark tooltip on hover */}
                        <button onClick={(e) => { e.stopPropagation(); handleUnmarkDose(doseLog.id); }}
                          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity px-3 py-1.5 bg-red-50 text-red-500 text-xs font-bold rounded-lg hover:bg-red-100 flex items-center gap-1">
                          <Icon name="undo" className="text-sm" /> Unmark
                        </button>
                      </div>
                    );
                  }

                  /* ── MISSED / CURRENT ── */
                  if (missed || isCurrent) {
                    return (
                      <div key={`${med.id}-${med.timing}-${idx}`}
                        className="bg-white p-6 rounded-[28px] border border-slate-100 shadow-sm flex items-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-slate-300"></div>
                        <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 mr-5 flex-shrink-0">
                          <Icon name="cancel" className="text-3xl font-bold" />
                        </div>
                        <div className="flex-1 min-w-0 mr-6">
                          <h4 className="font-extrabold text-slate-900 text-lg">{med.medicineName} {med.dosage}</h4>
                          <p className="text-sm font-bold text-slate-400 mt-0.5">{TIMING_LABELS[med.timing]?.toLowerCase()}</p>
                        </div>
                        <div className="text-right mr-6 flex-shrink-0">
                          <p className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1">{missed ? 'Missed' : 'Pending'}</p>
                          <p className="text-sm font-bold text-slate-500">Due at {(() => {
                            const t = med.timing;
                            if (t === 'PRE_BREAKFAST') return '7:00 AM';
                            if (t === 'POST_BREAKFAST') return '9:00 AM';
                            if (t === 'PRE_LUNCH') return '12:00 PM';
                            if (t === 'POST_LUNCH') return '1:00 PM';
                            if (t === 'PRE_DINNER') return '7:00 PM';
                            if (t === 'POST_DINNER') return '8:00 PM';
                            return '10:00 PM';
                          })()}</p>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <button onClick={() => handleMarkDose(med.id, med.timing)}
                            className="px-8 py-3 bg-[#0B39A8] text-white text-xs font-extrabold rounded-xl hover:bg-blue-800 transition-colors shadow-lg shadow-blue-100">
                            LOG NOW
                          </button>
                          <button onClick={() => setSelectedMed(med)} className="w-10 h-10 flex items-center justify-center rounded-full border border-slate-200 text-[#0B39A8] hover:bg-blue-50 transition-colors bg-slate-50">
                            <Icon name="info" className="text-lg" />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  /* ── UPCOMING ── */
                  return (
                    <div key={`${med.id}-${med.timing}-${idx}`}
                      className="p-6 rounded-[28px] flex items-center" style={{ backgroundColor: 'rgba(241,245,249,0.5)' }}>
                      <div className="w-14 h-14 bg-white/50 rounded-2xl flex items-center justify-center text-slate-300 mr-5 flex-shrink-0">
                        <Icon name="schedule" className="text-3xl font-medium" />
                      </div>
                      <div className="flex-1 min-w-0 mr-6 opacity-40">
                        <h4 className="font-bold text-slate-700 text-lg tracking-tight">{med.medicineName} {med.dosage}</h4>
                        <p className="text-sm font-medium text-slate-500 mt-0.5">{TIMING_LABELS[med.timing]?.toLowerCase()}</p>
                      </div>
                      <div className="text-right mr-6 flex-shrink-0 opacity-40">
                        <p className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-1">Upcoming</p>
                        <p className="text-sm font-medium text-slate-400">at {(() => {
                          const t = med.timing;
                          if (t === 'PRE_BREAKFAST') return '7:00 AM';
                          if (t === 'POST_BREAKFAST') return '9:00 AM';
                          if (t === 'PRE_LUNCH') return '12:00 PM';
                          if (t === 'POST_LUNCH') return '1:00 PM';
                          if (t === 'PRE_DINNER') return '7:00 PM';
                          if (t === 'POST_DINNER') return '8:00 PM';
                          return '10:00 PM';
                        })()}</p>
                      </div>
                      <button onClick={() => setSelectedMed(med)} className="w-10 h-10 flex items-center justify-center rounded-full border border-slate-200/60 text-slate-400 bg-white/50 hover:bg-white transition-colors flex-shrink-0">
                        <Icon name="info" className="text-lg" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        <DoseHistoryTable title="Dose History" logs={doseLogs} />
      </div>
    );
  };

  /* ═══════════════════ WEEK VIEW ═══════════════════ */
  const renderWeekView = () => {
    const week = getWeekRange(selectedDate);
    const dayLabels = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

    return (
      <div className="space-y-8">
        <section>
          <h3 className="text-sm font-extrabold text-slate-400 uppercase tracking-widest mb-6">Weekly Overview</h3>
          <div className="grid grid-cols-7 gap-4">
            {week.days.map((day, i) => {
              const ds = fmtApi(day);
              const exp = expectedDoses(allMeds, ds);
              const taken = takenDoses(doseLogs, ds);
              const today = isToday(day);
              const future = day > new Date() && !today;
              const pct = exp > 0 ? taken / exp : 0;
              const done = taken >= exp && exp > 0;
              const strokeOff = 125.6 * (1 - pct);
              const strokeClr = done ? '#0B39A8' : pct > 0 ? '#93C5FD' : '#E2E8F0';

              return (
                <div key={i} onClick={() => { setSelectedDate(day); setActiveTab('day'); }}
                  className={`bg-white p-4 rounded-[28px] border shadow-sm flex flex-col items-center cursor-pointer transition-all
                    ${today ? 'ring-2 ring-blue-500 ring-offset-2 border-slate-100' : 'border-slate-100 hover:border-blue-200'}
                    ${future ? 'opacity-60' : ''}`}>
                  <span className={`text-xs font-bold uppercase mb-2 ${today ? 'text-[#0B39A8]' : 'text-slate-400'}`}>{dayLabels[i]}</span>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold mb-4
                    ${today ? 'bg-[#0B39A8] text-white' : 'bg-slate-100 text-slate-600'}`}>
                    {format(day, 'd')}
                  </div>
                  {!future ? (
                    <>
                      <div className="relative w-12 h-12 mb-3">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle cx="24" cy="24" r="20" fill="transparent" stroke="#F1F5F9" strokeWidth="4" />
                          <circle cx="24" cy="24" r="20" fill="transparent" stroke={strokeClr} strokeWidth="4"
                            strokeDasharray="125.6" strokeDashoffset={strokeOff} />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          {done ? <Icon name="check" className="text-[#0B39A8] text-lg" /> : <span className="text-xs font-bold text-slate-700">{taken}/{exp}</span>}
                        </div>
                      </div>
                      <p className="text-xs font-extrabold text-slate-800">{taken}/{exp}</p>
                      <p className="text-[10px] font-bold text-slate-400">{today ? 'Today' : 'Done'}</p>
                    </>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-full border-2 border-slate-100 border-dashed mb-3 flex items-center justify-center">
                        <Icon name="schedule" className="text-slate-300" />
                      </div>
                      <p className="text-xs font-extrabold text-slate-800">0/{exp}</p>
                      <p className="text-[10px] font-bold text-slate-400">Upcoming</p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        <DoseHistoryTable title="Weekly Dose History" logs={doseLogs} />
      </div>
    );
  };

  /* ═══════════════════ MONTH VIEW ═══════════════════ */
  const renderMonthView = () => {
    const mStart = startOfMonth(selectedDate);
    const mEnd = endOfMonth(selectedDate);
    const calStart = startOfWeek(mStart, { weekStartsOn: 1 });
    const calEnd = endOfWeek(mEnd, { weekStartsOn: 1 });
    const calDays = eachDayOfInterval({ start: calStart, end: calEnd });

    return (
      <div>
        <div className="bg-white rounded-[28px] border border-slate-100 shadow-sm p-6 mb-12">
          <div className="grid grid-cols-7 mb-4">
            {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => (
              <div key={d} className="text-center text-xs font-extrabold text-slate-400 uppercase tracking-widest py-2">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {calDays.map((day, i) => {
              const ds = fmtApi(day);
              const inMonth = day.getMonth() === selectedDate.getMonth();
              const today = isToday(day);
              const exp = inMonth ? expectedDoses(allMeds, ds) : 0;
              const taken = inMonth ? takenDoses(doseLogs, ds) : 0;
              const isPast = day < new Date() && !today;
              const badge = taken >= exp && exp > 0 ? 'bg-blue-50 text-[#0B39A8]' :
                            taken > 0 ? 'bg-blue-50/60 text-blue-500' :
                            isPast && exp > 0 ? 'bg-slate-100 text-slate-500' : 'bg-slate-50 text-slate-400';

              return (
                <div key={i} onClick={() => { if (inMonth) { setSelectedDate(day); setActiveTab('day'); } }}
                  className={`h-28 rounded-xl p-3 border flex flex-col justify-between transition-colors
                    ${!inMonth ? 'bg-slate-50/50 border-slate-50 opacity-50' :
                      today ? 'bg-blue-50 ring-2 ring-blue-200 border-blue-100' :
                      'bg-white hover:bg-blue-50 border-slate-100 cursor-pointer'}`}>
                  <span className={`text-sm ${today ? 'font-extrabold text-[#0B39A8]' : inMonth ? 'font-bold text-slate-700' : 'text-slate-400'}`}>
                    {format(day, 'd')}
                  </span>
                  {inMonth && exp > 0 && (
                    <span className={`text-xs font-extrabold px-2 py-0.5 rounded-md self-end ${badge}`}>{taken}/{exp}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <DoseHistoryTable title="Recent Dose History" logs={doseLogs} />
      </div>
    );
  };

  /* ═══════════════════ ACTIVE VIEW ═══════════════════ */
  const renderActiveView = () => {
    const today = fmtApi(new Date());
    const activeMedsList = allMeds.filter(m => isMedActiveOn(m, today));
    const from30 = subDays(new Date(), 30);
    const days30 = eachDayOfInterval({ start: from30, end: new Date() });

    const medAdh = activeMedsList.map(med => {
      let exp = 0, taken = 0;
      days30.forEach(d => {
        const ds = fmtApi(d);
        if (isMedDueOn(med, ds)) {
          exp += (med.timings?.length || 0);
          taken += doseLogs.filter(l => l.medicationId === med.id && l.takenAt?.split('T')[0] === ds).length;
        }
      });
      return { ...med, adherencePct: exp > 0 ? Math.round((taken / exp) * 100) : 0 };
    }).sort((a, b) => b.adherencePct - a.adherencePct);

    return (
      <div className="space-y-6">
        {medAdh.map(med => {
          const adhClr = med.adherencePct >= 90 ? 'text-green-600' : med.adherencePct >= 70 ? 'text-orange-500' : 'text-red-500';
          return (
            <div key={med.id} onClick={() => setSelectedMed(med)}
              className="bg-white p-6 rounded-[28px] border border-slate-100 shadow-sm flex items-start hover:border-blue-200 transition-all cursor-pointer">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#0B39A8] flex items-center justify-center mr-6">
                <Icon name="medication" className="text-3xl" />
              </div>
              <div className="flex-1 grid grid-cols-12 gap-6 items-center">
                <div className="col-span-4">
                  <h4 className="font-extrabold text-slate-900 text-xl mb-1">{med.medicineName}</h4>
                  <p className="text-sm font-bold text-slate-400">{med.dosage}</p>
                  <div className="mt-3 flex items-center gap-2 flex-wrap">
                    <span className="bg-blue-50 text-[#0B39A8] text-xs px-2.5 py-1 rounded-full font-bold">{med.frequency}</span>
                  </div>
                </div>
                <div className="col-span-4 border-l border-slate-100 pl-6">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Schedule</p>
                  <p className="text-sm font-bold text-slate-900">{(med.timings || []).map(t => TIMING_LABELS[t]).join(', ')}</p>
                </div>
                <div className="col-span-4 flex justify-end">
                  <div className="text-right">
                    <p className={`text-3xl font-extrabold ${adhClr}`}>{med.adherencePct}%</p>
                    <p className={`text-xs font-bold uppercase ${adhClr}`}>Adherence</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {activeMedsList.length === 0 && (
          <div className="bg-white/70 p-12 rounded-[28px] text-center">
            <Icon name="medication" className="text-5xl text-slate-300 mb-2" />
            <p className="text-lg font-bold text-slate-600">No active medications</p>
            <p className="text-sm text-slate-400 mt-1">Add your first medication to start tracking</p>
            <button onClick={() => setShowAddModal(true)} className="mt-4 px-6 py-2 bg-[#0B39A8] text-white text-sm font-bold rounded-xl hover:bg-blue-800 transition-colors">Add Medication</button>
          </div>
        )}
        <DoseHistoryTable title="Recent Dose History" logs={doseLogs} />
      </div>
    );
  };

  /* ═══════════════════ SIDEBAR ═══════════════════ */
  const FLOATING_CARD = "bg-white rounded-3xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-slate-100";

  const renderSidebar = () => {
    if (activeTab === 'active') return renderActiveSidebar();

    const label = activeTab === 'day' ? 'Daily' : activeTab === 'week' ? 'Weekly' : 'Monthly';
    const viewLabel = activeTab === 'day' ? 'Daily View' : activeTab === 'week' ? 'Weekly View' : 'Monthly View';

    /* ── Distribution data ── */
    let distLabels = [], distSched = [], distTaken = [];
    if (activeTab === 'day') {
      const ds = fmtApi(selectedDate);
      const sched = {}, tk = {};
      Object.keys(TIMING_PERIODS).forEach(p => { sched[p] = 0; tk[p] = 0; });
      dueMeds.forEach(m => (m.timings || []).forEach(t => { const p = TIMING_TO_PERIOD[t]; if (p) sched[p]++; }));
      doseLogs.filter(l => l.takenAt?.split('T')[0] === ds).forEach(l => { const p = l.timing ? TIMING_TO_PERIOD[l.timing] : logPeriod(l); if (p) tk[p]++; });
      distLabels = ['Morn', 'Aft', 'Eve', 'Night'];
      distSched = [sched.MORNING, sched.AFTERNOON, sched.EVENING, sched.NIGHT];
      distTaken = [tk.MORNING, tk.AFTERNOON, tk.EVENING, tk.NIGHT];
    } else if (activeTab === 'week') {
      const week = getWeekRange(selectedDate);
      distLabels = ['M','T','W','T','F','S','S'];
      distSched = week.days.map(d => expectedDoses(allMeds, fmtApi(d)));
      distTaken = week.days.map(d => takenDoses(doseLogs, fmtApi(d)));
    } else {
      const mS = startOfMonth(selectedDate), mE = endOfMonth(selectedDate);
      const weeks = [];
      let ws = startOfWeek(mS, { weekStartsOn: 1 });
      while (ws <= mE) {
        const we = addDays(ws, 6);
        weeks.push({ start: ws > mS ? ws : mS, end: we < mE ? we : mE });
        ws = addDays(ws, 7);
      }
      distLabels = weeks.map((_, i) => `Wk ${i + 1}`);
      distSched = weeks.map(w => eachDayOfInterval({ start: w.start, end: w.end }).reduce((s, d) => s + expectedDoses(allMeds, fmtApi(d)), 0));
      distTaken = weeks.map(w => eachDayOfInterval({ start: w.start, end: w.end }).reduce((s, d) => s + takenDoses(doseLogs, fmtApi(d)), 0));
    }
    const maxVal = Math.max(...distSched, 1);

    return (
      <>
        {/* ── Daily Summary floating card ── */}
        <div className={`${FLOATING_CARD} p-6`}>
          <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-6">{label} Summary</h3>
          <div className="space-y-4">
            {/* Total Taken */}
            <div className="bg-blue-50 p-5 rounded-2xl border border-blue-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-[#0B39A8] uppercase tracking-wider block mb-1">Total Taken</span>
                <div className="text-2xl font-extrabold text-[#0B39A8]">{adherence.totalTaken} <span className="text-xs font-medium opacity-60">/ {adherence.totalExp} doses</span></div>
              </div>
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <Icon name="check_circle" className="text-[#0B39A8] text-xl filled-icon" />
              </div>
            </div>
            {/* Missed + Score side by side */}
            <div className="flex gap-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Missed</span>
                <div className="text-xl font-extrabold text-slate-800">{adherence.totalMissed}</div>
              </div>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Score</span>
                <div className="text-xl font-extrabold text-slate-800">{adherence.pct}%</div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Dose Distribution floating card ── */}
        <div className={`${FLOATING_CARD} p-6`}>
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-widest">Dose Distribution</h3>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{viewLabel}</span>
          </div>
          <div className="h-[140px] flex items-end justify-between px-2 gap-4 mb-6">
            {distLabels.map((lbl, i) => {
              const s = distSched[i] || 0;
              const t = distTaken[i] || 0;
              const barH = s > 0 ? Math.max((s / maxVal) * 100, 20) : 0;
              const fillH = s > 0 ? (t / s) * 100 : 0;
              const isEmpty = s === 0;
              return (
                <div key={i} className="flex flex-col items-center gap-3 w-full h-full justify-end group cursor-pointer">
                  <div className="w-full h-full flex flex-col justify-end relative rounded-t-lg overflow-hidden" style={{ minHeight: '100%' }}>
                    {isEmpty ? (
                      <div className="w-full bg-slate-100 rounded-t-lg" style={{ height: '20%' }} />
                    ) : (
                      <div className="w-full bg-[#93C5FD] rounded-t-lg relative" style={{ height: `${barH}%` }}>
                        <div className="absolute bottom-0 left-0 w-full bg-[#0B39A8] rounded-t-lg" style={{ height: `${fillH}%` }} />
                      </div>
                    )}
                  </div>
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase">{lbl}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-center gap-6 pt-2 border-t border-slate-50">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-[#0B39A8]" />
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">Taken</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-[#93C5FD]" />
              <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">Scheduled</span>
            </div>
          </div>
        </div>

        {/* ── New Prescription royal blue card ── */}
        <div className="bg-[#0B39A8] p-8 rounded-3xl text-white relative overflow-hidden shadow-xl shadow-blue-900/20 flex-shrink-0">
          <div className="relative z-10">
            <div className="flex items-start gap-4 mb-8">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center flex-shrink-0">
                <Icon name="add" className="text-[#0B39A8] text-3xl font-bold" />
              </div>
              <div className="mt-1">
                <h3 className="text-lg font-bold tracking-tight leading-tight">New Prescription?</h3>
                <p className="text-blue-200 text-sm font-medium mt-1">Add it to your tracker now.</p>
              </div>
            </div>
            <button onClick={() => setShowAddModal(true)}
              className="w-full py-4 px-5 rounded-2xl bg-white text-[#0B39A8] flex items-center justify-center gap-3 cursor-pointer hover:bg-blue-50 transition-all shadow-lg">
              <span className="text-sm font-bold tracking-tight">Add Medication</span>
            </button>
          </div>
          <div className="absolute -right-8 -bottom-8 opacity-[0.05]">
            <Icon name="medical_services" style={{ fontSize: '140px' }} />
          </div>
        </div>
      </>
    );
  };

  /* ── Active sidebar ── */
  const renderActiveSidebar = () => {
    const today = fmtApi(new Date());
    const actives = allMeds.filter(m => isMedActiveOn(m, today));
    const from30 = subDays(new Date(), 30);
    const days30 = eachDayOfInterval({ start: from30, end: new Date() });
    let tExp = 0, tTaken = 0;
    days30.forEach(d => { const ds = fmtApi(d); tExp += expectedDoses(allMeds, ds); tTaken += takenDoses(doseLogs, ds); });
    const overallPct = tExp > 0 ? Math.round((tTaken / tExp) * 100) : 0;

    const medAdh = actives.map(med => {
      let exp = 0, taken = 0;
      days30.forEach(d => {
        const ds = fmtApi(d);
        if (isMedDueOn(med, ds)) { exp += (med.timings?.length || 0); taken += doseLogs.filter(l => l.medicationId === med.id && l.takenAt?.split('T')[0] === ds).length; }
      });
      return { name: med.medicineName, pct: exp > 0 ? Math.round((taken / exp) * 100) : 0 };
    }).sort((a, b) => b.pct - a.pct).slice(0, 5);

    return (
      <>
        <div className="bg-[#0B39A8] p-8 rounded-3xl text-white relative overflow-hidden shadow-xl shadow-blue-900/20">
          <div className="relative z-10">
            <p className="text-blue-200 text-sm font-bold mb-1">Overall Adherence</p>
            <span className="text-5xl font-extrabold">{overallPct}%</span>
            <div className="h-1.5 w-full bg-blue-900/30 rounded-full overflow-hidden mt-6">
              <div className="h-full bg-white rounded-full" style={{ width: `${overallPct}%` }} />
            </div>
          </div>
        </div>
        <div className={`${FLOATING_CARD} p-6`}>
          <h4 className="text-sm font-extrabold text-slate-800 mb-4">Highest Adherence</h4>
          <div className="space-y-4">
            {medAdh.map((m, i) => {
              const barClr = m.pct >= 90 ? 'bg-green-500' : m.pct >= 70 ? 'bg-[#2563EB]' : 'bg-orange-400';
              const txtClr = m.pct >= 90 ? 'text-green-600' : m.pct >= 70 ? 'text-[#0B39A8]' : 'text-orange-500';
              return (
                <div key={i}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-slate-900 text-sm">{m.name}</span>
                    <span className={`font-extrabold text-sm ${txtClr}`}>{m.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${barClr}`} style={{ width: `${m.pct}%` }} />
                  </div>
                </div>
              );
            })}
            {medAdh.length === 0 && <p className="text-sm text-slate-400">No active medications</p>}
          </div>
        </div>
        {/* New Prescription */}
        <div className="bg-[#0B39A8] p-8 rounded-3xl text-white relative overflow-hidden shadow-xl shadow-blue-900/20 flex-shrink-0">
          <div className="relative z-10">
            <div className="flex items-start gap-4 mb-8">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center flex-shrink-0">
                <Icon name="add" className="text-[#0B39A8] text-3xl font-bold" />
              </div>
              <div className="mt-1">
                <h3 className="text-lg font-bold tracking-tight leading-tight">New Prescription?</h3>
                <p className="text-blue-200 text-sm font-medium mt-1">Add it to your tracker now.</p>
              </div>
            </div>
            <button onClick={() => setShowAddModal(true)}
              className="w-full py-4 px-5 rounded-2xl bg-white text-[#0B39A8] flex items-center justify-center gap-3 cursor-pointer hover:bg-blue-50 transition-all shadow-lg">
              <span className="text-sm font-bold tracking-tight">Add Medication</span>
            </button>
          </div>
          <div className="absolute -right-8 -bottom-8 opacity-[0.05]">
            <Icon name="medical_services" style={{ fontSize: '140px' }} />
          </div>
        </div>
      </>
    );
  };

  /* ═══════════════════ ADD MEDICATION MODAL ═══════════════════ */
  const addModal = showAddModal && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && setShowAddModal(false)}
      onKeyDown={(e) => e.key === 'Escape' && setShowAddModal(false)}>
      <div className="bg-white rounded-2xl w-full max-w-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        style={{ scrollbarWidth: 'thin', scrollbarColor: '#CBD5E1 transparent' }}
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-bold text-slate-900">Add Medication</h2>
          <button onClick={() => setShowAddModal(false)} className="p-2 rounded-lg hover:bg-gray-100">
            <Icon name="close" className="text-xl text-slate-500" />
          </button>
        </div>
        <p className="text-sm text-slate-400 mb-5">Fill in the medication details below.</p>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Medicine Name *</label>
              <input type="text" value={addForm.medicineName} onChange={e => setAddForm(p => ({ ...p, medicineName: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-300 outline-none" placeholder="e.g. Metformin" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Dosage *</label>
              <input type="text" value={addForm.dosage} onChange={e => setAddForm(p => ({ ...p, dosage: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-300 outline-none" placeholder="e.g. 500mg" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Timings *</label>
            <div className="flex flex-wrap gap-2">
              {TIMING_OPTIONS.map(t => (
                <button key={t.value} onClick={() => toggleTiming(t.value)} type="button"
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${addForm.timings.includes(t.value) ? 'bg-[#0B39A8] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Start Date *</label>
              <input type="date" value={addForm.startDate} min={fmtApi(new Date())} onChange={e => setAddForm(p => ({ ...p, startDate: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-300 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">End Date</label>
              <input type="date" value={addForm.endDate} onChange={e => setAddForm(p => ({ ...p, endDate: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-300 outline-none" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Frequency</label>
              <select value={addForm.frequency} onChange={e => setAddForm(p => ({ ...p, frequency: e.target.value, customDays: [] }))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-300 outline-none bg-white">
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="BI_WEEKLY">Bi-Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="CUSTOM">Custom Days</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Doctor Name</label>
              <input type="text" value={addForm.doctorName} onChange={e => setAddForm(p => ({ ...p, doctorName: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-300 outline-none" placeholder="e.g. Dr. Sarah Johnson" />
            </div>
          </div>
          {addForm.frequency === 'CUSTOM' && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Select Days *</label>
              <div className="flex flex-wrap gap-2">
                {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day, idx) => (
                  <button key={day} type="button"
                    onClick={() => setAddForm(p => ({ ...p, customDays: p.customDays.includes(idx) ? p.customDays.filter(d => d !== idx) : [...p.customDays, idx] }))}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${addForm.customDays.includes(idx) ? 'bg-[#0B39A8] text-white border-[#0B39A8]' : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'}`}>
                    {day}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Clinic / Hospital</label>
              <input type="text" value={addForm.clinicName} onChange={e => setAddForm(p => ({ ...p, clinicName: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-300 outline-none" placeholder="e.g. City Hospital" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Notes</label>
              <input type="text" value={addForm.notes} onChange={e => setAddForm(p => ({ ...p, notes: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-100 focus:border-blue-300 outline-none" placeholder="Optional notes" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowAddModal(false)}
              className="flex-1 px-4 py-2.5 rounded-xl font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button onClick={handleAddMedication}
              disabled={!addForm.medicineName || !addForm.dosage || addForm.timings.length === 0 || (addForm.frequency === 'CUSTOM' && addForm.customDays.length === 0)}
              className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-white bg-[#0B39A8] hover:bg-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
              Add Medication
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ LAYOUT ═══════════════════ */
  return (
    <div className="flex -m-4 sm:-m-5 md:-m-6 min-h-[calc(100vh-120px)]">
      <main className="flex-1 p-10 overflow-auto min-w-0" style={{ backgroundColor: '#F4F7FA' }}>
        {headerBlock}
        {activeTab === 'day' && renderDayView()}
        {activeTab === 'week' && renderWeekView()}
        {activeTab === 'month' && renderMonthView()}
        {activeTab === 'active' && renderActiveView()}
      </main>
      <aside className="w-[380px] flex-shrink-0 p-8 overflow-y-auto hidden lg:flex flex-col gap-6" style={{ backgroundColor: 'transparent', scrollbarWidth: 'thin', scrollbarColor: '#CBD5E1 transparent' }}>
        {renderSidebar()}
      </aside>
      {addModal}
    </div>
  );
}
