import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { labReportsAPI } from '../services/api';
import { FileText, Upload, Download, Trash2, X, Plus, Filter, Edit2, Search, RotateCcw } from 'lucide-react';
import { formatDateIST } from '../utils/dateUtils';
import { format, parseISO, isWithinInterval } from 'date-fns';
import { FilterBar } from '../components/common/FilterBar';
import { useFilters, getDateRangeFromPreset } from '../hooks/useFilters';

export default function LabReports() {
  const { theme } = useTheme();
  const { patient } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingReport, setEditingReport] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [uploadFile, setUploadFile] = useState(null);

  // Filter state
  const defaultFilters = { search: '', dateRange: 'all', sort: 'newest', customStartDate: '', customEndDate: '' };
  const { filters, updateFilter, resetFilters, setAllFilters } = useFilters(defaultFilters);

  const isDark = theme === 'dark';
  const bgColor = isDark ? '#1A202C' : '#FFFFFF';
  const textColor = isDark ? '#ffffff' : '#111827';
  const subtextColor = isDark ? '#94a3b8' : '#64748B';
  const borderColor = isDark ? '#334155' : '#F1F5F9';
  const accentColor = '#0B39A8';

  const sortOptions = [
    { value: 'newest', label: 'Newest First' },
    { value: 'oldest', label: 'Oldest First' },
    { value: 'name_asc', label: 'Name A-Z' },
    { value: 'name_desc', label: 'Name Z-A' },
  ];

  const categories = [
    { value: 'BLOOD_TEST', label: 'Blood Test' },
    { value: 'URINE_TEST', label: 'Urine Test' },
    { value: 'IMAGING', label: 'Imaging' },
    { value: 'BIOPSY', label: 'Biopsy' },
    { value: 'OTHER', label: 'Other' },
  ];

  // Handle custom date range
  const handleCustomDateRange = (startDate, endDate) => {
    setAllFilters({
      ...filters,
      dateRange: 'custom',
      customStartDate: startDate,
      customEndDate: endDate
    });
  };

  useEffect(() => {
    loadReports();
  }, [categoryFilter]);

  const loadReports = async () => {
    try {
      setLoading(true);
      let response;
      if (categoryFilter === 'all') {
        response = await labReportsAPI.list();
      } else {
        response = await labReportsAPI.getByCategory(categoryFilter);
      }
      setReports(response.data);
    } catch (error) {
      console.error('Failed to load lab reports:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort reports
  const filteredReports = reports.filter(report => {
    // Date range filter
    if (filters.dateRange && filters.dateRange !== 'all') {
      let start, end;
      
      if (filters.dateRange === 'custom' && filters.customStartDate && filters.customEndDate) {
        start = parseISO(filters.customStartDate);
        start.setHours(0, 0, 0, 0);
        end = parseISO(filters.customEndDate);
        end.setHours(23, 59, 59, 999);
      } else {
        const range = getDateRangeFromPreset(filters.dateRange);
        start = range.start;
        end = range.end;
      }
      
      if (start && end && report.testDate) {
        try {
          const reportDate = parseISO(report.testDate);
          if (!isWithinInterval(reportDate, { start, end })) {
            return false;
          }
        } catch (e) {
          // Invalid date, skip filter
        }
      }
    }
    
    // Search filter
    if (filters.search) {
      const query = filters.search.toLowerCase();
      return (
        report.reportName?.toLowerCase().includes(query) ||
        report.labName?.toLowerCase().includes(query) ||
        report.doctorName?.toLowerCase().includes(query)
      );
    }
    return true;
  }).sort((a, b) => {
    switch (filters.sort) {
      case 'oldest':
        return new Date(a.testDate) - new Date(b.testDate);
      case 'name_asc':
        return (a.reportName || '').localeCompare(b.reportName || '');
      case 'name_desc':
        return (b.reportName || '').localeCompare(a.reportName || '');
      case 'newest':
      default:
        return new Date(b.testDate) - new Date(a.testDate);
    }
  });

  const handleUpload = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    if (!uploadFile) {
      alert('Please select a file');
      return;
    }

    formData.append('file', uploadFile);

    try {
      await labReportsAPI.upload(formData);
      setShowUploadModal(false);
      setUploadFile(null);
      loadReports();
      e.target.reset();
    } catch (error) {
      console.error('Failed to upload lab report:', error);
      alert('Failed to upload lab report');
    }
  };

  const handleDownload = async (id, reportName) => {
    try {
      const response = await labReportsAPI.download(id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', reportName);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Failed to download report:', error);
      alert('Failed to download report');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this lab report?')) return;
    try {
      await labReportsAPI.delete(id);
      loadReports();
    } catch (error) {
      console.error('Failed to delete report:', error);
    }
  };

  const handleEdit = (report) => {
    setEditingReport(report);
    setShowEditModal(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    try {
      await labReportsAPI.update(editingReport.id, {
        reportName: formData.get('reportName'),
        testDate: formData.get('testDate'),
        category: formData.get('category'),
        labName: formData.get('labName') || null,
        doctorName: formData.get('doctorName') || null,
        notes: formData.get('notes') || null,
      });
      setShowEditModal(false);
      setEditingReport(null);
      loadReports();
    } catch (error) {
      console.error('Failed to update lab report:', error);
      alert('Failed to update lab report');
    }
  };

  const getCategoryBadge = (category) => {
    const colors = {
      BLOOD_TEST: { bg: '#FEF2F2', text: '#DC2626' },
      URINE_TEST: { bg: '#FEF9C3', text: '#CA8A04' },
      IMAGING: { bg: '#EEF2FF', text: '#0B39A8' },
      BIOPSY: { bg: '#F3E8FF', text: '#9333EA' },
      OTHER: { bg: '#F1F5F9', text: '#64748B' },
    };
    const color = colors[category] || colors.OTHER;
    const label = categories.find(c => c.value === category)?.label || category;
    return (
      <span className="text-xs font-semibold px-2 py-1 rounded-full" style={{ backgroundColor: color.bg, color: color.text }}>
        {label}
      </span>
    );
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
          <h1 className="text-2xl font-bold" style={{ color: textColor }}>Lab Reports</h1>
          <p className="text-sm mt-1" style={{ color: subtextColor }}>View and manage your test reports</p>
        </div>
        <button
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white transition-transform hover:scale-105"
          style={{ backgroundColor: accentColor }}
        >
          <Upload className="w-4 h-4" />
          Upload Report
        </button>
      </div>

      {/* Filters */}
      <FilterBar
        filters={filters}
        onFilterChange={updateFilter}
        onReset={resetFilters}
        sortOptions={sortOptions}
        showSearch={true}
        showDateRange={true}
        showCustomDateRange={true}
        onCustomDateRange={handleCustomDateRange}
        searchPlaceholder="Search reports..."
      />

      {/* Category Sub-Filter */}
      <div>
        <label className="block text-sm font-semibold mb-2" style={{ color: subtextColor }}>
          <Filter className="w-4 h-4 inline-block mr-1" /> Test Type
        </label>
        <div className="flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setCategoryFilter('all')}
            className="px-4 py-2 rounded-xl font-semibold whitespace-nowrap transition-colors text-sm"
            style={{
              backgroundColor: categoryFilter === 'all' ? accentColor : bgColor,
              color: categoryFilter === 'all' ? '#ffffff' : textColor,
              border: `1px solid ${categoryFilter === 'all' ? accentColor : borderColor}`,
            }}
          >
            All Types
          </button>
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setCategoryFilter(cat.value)}
              className="px-4 py-2 rounded-xl font-semibold whitespace-nowrap transition-colors text-sm"
              style={{
                backgroundColor: categoryFilter === cat.value ? accentColor : bgColor,
                color: categoryFilter === cat.value ? '#ffffff' : textColor,
                border: `1px solid ${categoryFilter === cat.value ? accentColor : borderColor}`,
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Reports Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm" style={{ color: subtextColor }}>
          Showing {filteredReports.length} of {reports.length} reports
        </p>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredReports.length === 0 ? (
          <div className="col-span-full text-center py-12 p-6 rounded-2xl border" style={{ backgroundColor: bgColor, borderColor }}>
            <FileText className="w-12 h-12 mx-auto mb-3" style={{ color: subtextColor }} />
            <p className="font-semibold mb-1" style={{ color: textColor }}>No reports found</p>
            <p className="text-sm" style={{ color: subtextColor }}>
              {filters.search || filters.dateRange !== 'all' || categoryFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Upload your first lab report'}
            </p>
          </div>
        ) : (
          filteredReports.map((report) => (
            <div key={report.id} className="p-4 rounded-2xl border hover:shadow-lg transition-shadow" style={{ backgroundColor: bgColor, borderColor }}>
              <div className="flex items-start justify-between mb-3">
                <div className="size-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${accentColor}15`, color: accentColor }}>
                  <FileText className="w-6 h-6" />
                </div>
                {getCategoryBadge(report.category)}
              </div>
              <h3 className="font-bold mb-1" style={{ color: textColor }}>{report.reportName}</h3>
              <p className="text-sm mb-2" style={{ color: subtextColor }}>
                Test Date: {formatDateIST(report.testDate)}
              </p>
              {report.labName && (
                <p className="text-sm mb-2" style={{ color: subtextColor }}>
                  Lab: {report.labName}
                </p>
              )}
              {report.doctorName && (
                <p className="text-sm mb-3" style={{ color: subtextColor }}>
                  Doctor: {report.doctorName}
                </p>
              )}
              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => handleDownload(report.id, report.reportName)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl font-semibold text-white transition-transform hover:scale-105"
                  style={{ backgroundColor: accentColor }}
                >
                  <Download className="w-4 h-4" />
                  Download
                </button>
                <button
                  onClick={() => handleEdit(report)}
                  className="p-2 rounded-xl border hover:bg-blue-50 transition-colors"
                  style={{ borderColor }}
                  title="Edit"
                >
                  <Edit2 className="w-4 h-4" style={{ color: accentColor }} />
                </button>
                <button
                  onClick={() => handleDelete(report.id)}
                  className="p-2 rounded-xl border hover:bg-red-50 transition-colors"
                  style={{ borderColor }}
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4 text-red-500" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowUploadModal(false)}
          onKeyDown={(e) => e.key === 'Escape' && setShowUploadModal(false)}
          tabIndex={-1}
          ref={(el) => el?.focus()}
        >
          <div className="w-full max-w-2xl p-6 rounded-2xl" style={{ backgroundColor: bgColor }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-bold" style={{ color: textColor }}>Upload Lab Report</h2>
              <button onClick={() => setShowUploadModal(false)} className="p-2 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5" style={{ color: subtextColor }} />
              </button>
            </div>
            <p className="text-sm mb-5" style={{ color: subtextColor }}>Upload and categorize your lab report.</p>
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Report Name *</label>
                  <input
                    type="text"
                    name="reportName"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                    placeholder="Blood Test Results"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Test Date *</label>
                  <input
                    type="date"
                    name="testDate"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Category *</label>
                  <select
                    name="category"
                    required
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  >
                    {categories.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Lab Name</label>
                  <input
                    type="text"
                    name="labName"
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                    placeholder="Quest Diagnostics"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Doctor Name</label>
                  <input
                    type="text"
                    name="doctorName"
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                    placeholder="Dr. Smith"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>File *</label>
                  <input
                    type="file"
                    required
                    onChange={(e) => setUploadFile(e.target.files[0])}
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                    accept=".pdf,.jpg,.jpeg,.png"
                  />
                  <p className="text-xs mt-1" style={{ color: subtextColor }}>PDF, JPG, or PNG (max 10MB)</p>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Notes</label>
                <textarea
                  name="notes"
                  rows="2"
                  className="w-full px-4 py-2 rounded-xl border resize-none"
                  style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  placeholder="Additional notes..."
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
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
                  Upload
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingReport && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}
          onKeyDown={(e) => e.key === 'Escape' && setShowEditModal(false)}
          tabIndex={-1}
        >
          <div className="w-full max-w-2xl p-6 rounded-2xl" style={{ backgroundColor: bgColor }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl font-bold" style={{ color: textColor }}>Edit Lab Report</h2>
              <button onClick={() => { setShowEditModal(false); setEditingReport(null); }} className="p-2 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5" style={{ color: subtextColor }} />
              </button>
            </div>
            <p className="text-sm mb-5" style={{ color: subtextColor }}>Update your lab report details.</p>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Report Name *</label>
                  <input
                    type="text"
                    name="reportName"
                    required
                    defaultValue={editingReport.reportName}
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Test Date *</label>
                  <input
                    type="date"
                    name="testDate"
                    required
                    defaultValue={editingReport.testDate}
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Category *</label>
                  <select
                    name="category"
                    required
                    defaultValue={editingReport.category}
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  >
                    {categories.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Lab Name</label>
                  <input
                    type="text"
                    name="labName"
                    defaultValue={editingReport.labName || ''}
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Doctor Name</label>
                  <input
                    type="text"
                    name="doctorName"
                    defaultValue={editingReport.doctorName || ''}
                    className="w-full px-4 py-2.5 rounded-xl border"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: textColor }}>Notes</label>
                  <textarea
                    name="notes"
                    rows="2"
                    defaultValue={editingReport.notes || ''}
                    className="w-full px-4 py-2.5 rounded-xl border resize-none"
                    style={{ backgroundColor: bgColor, borderColor, color: textColor }}
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setShowEditModal(false); setEditingReport(null); }}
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
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
