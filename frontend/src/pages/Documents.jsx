import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useUrlState from '../hooks/useUrlState';
import {
  labReportsAPI,
  prescriptionsAPI,
  vaccinationsAPI,
  insuranceCardsAPI,
  dischargeSummariesAPI,
  otherDocumentsAPI
} from '../services/api';
import { ConfirmModal } from '../components/common/FilterBar';
import { X } from 'lucide-react';
import { format } from 'date-fns';

/* ───────── Material Symbol helper ───────── */
const MIcon = ({ name, className = '', style, filled = false }) => (
  <span
    className={`material-symbols-outlined ${filled ? 'filled-icon' : ''} ${className}`}
    style={style}
  >
    {name}
  </span>
);

/* ───────── Category → icon mapping (all icons render in Jivvon blue) ───────── */
const CAT_ICON = {
  PRESCRIPTION: 'prescriptions',
  LAB_REPORT: 'science',
  DISCHARGE_SUMMARY: 'description',
  VACCINATION: 'vaccines',
  INSURANCE: 'shield',
  OTHER: 'folder_open',
};

const CATEGORIES = [
  { id: 'ALL', label: 'All Categories' },
  { id: 'PRESCRIPTION', label: 'Prescriptions' },
  { id: 'LAB_REPORT', label: 'Lab Reports' },
  { id: 'DISCHARGE_SUMMARY', label: 'Discharge Summaries' },
  { id: 'VACCINATION', label: 'Vaccination Records' },
  { id: 'INSURANCE', label: 'Insurance' },
  { id: 'OTHER', label: 'Other' },
];

const SORT_OPTIONS = [
  { value: 'date-desc', label: 'Date ↓' },
  { value: 'date-asc', label: 'Date ↑' },
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
];

const LAB_CATEGORIES = [
  { value: 'BLOOD_TEST', label: 'Blood Test' },
  { value: 'URINE_TEST', label: 'Urine Test' },
  { value: 'IMAGING', label: 'Imaging' },
  { value: 'BIOPSY', label: 'Biopsy' },
  { value: 'OTHER', label: 'Other' },
];

/* ───────── Helpers ───────── */
const fmtSize = (bytes) => {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const fmtDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    // Check if the date string contains time info (has hours/minutes)
    const hasTime = dateStr.includes('T') || dateStr.includes(':');
    if (hasTime) {
      return format(d, 'MMM dd, yyyy') + ' • ' + format(d, 'hh:mm a');
    }
    return format(d, 'MMM dd, yyyy');
  } catch { return dateStr; }
};

const initials = (name) => {
  if (!name) return '?';
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

const getFileTypeDescription = (mimeType) => {
  if (!mimeType) return 'Document';
  const map = {
    'application/pdf': 'PDF Document',
    'image/jpeg': 'JPEG Image',
    'image/jpg': 'JPEG Image',
    'image/png': 'PNG Image',
  };
  return map[mimeType] || mimeType.split('/')[1]?.toUpperCase() || 'Document';
};

const catIcon = (type) => CAT_ICON[type] || 'description';

/* =================================================================== */
/*  MAIN COMPONENT                                                      */
/* =================================================================== */
export default function Documents() {
  const { patient } = useAuth();
  const toast = useToast();

  /* ── State ── */
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [sortBy, setSortBy] = useState('date-desc');

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [preSelectCategory, setPreSelectCategory] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, doc: null });

  // Search & date range
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Temporary filter state (only applied on "Apply Filters" click)
  const [tempCategories, setTempCategories] = useState([]);
  const [tempDateFrom, setTempDateFrom] = useState('');
  const [tempDateTo, setTempDateTo] = useState('');
  const [tempSortBy, setTempSortBy] = useState('date-desc');

  const dropZoneRef = useRef(null);
  const filterRef = useRef(null);

  // Close filter panel on outside click
  useEffect(() => {
    const handler = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) setShowFilters(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Initialize temp filters when panel opens
  useEffect(() => {
    if (showFilters) {
      setTempCategories(selectedCategories);
      setTempDateFrom(dateFrom);
      setTempDateTo(dateTo);
      setTempSortBy(sortBy);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showFilters]);

  /* ═══════════════════════  DATA FETCHING  ═══════════════════════ */
  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      if (!token) {
        setDocuments([]);
        setLoading(false);
        return;
      }

      let allDocs = [];
      let hasError = false;
      const tryFetch = async (fn) => {
        try {
          return await fn();
        } catch (e) {
          console.error(e);
          hasError = true;
          return null;
        }
      };

      const prescRes = await tryFetch(() => prescriptionsAPI.list());
      if (prescRes?.data)
        allDocs.push(
          ...prescRes.data.map((p) => ({
            id: `prescription-${p.id}`,
            originalId: p.id,
            type: 'PRESCRIPTION',
            name: p.prescriptionName || p.fileName || 'Prescription',
            date: p.visitDate,
            doctorName: p.doctorName,
            clinicName: p.clinicName,
            fileSize: p.fileSize,
            mimeType: p.mimeType,
            source: 'prescription',
          }))
        );

      const labRes = await tryFetch(() => labReportsAPI.list());
      if (labRes?.data)
        allDocs.push(
          ...labRes.data.map((r) => ({
            id: `labreport-${r.id}`,
            originalId: r.id,
            type: 'LAB_REPORT',
            name: r.reportName,
            date: r.testDate,
            doctorName: r.doctorName,
            labName: r.labName,
            category: r.category,
            notes: r.notes,
            fileSize: r.fileSize,
            mimeType: r.mimeType,
            source: 'labreport',
          }))
        );

      const vacRes = await tryFetch(() => vaccinationsAPI.list());
      if (vacRes?.data)
        allDocs.push(
          ...vacRes.data.map((v) => ({
            id: `vaccination-${v.id}`,
            originalId: v.id,
            type: 'VACCINATION',
            name: v.vaccineName,
            date: v.vaccinationDate,
            clinicName: v.clinicName,
            administeredBy: v.administeredBy,
            doseNumber: v.doseNumber,
            totalDoses: v.totalDoses,
            nextDoseDate: v.nextDoseDate,
            notes: v.notes,
            fileSize: v.fileSize,
            mimeType: v.mimeType,
            source: 'vaccination',
          }))
        );

      const insRes = await tryFetch(() => insuranceCardsAPI.list());
      if (insRes?.data)
        allDocs.push(
          ...insRes.data.map((i) => ({
            id: `insurance-${i.id}`,
            originalId: i.id,
            type: 'INSURANCE',
            name: i.providerName,
            date: i.validFrom || i.createdAt,
            policyNumber: i.policyNumber,
            memberId: i.memberId,
            validUntil: i.validUntil,
            notes: i.notes,
            fileSize: i.fileSize,
            mimeType: i.mimeType,
            source: 'insurance',
          }))
        );

      const disRes = await tryFetch(() => dischargeSummariesAPI.list());
      if (disRes?.data)
        allDocs.push(
          ...disRes.data.map((d) => ({
            id: `discharge-${d.id}`,
            originalId: d.id,
            type: 'DISCHARGE_SUMMARY',
            name: `${d.hospitalName} - Discharge`,
            date: d.dischargeDate,
            hospitalName: d.hospitalName,
            doctorName: d.doctorName,
            diagnosis: d.diagnosis,
            admissionDate: d.admissionDate,
            notes: d.notes,
            fileSize: d.fileSize,
            mimeType: d.mimeType,
            source: 'discharge',
          }))
        );

      const othRes = await tryFetch(() => otherDocumentsAPI.list());
      if (othRes?.data)
        allDocs.push(
          ...othRes.data.map((o) => ({
            id: `other-${o.id}`,
            originalId: o.id,
            type: 'OTHER',
            name: o.documentName,
            date: o.documentDate,
            documentType: o.documentType,
            sourceName: o.sourceName,
            notes: o.notes,
            fileSize: o.fileSize,
            mimeType: o.mimeType,
            source: 'other',
          }))
        );

      allDocs.sort((a, b) => new Date(b.date) - new Date(a.date));
      setDocuments(allDocs);
      if (allDocs.length === 0 && hasError) toast.error('Failed to load some documents');
    } catch (e) {
      console.error('Failed to load documents:', e);
    } finally {
      setLoading(false);
    }
  };

  /* ═══════════════════════  FILTERING / SORTING  ═══════════════════════ */
  const filteredDocuments = (() => {
    let docs = [...documents];
    if (selectedCategories.length > 0) docs = docs.filter((d) => selectedCategories.includes(d.type));
    
    // Date filtering - convert to Date objects for proper comparison
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      fromDate.setHours(0, 0, 0, 0);
      docs = docs.filter((d) => {
        if (!d.date) return false;
        const docDate = new Date(d.date);
        return docDate >= fromDate;
      });
    }
    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      docs = docs.filter((d) => {
        if (!d.date) return false;
        const docDate = new Date(d.date);
        return docDate <= toDate;
      });
    }
    
    docs.sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return new Date(a.date) - new Date(b.date);
        case 'name-asc':
          return (a.name || '').localeCompare(b.name || '');
        case 'name-desc':
          return (b.name || '').localeCompare(a.name || '');
        default:
          return new Date(b.date) - new Date(a.date);
      }
    });
    return docs;
  })();

  /* ═══════════════════════  DRAG & DROP  ═══════════════════════ */
  const handleDragEnter = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);
  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.target === dropZoneRef.current) setIsDragging(false);
  }, []);
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);
  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const files = e.dataTransfer.files;
      if (files?.[0]) {
        setUploadFile(files[0]);
        setPreSelectCategory(selectedCategories.length === 1 ? selectedCategories[0] : null);
        setShowUploadModal(true);
      }
    },
    [selectedCategories]
  );

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadFile(file);
      setPreSelectCategory(selectedCategories.length === 1 ? selectedCategories[0] : null);
      setShowUploadModal(true);
    }
  };

  /* ═══════════════════════  API HELPERS  ═══════════════════════ */
  const getApiForSource = (source) => {
    const map = {
      prescription: prescriptionsAPI,
      labreport: labReportsAPI,
      vaccination: vaccinationsAPI,
      insurance: insuranceCardsAPI,
      discharge: dischargeSummariesAPI,
      other: otherDocumentsAPI,
    };
    return map[source] || null;
  };

  const handleDownload = async (doc) => {
    try {
      const api = getApiForSource(doc.source);
      if (!api) {
        toast.error('Cannot download this document type');
        return;
      }
      const response = await api.download(doc.originalId);
      const mimeType = response.headers?.['content-type'] || 'application/octet-stream';
      const url = window.URL.createObjectURL(new Blob([response.data], { type: mimeType }));
      const link = document.createElement('a');
      link.href = url;
      let fileName = doc.name || 'document';
      const cd = response.headers?.['content-disposition'];
      if (cd) {
        const m = cd.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (m?.[1]) fileName = m[1].replace(/['"]/g, '');
      }
      if (!fileName.includes('.') && mimeType) {
        const ext =
          {
            'application/pdf': '.pdf',
            'image/jpeg': '.jpg',
            'image/png': '.png',
            'image/gif': '.gif',
            'image/webp': '.webp',
          }[mimeType] || '';
        if (ext) fileName += ext;
      }
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download document');
    }
  };

  const handleShare = (doc) => {
    toast.info('Share feature coming soon!');
  };

  const handleView = async (doc) => {
    try {
      const api = getApiForSource(doc.source);
      if (!api) { toast.error('Cannot view this document type'); return; }
      const response = await api.view(doc.originalId);
      const mimeType = response.headers?.['content-type'] || 'application/pdf';
      const blob = new Blob([response.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch {
      toast.error('Failed to open document');
    }
  };

  const handleDelete = (doc) => setDeleteModal({ open: true, doc });

  const confirmDelete = async () => {
    const doc = deleteModal.doc;
    if (!doc) return;
    try {
      const api = getApiForSource(doc.source);
      if (!api) {
        toast.error('Cannot delete this document type');
        return;
      }
      await api.delete(doc.originalId);
      toast.success('Document deleted');
      loadDocuments();
    } catch {
      toast.error('Failed to delete document');
    } finally {
      setDeleteModal({ open: false, doc: null });
    }
  };

  /* ═══════════════════════  UPLOAD  ═══════════════════════ */
  const handleUpload = async (formData) => {
    let success = false;
    try {
      const patientId = patient?.id || localStorage.getItem('patientId');
      switch (formData.category) {
        case 'PRESCRIPTION': {
          const ud = new FormData();
          ud.append('file', uploadFile);
          ud.append('patientId', patientId);
          ud.append('doctorName', formData.doctorName);
          ud.append('clinicName', formData.clinicName);
          ud.append('visitDate', formData.date);
          if (formData.name) ud.append('prescriptionName', formData.name);
          await prescriptionsAPI.upload(ud);
          toast.success('Prescription uploaded!');
          success = true;
          break;
        }
        case 'LAB_REPORT': {
          const ud = new FormData();
          ud.append('file', uploadFile);
          ud.append('reportName', formData.name);
          ud.append('testDate', formData.date);
          ud.append('category', formData.labCategory || 'OTHER');
          if (formData.labName) ud.append('labName', formData.labName);
          if (formData.doctorName) ud.append('doctorName', formData.doctorName);
          if (formData.notes) ud.append('notes', formData.notes);
          await labReportsAPI.upload(ud);
          toast.success('Lab report uploaded!');
          success = true;
          break;
        }
        case 'VACCINATION': {
          const ud = new FormData();
          ud.append('file', uploadFile);
          ud.append('vaccineName', formData.name);
          ud.append('vaccinationDate', formData.date);
          if (formData.clinicName) ud.append('clinicName', formData.clinicName);
          if (formData.doctorName) ud.append('administeredBy', formData.doctorName);
          if (formData.notes) ud.append('notes', formData.notes);
          await vaccinationsAPI.upload(ud);
          toast.success('Vaccination record uploaded!');
          success = true;
          break;
        }
        case 'INSURANCE': {
          const ud = new FormData();
          ud.append('file', uploadFile);
          ud.append('providerName', formData.name);
          if (formData.notes) ud.append('notes', formData.notes);
          await insuranceCardsAPI.upload(ud);
          toast.success('Insurance card uploaded!');
          success = true;
          break;
        }
        case 'DISCHARGE_SUMMARY': {
          const ud = new FormData();
          ud.append('file', uploadFile);
          ud.append('hospitalName', formData.clinicName || formData.name);
          ud.append('dischargeDate', formData.date);
          if (formData.doctorName) ud.append('doctorName', formData.doctorName);
          if (formData.notes) ud.append('notes', formData.notes);
          await dischargeSummariesAPI.upload(ud);
          toast.success('Discharge summary uploaded!');
          success = true;
          break;
        }
        default: {
          const ud = new FormData();
          ud.append('file', uploadFile);
          ud.append('documentName', formData.name);
          ud.append('documentDate', formData.date);
          if (formData.notes) ud.append('notes', formData.notes);
          await otherDocumentsAPI.upload(ud);
          toast.success('Document uploaded!');
          success = true;
          break;
        }
      }
    } catch (err) {
      console.error('Upload failed:', err);
      toast.error('Upload failed');
    }
    if (success) {
      setShowUploadModal(false);
      setUploadFile(null);
      setPreSelectCategory(null);
      loadDocuments();
    }
  };

  /* ═══════════════════════  DERIVED  ═══════════════════════ */
  const providerName = (doc) =>
    doc.doctorName ||
    doc.labName ||
    doc.clinicName ||
    doc.hospitalName ||
    doc.administeredBy ||
    doc.sourceName ||
    null;





  const searchedDocuments = (() => {
    if (!searchQuery.trim()) return filteredDocuments;
    const q = searchQuery.toLowerCase();
    return filteredDocuments.filter(
      (d) =>
        (d.name || '').toLowerCase().includes(q) ||
        (d.doctorName || '').toLowerCase().includes(q) ||
        (d.labName || '').toLowerCase().includes(q) ||
        (d.clinicName || '').toLowerCase().includes(q) ||
        (d.hospitalName || '').toLowerCase().includes(q) ||
        (d.sourceName || '').toLowerCase().includes(q)
    );
  })();

  /* ── File type label from mime or source ── */
  const fileTypeLabel = (doc) => {
    const ext = { PRESCRIPTION: 'DOC', LAB_REPORT: 'PDF', DISCHARGE_SUMMARY: 'PDF', VACCINATION: 'PDF', INSURANCE: 'IMG', OTHER: 'FILE' };
    return ext[doc.type] || 'FILE';
  };

  /* ── Category badge label ── */
  const catBadge = (type) => {
    const map = { PRESCRIPTION: 'PRESCRIPTION', LAB_REPORT: 'LAB REPORT', DISCHARGE_SUMMARY: 'CLINICAL NOTES', VACCINATION: 'VACCINATION', INSURANCE: 'INSURANCE', OTHER: 'DOCUMENT' };
    return map[type] || 'DOCUMENT';
  };

  /* ═══════════════════════  RENDER  ═══════════════════════ */
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div
          className="w-8 h-8 border-4 rounded-full animate-spin"
          style={{ borderColor: '#0B39A8', borderTopColor: 'transparent' }}
        />
      </div>
    );
  }

  return (
    <div
      className="min-h-[calc(100vh-120px)] -m-4 sm:-m-5 md:-m-6"
      style={{ backgroundColor: '#F4F7FA' }}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      ref={dropZoneRef}
    >
      {/* Drag overlay */}
      {isDragging && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center pointer-events-none">
          <div
            className="p-8 rounded-[24px] border-3 border-dashed"
            style={{ borderColor: '#0B39A8', backgroundColor: 'rgba(11,57,168,0.12)' }}
          >
            <MIcon name="upload_file" className="text-5xl text-white mx-auto mb-3 block text-center" />
            <p className="text-lg font-bold text-white">Drop file to upload</p>
          </div>
        </div>
      )}

      {/* ===== Main Content ===== */}
      <div className="max-w-5xl mx-auto p-4 sm:p-5 md:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-black tracking-tight leading-none">Documents</h1>
            <p className="text-slate-400 text-sm font-medium mt-2">Personal health records and diagnostic files</p>
          </div>
          <label className="px-6 py-2.5 bg-[#0B39A8] text-white text-sm font-extrabold rounded-2xl hover:bg-blue-800 transition-all shadow-xl shadow-blue-100 flex items-center gap-2 cursor-pointer">
            <MIcon name="add" className="text-lg" />
            New Document
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>
        </div>

        {/* Search & Filter Bar */}
        <div className="relative mb-6" ref={filterRef}>
          <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl shadow-sm border border-slate-100">
            {/* Search input */}
            <div className="relative flex-1">
              <MIcon name="search" className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 rounded-2xl border-none bg-transparent text-sm focus:ring-0 placeholder:text-slate-400"
                placeholder="Search records..."
              />
            </div>
            {/* Filter button */}
            <div className="flex items-center">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="px-6 py-2.5 bg-[#0B39A8] text-white font-extrabold text-sm flex items-center gap-2 rounded-xl transition-all shadow-lg shadow-blue-100"
              >
                <MIcon name="tune" className="text-lg" />
                Filter
              </button>
            </div>
          </div>

          {/* Advanced Filters – compact floating card */}
          {showFilters && (
            <div className="filter-popover absolute top-full right-0 mt-4 w-[640px] bg-white rounded-[28px] border border-slate-100 p-6 z-50">
              <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-50">
                <h4 className="text-base font-extrabold text-black">Advanced Filters</h4>
                <button
                  onClick={() => {
                    setTempCategories([]);
                    setTempSortBy('date-desc');
                    setTempDateFrom('');
                    setTempDateTo('');
                  }}
                  className="text-xs font-bold text-[#0B39A8] hover:underline"
                >
                  Reset all filters
                </button>
              </div>
              <div className="grid grid-cols-3 gap-6">
                {/* Categories */}
                <div>
                  <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Categories</h5>
                  <div className="space-y-3">
                    {CATEGORIES.filter(c => c.id !== 'ALL').map(cat => {
                      const isChecked = tempCategories.length === 0 || tempCategories.includes(cat.id);
                      return (
                        <label key={cat.id} className="flex items-center gap-3 cursor-pointer group">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              if (tempCategories.length === 0) {
                                // All selected → uncheck means select only the others
                                setTempCategories(CATEGORIES.filter(c => c.id !== 'ALL' && c.id !== cat.id).map(c => c.id));
                              } else if (tempCategories.includes(cat.id)) {
                                const next = tempCategories.filter(id => id !== cat.id);
                                setTempCategories(next.length === 0 ? [] : next);
                              } else {
                                const next = [...tempCategories, cat.id];
                                const allCatIds = CATEGORIES.filter(c => c.id !== 'ALL').map(c => c.id);
                                setTempCategories(next.length === allCatIds.length ? [] : next);
                              }
                            }}
                            className="w-5 h-5 rounded border-slate-200 text-[#0B39A8] focus:ring-[#0B39A8]"
                          />
                          <span className="text-sm font-bold text-slate-600 group-hover:text-black">{cat.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                {/* Date Range */}
                <div>
                  <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Date Filter</h5>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-2">Start Date</label>
                      <div className="relative">
                        <input
                          type="date"
                          value={tempDateFrom}
                          onChange={(e) => setTempDateFrom(e.target.value)}
                          className="w-full bg-slate-50 border-none rounded-xl py-3 pl-4 pr-10 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-blue-100"
                        />
                        <MIcon name="calendar_month" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-2">End Date</label>
                      <div className="relative">
                        <input
                          type="date"
                          value={tempDateTo}
                          onChange={(e) => setTempDateTo(e.target.value)}
                          className="w-full bg-slate-50 border-none rounded-xl py-3 pl-4 pr-10 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-blue-100"
                        />
                        <MIcon name="calendar_month" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                      </div>
                    </div>
                  </div>
                </div>
                {/* Sorting Options */}
                <div>
                  <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Sorting Options</h5>
                  <div className="space-y-2">
                    <button
                      onClick={() => setTempSortBy('date-desc')}
                      className={`w-full flex items-center justify-between p-3 rounded-xl font-bold text-sm transition-colors ${
                        tempSortBy === 'date-desc'
                          ? 'bg-blue-50 text-[#0B39A8]'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Sort by Date
                      {tempSortBy === 'date-desc' && <MIcon name="check" className="text-lg" />}
                    </button>
                    <button
                      onClick={() => setTempSortBy('name-asc')}
                      className={`w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 font-bold text-sm transition-colors text-left ${
                        tempSortBy === 'name-asc' ? 'bg-blue-50 text-[#0B39A8]' : 'text-slate-600'
                      }`}
                    >
                      Sort by Name
                      {tempSortBy === 'name-asc' && <MIcon name="check" className="text-lg" />}
                    </button>
                    <button
                      onClick={() => setTempSortBy('name-desc')}
                      className={`w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 font-bold text-sm transition-colors text-left ${
                        tempSortBy === 'name-desc' ? 'bg-blue-50 text-[#0B39A8]' : 'text-slate-600'
                      }`}
                    >
                      Sort by Size
                      {tempSortBy === 'name-desc' && <MIcon name="check" className="text-lg" />}
                    </button>
                  </div>
                  <div className="mt-6">
                    <button
                      onClick={() => {
                        // Apply all temp filters to actual state
                        setSelectedCategories(tempCategories);
                        setDateFrom(tempDateFrom);
                        setDateTo(tempDateTo);
                        setSortBy(tempSortBy);
                        setShowFilters(false);
                      }}
                      className="w-full py-3.5 bg-[#0B39A8] text-white font-extrabold text-sm rounded-xl shadow-lg shadow-blue-100 transition-all hover:bg-blue-800"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Document List */}
        {searchedDocuments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center mb-5 shadow-sm">
              <MIcon name="folder_open" className="text-3xl text-slate-300" />
            </div>
            <h3 className="text-base font-extrabold text-slate-700">No documents found</h3>
            <p className="text-sm text-slate-400 mt-2">Upload your first document to get started</p>
          </div>
        ) : (
          <div className="space-y-4">
            {searchedDocuments.map((doc) => {
              const provider = providerName(doc);
              const clinicOrLab = doc.clinicName || doc.hospitalName || doc.labName || null;

              return (
                <div
                  key={doc.id}
                  className="doc-card bg-white p-5 rounded-[24px] border border-slate-50 shadow-sm flex items-center justify-between gap-5"
                >
                  {/* Left: Icon + Info */}
                  <div className="flex items-center gap-5 min-w-0 flex-1">
                    {/* File type icon */}
                    <div className="w-16 h-16 rounded-2xl bg-blue-50 flex flex-col items-center justify-center text-[#0B39A8] flex-shrink-0 gap-1">
                      <MIcon name={catIcon(doc.type)} className="text-2xl" filled />
                      <span className="text-[10px] font-black uppercase tracking-tighter">{fileTypeLabel(doc)}</span>
                    </div>

                    {/* Details */}
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
                        <h3 className="text-base font-extrabold text-black leading-none">{doc.name}</h3>
                        <span className="bg-[#0B39A8] text-white text-[10px] font-black px-3 py-1 rounded-md tracking-wider flex-shrink-0">
                          {catBadge(doc.type)}
                        </span>
                        {doc.fileSize > 0 && (
                          <span className="text-xs font-bold text-slate-400">{fmtSize(doc.fileSize)}</span>
                        )}
                      </div>
                      {/* Provider line */}
                      {(provider || clinicOrLab) && (
                        <div className="flex items-center gap-2 text-slate-400">
                          {provider && (
                            <span className="text-sm font-bold text-slate-500">
                              {doc.doctorName ? `Dr. ${doc.doctorName}` : provider}
                            </span>
                          )}
                          {provider && clinicOrLab && clinicOrLab !== provider && (
                            <span className="w-1 h-1 bg-slate-200 rounded-full" />
                          )}
                          {clinicOrLab && clinicOrLab !== provider && (
                            <span className="text-sm font-medium">{clinicOrLab}</span>
                          )}
                        </div>
                      )}
                      {/* Date */}
                      <div className="mt-2.5 flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
                        <MIcon name="calendar_today" className="text-base" />
                        {fmtDate(doc.date)}
                      </div>
                    </div>
                  </div>

                  {/* Right: Action circles */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleView(doc); }}
                      className="w-10 h-10 flex items-center justify-center rounded-full bg-blue-50 text-[#0B39A8] hover:bg-[#0B39A8] hover:text-white transition-all"
                      title="View"
                    >
                      <MIcon name="visibility" className="text-lg" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDownload(doc); }}
                      className="w-10 h-10 flex items-center justify-center rounded-full bg-blue-50 text-[#0B39A8] hover:bg-[#0B39A8] hover:text-white transition-all"
                      title="Download"
                    >
                      <MIcon name="download" className="text-lg" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(doc); }}
                      className="w-10 h-10 flex items-center justify-center rounded-full bg-blue-50 text-[#0B39A8] hover:bg-red-50 hover:text-red-500 transition-all"
                      title="Delete"
                    >
                      <MIcon name="delete" className="text-lg" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <UploadModal
          file={uploadFile}
          preSelectCategory={preSelectCategory}
          onClose={() => {
            setShowUploadModal(false);
            setUploadFile(null);
            setPreSelectCategory(null);
          }}
          onUpload={handleUpload}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, doc: null })}
        onConfirm={confirmDelete}
        title="Delete Document"
        message={`Are you sure you want to delete "${deleteModal.doc?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        theme="light"
      />
    </div>
  );
}

/* =================================================================== */
/*  UPLOAD MODAL                                                        */
/* =================================================================== */
function UploadModal({ file, preSelectCategory, onClose, onUpload }) {
  const [formData, setFormData] = useState({
    category: preSelectCategory || '',
    name: file?.name?.replace(/\.[^/.]+$/, '') || '',
    date: format(new Date(), 'yyyy-MM-dd'),
    doctorName: '',
    clinicName: '',
    labName: '',
    labCategory: 'OTHER',
    notes: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.category) {
      alert('Please select a document category');
      return;
    }
    if (!formData.name) {
      alert('Please enter a document name');
      return;
    }
    const sel = new Date(formData.date);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    if (sel > today) {
      alert('Document date cannot be in the future');
      return;
    }
    onUpload(formData);
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white overflow-hidden shadow-2xl"
        style={{ maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-black">Upload Document</h2>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-50 transition-colors">
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>
          <div className="mt-3 p-3 rounded-xl bg-blue-50 flex items-center gap-3">
            <MIcon name="description" className="text-2xl text-[#0B39A8]" filled />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-black truncate text-sm">{file?.name}</p>
              <p className="text-[11px] text-slate-500 font-medium">
                {file && (file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 overflow-y-auto"
          style={{ maxHeight: 'calc(90vh - 160px)' }}
        >
          {/* Category grid */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Document Category *
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.filter((c) => c.id !== 'ALL').map((cat) => {
                const isSelected = formData.category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, category: cat.id })}
                    className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border transition-all text-left ${
                      isSelected ? 'border-[#0B39A8] bg-blue-50' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <MIcon
                      name={CAT_ICON[cat.id] || 'description'}
                      className="text-lg text-[#0B39A8]"
                      filled
                    />
                    <span className="text-sm font-semibold text-slate-700">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Document Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300"
              placeholder="e.g., Blood Test Results"
            />
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Date *</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
              max={format(new Date(), 'yyyy-MM-dd')}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300"
            />
          </div>

          {/* Prescription-specific */}
          {formData.category === 'PRESCRIPTION' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Doctor Name *</label>
                <input
                  type="text"
                  value={formData.doctorName}
                  onChange={(e) => setFormData({ ...formData, doctorName: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                  placeholder="Dr. Smith"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Clinic/Hospital *</label>
                <input
                  type="text"
                  value={formData.clinicName}
                  onChange={(e) => setFormData({ ...formData, clinicName: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                  placeholder="City Hospital"
                />
              </div>
            </>
          )}

          {/* Lab Report specific */}
          {formData.category === 'LAB_REPORT' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Test Type *</label>
                <select
                  value={formData.labCategory}
                  onChange={(e) => setFormData({ ...formData, labCategory: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                >
                  {LAB_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Lab Name</label>
                <input
                  type="text"
                  value={formData.labName}
                  onChange={(e) => setFormData({ ...formData, labName: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                  placeholder="Quest Diagnostics"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">Doctor Name</label>
                <input
                  type="text"
                  value={formData.doctorName}
                  onChange={(e) => setFormData({ ...formData, doctorName: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                  placeholder="Dr. Smith"
                />
              </div>
            </>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Notes (Optional)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows="2"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-100"
              placeholder="Additional notes..."
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 rounded-xl font-bold text-white shadow-md hover:opacity-90 transition-all"
              style={{ backgroundColor: '#0B39A8' }}
            >
              Upload
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
