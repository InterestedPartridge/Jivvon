import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchAPI, labReportsAPI, prescriptionsAPI, vaccinationsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Search, Pill, Calendar, FileText, Activity, Syringe, 
  ArrowRight, X, Clock, LayoutDashboard, Users 
} from 'lucide-react';

// Category config for entity results
const categoryConfig = {
  medication: { icon: Pill, label: 'Medications', color: '#6366F1', bg: '#EEF2FF' },
  appointment: { icon: Calendar, label: 'Appointments', color: '#0EA5E9', bg: '#F0F9FF' },
  labReport: { icon: FileText, label: 'Lab Reports', color: '#10B981', bg: '#ECFDF5' },
  prescription: { icon: FileText, label: 'Prescriptions', color: '#F59E0B', bg: '#FFFBEB' },
  vital: { icon: Activity, label: 'Vitals', color: '#EF4444', bg: '#FEF2F2' },
  vaccination: { icon: Syringe, label: 'Vaccinations', color: '#8B5CF6', bg: '#F5F3FF' },
};

// Page icons & descriptions for rich display
const pageConfig = {
  '/dashboard': { icon: LayoutDashboard, description: 'Overview & quick actions', color: '#6366F1' },
  '/medications': { icon: Pill, description: 'Track and manage your medications', color: '#0B39A8' },
  '/appointments': { icon: Calendar, description: 'Manage your appointments', color: '#0EA5E9' },
  '/vitals': { icon: Activity, description: 'Monitor your vital signs', color: '#EF4444' },
  '/documents': { icon: FileText, description: 'View all your documents', color: '#10B981' },
  '/lab-reports': { icon: FileText, description: 'Lab test results & reports', color: '#10B981' },
  '/prescriptions': { icon: FileText, description: 'Your prescriptions', color: '#F59E0B' },
  '/family': { icon: Users, description: 'Family members & sharing', color: '#8B5CF6' },
  '/profile': { icon: Users, description: 'Your profile settings', color: '#64748B' },
  '/reminders': { icon: Clock, description: 'Medication reminders', color: '#F59E0B' },
};

// Recent searches management (per-user)
const MAX_RECENT = 8;

function getRecentKey(patientId) {
  return `jivvon_recent_searches_${patientId || 'default'}`;
}

function getRecentSearches(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
}

function saveRecentSearch(key, item) {
  const recents = getRecentSearches(key);
  const filtered = recents.filter(r => !(r.path === item.path && r.title === item.title));
  const updated = [item, ...filtered].slice(0, MAX_RECENT);
  localStorage.setItem(key, JSON.stringify(updated));
  return updated;
}

function removeRecentSearch(key, index) {
  const recents = getRecentSearches(key);
  recents.splice(index, 1);
  localStorage.setItem(key, JSON.stringify(recents));
  return [...recents];
}

function clearAllRecent(key) {
  localStorage.removeItem(key);
  return [];
}

export default function GlobalSearch() {
  const { patient } = useAuth();
  const recentKey = getRecentKey(patient?.id);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const navigate = useNavigate();
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  // Reload recent searches when patient changes
  useEffect(() => {
    setRecentSearches(getRecentSearches(recentKey));
  }, [recentKey]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!query || query.trim().length < 2) {
      setResults(null);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchAPI.search(query.trim());
        setResults(res.data);
        setIsOpen(true);
      } catch (err) {
        console.error('Search failed:', err);
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  // Map search categories to view APIs for inline file opening
  const documentViewApis = {
    labReport: (id) => labReportsAPI.view(id),
    prescription: (id) => prescriptionsAPI.view(id),
    vaccination: (id) => vaccinationsAPI.view(id),
  };

  const openDocumentInline = async (id, categoryKey) => {
    try {
      const viewFn = documentViewApis[categoryKey];
      if (!viewFn) return false;
      const response = await viewFn(id);
      const mimeType = response.headers?.['content-type'] || 'application/pdf';
      const blob = new Blob([response.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => window.URL.revokeObjectURL(url), 10000);
      return true;
    } catch (err) {
      console.error('Failed to open document:', err);
      return false;
    }
  };

  const handleNavigate = (path, title, subtitle, categoryKey, itemId) => {
    const updated = saveRecentSearch(recentKey, { path, title, subtitle, iconKey: categoryKey || 'page' });
    setRecentSearches(updated);
    setIsOpen(false);
    setQuery('');

    // For document-type results, open file inline instead of navigating
    if (itemId && documentViewApis[categoryKey]) {
      openDocumentInline(itemId, categoryKey);
      return;
    }

    navigate(path);
  };

  const handleRemoveRecent = (e, index) => {
    e.stopPropagation();
    setRecentSearches(removeRecentSearch(recentKey, index));
  };

  const handleClearAllRecent = (e) => {
    e.stopPropagation();
    setRecentSearches(clearAllRecent(recentKey));
  };

  const clearSearch = () => {
    setQuery('');
    setResults(null);
    inputRef.current?.focus();
  };

  const handleFocus = () => {
    if (query.trim().length >= 2 && results) {
      setIsOpen(true);
    } else {
      setRecentSearches(getRecentSearches(recentKey));
      setIsOpen(true);
    }
  };

  const hasResults = results && (
    results.pages?.length > 0 ||
    results.medications?.length > 0 ||
    results.appointments?.length > 0 ||
    results.labReports?.length > 0 ||
    results.prescriptions?.length > 0 ||
    results.vitals?.length > 0 ||
    results.vaccinations?.length > 0
  );

  const showRecent = (!query || query.trim().length < 2) && recentSearches.length > 0;

  const getRecentIcon = (item) => {
    if (item.iconKey === 'page') {
      return pageConfig[item.path]?.icon || Search;
    }
    return categoryConfig[item.iconKey]?.icon || Search;
  };

  const getRecentIconColor = (item) => {
    if (item.iconKey === 'page') {
      return pageConfig[item.path]?.color || '#6366F1';
    }
    return categoryConfig[item.iconKey]?.color || '#6366F1';
  };

  const renderPageResult = (page) => {
    const cfg = pageConfig[page.path] || {};
    const Icon = cfg.icon || Search;
    const description = cfg.description || page.path;
    const color = cfg.color || '#6366F1';

    return (
      <button
        key={`page-${page.path}`}
        onClick={() => handleNavigate(page.path, page.name, description, 'page')}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors text-left group"
      >
        <div 
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: `${color}15`, color }}
        >
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-800">{page.name}</p>
          <p className="text-xs text-slate-400">{description}</p>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
      </button>
    );
  };

  const renderCategoryResults = (items, categoryKey) => {
    if (!items || items.length === 0) return null;
    const cfg = categoryConfig[categoryKey] || { icon: FileText, label: categoryKey, color: '#64748B', bg: '#F8FAFC' };
    const Icon = cfg.icon;

    return (
      <div key={categoryKey}>
        <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {cfg.label}
        </div>
        {items.map((item) => (
          <button
            key={`${categoryKey}-${item.id}`}
            onClick={() => handleNavigate(item.path, item.title, item.subtitle, categoryKey, item.id)}
            className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors text-left group"
          >
            <div 
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: cfg.bg, color: cfg.color }}
            >
              <Icon className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-800 truncate">{item.title}</p>
              {item.subtitle && (
                <p className="text-xs text-slate-400 truncate">{item.subtitle}</p>
              )}
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="relative w-full max-w-md" ref={wrapperRef}>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
          <Search className="w-5 h-5" />
        </div>
        <input
          ref={inputRef}
          className="block w-full pl-12 pr-10 py-3 border rounded-2xl text-sm focus:ring-2 focus:ring-blue-100 focus:border-blue-200 transition-all outline-none"
          placeholder="Search medications, appointments, labs..."
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={handleFocus}
          style={{ backgroundColor: '#FFFFFF', borderColor: '#F1F5F9', color: '#111827' }}
        />
        {query && (
          <button onClick={clearSearch} className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 z-50 max-h-[70vh] overflow-y-auto">
          
          {/* Recent Searches */}
          {showRecent && (
            <div className="py-2">
              <div className="flex items-center justify-between px-4 py-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Recent Searches</span>
                <button onClick={handleClearAllRecent} className="text-[10px] font-medium text-slate-400 hover:text-red-500 transition-colors">
                  Clear all
                </button>
              </div>
              {recentSearches.map((item, index) => {
                const Icon = getRecentIcon(item);
                const color = getRecentIconColor(item);
                return (
                  <div
                    key={`recent-${index}`}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer group"
                    onClick={() => handleNavigate(item.path, item.title, item.subtitle, item.iconKey)}
                  >
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${color}15`, color }}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700 truncate">{item.title}</p>
                      {item.subtitle && <p className="text-xs text-slate-400 truncate">{item.subtitle}</p>}
                    </div>
                    <button onClick={(e) => handleRemoveRecent(e, index)} className="p-1 rounded-md hover:bg-slate-200 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <X className="w-3 h-3 text-slate-400" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="w-5 h-5 border-2 rounded-full animate-spin" style={{ borderColor: '#0B39A8', borderTopColor: 'transparent' }} />
              <span className="ml-2 text-sm text-slate-400">Searching...</span>
            </div>
          )}

          {!loading && !hasResults && !showRecent && query.length >= 2 && (
            <div className="text-center py-8">
              <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-500 font-medium">No results found</p>
              <p className="text-xs text-slate-400 mt-1">Try a different search term</p>
            </div>
          )}

          {!loading && hasResults && (
            <div className="py-2 divide-y divide-slate-50">
              {results.pages?.length > 0 && (
                <div>
                  <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Pages</div>
                  {results.pages.map(renderPageResult)}
                </div>
              )}
              {renderCategoryResults(results.medications, 'medication')}
              {renderCategoryResults(results.appointments, 'appointment')}
              {renderCategoryResults(results.labReports, 'labReport')}
              {renderCategoryResults(results.prescriptions, 'prescription')}
              {renderCategoryResults(results.vitals, 'vital')}
              {renderCategoryResults(results.vaccinations, 'vaccination')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
