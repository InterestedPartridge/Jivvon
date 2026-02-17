import { Search, X, RotateCcw, Calendar, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { datePresets } from '../../hooks/useFilters';

// Reusable Filter Bar Component
export function FilterBar({ 
  filters,
  onFilterChange,
  onReset,
  searchPlaceholder = 'Search...',
  showSearch = true,
  showDateRange = true,
  showSort = true,
  sortOptions = [],
  customFilters = [],
  theme = 'light',
  accentColor = '#0B39A8',
  onCustomDateRange = null  // Callback for custom date range: (startDate, endDate) => void
}) {
  const cardBg = theme === 'dark' ? '#1e293b' : '#ffffff';
  const textColor = theme === 'dark' ? '#ffffff' : '#1e293b';
  const subtextColor = theme === 'dark' ? '#94a3b8' : '#64748b';
  const borderColor = theme === 'dark' ? '#334155' : '#e2e8f0';
  const inputBg = theme === 'dark' ? '#0f172a' : '#f8fafc';

  return (
    <div 
      className="flex flex-wrap items-center gap-3 p-4 rounded-xl"
      style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}` }}
    >
      {/* Date Range Filter */}
      {showDateRange && (
        <DateRangeDropdown
          value={filters.dateRange || 'all'}
          onChange={(value) => onFilterChange('dateRange', value)}
          onCustomRange={onCustomDateRange}
          customStartDate={filters.customStartDate}
          customEndDate={filters.customEndDate}
          theme={theme}
          accentColor={accentColor}
        />
      )}

      {/* Custom Filters */}
      {customFilters.map((filter) => (
        <SelectDropdown
          key={filter.key}
          label={filter.label}
          icon={filter.icon}
          value={filters[filter.key] || filter.defaultValue}
          options={filter.options}
          onChange={(value) => onFilterChange(filter.key, value)}
          theme={theme}
          accentColor={accentColor}
        />
      ))}

      {/* Sort Dropdown */}
      {showSort && sortOptions.length > 0 && (
        <SelectDropdown
          label="Sort"
          value={filters.sort || sortOptions[0]?.value}
          options={sortOptions}
          onChange={(value) => onFilterChange('sort', value)}
          theme={theme}
          accentColor={accentColor}
        />
      )}

      {/* Search Input */}
      {showSearch && (
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: subtextColor }} />
            <input
              type="text"
              placeholder={searchPlaceholder}
              value={filters.search || ''}
              onChange={(e) => onFilterChange('search', e.target.value)}
              className="w-full pl-10 pr-10 py-2 rounded-lg text-sm"
              style={{ 
                backgroundColor: inputBg, 
                border: `1px solid ${borderColor}`,
                color: textColor 
              }}
            />
            {filters.search && (
              <button 
                onClick={() => onFilterChange('search', '')}
                className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-70"
              >
                <X className="w-4 h-4" style={{ color: subtextColor }} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Reset Button */}
      <button
        onClick={onReset}
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium hover:opacity-80 transition-opacity"
        style={{ color: subtextColor }}
      >
        <RotateCcw className="w-4 h-4" />
        Reset
      </button>
    </div>
  );
}

// Date Range Dropdown with Custom Range Support
function DateRangeDropdown({ value, onChange, onCustomRange, customStartDate, customEndDate, theme, accentColor }) {
  const [isOpen, setIsOpen] = useState(false);
  const [showCustomInputs, setShowCustomInputs] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(customStartDate || '');
  const [tempEndDate, setTempEndDate] = useState(customEndDate || '');
  const dropdownRef = useRef(null);

  const textColor = theme === 'dark' ? '#ffffff' : '#1e293b';
  const borderColor = theme === 'dark' ? '#334155' : '#e2e8f0';
  const cardBg = theme === 'dark' ? '#1e293b' : '#ffffff';
  const hoverBg = theme === 'dark' ? '#334155' : '#f1f5f9';
  const inputBg = theme === 'dark' ? '#0f172a' : '#f8fafc';

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setShowCustomInputs(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync temp dates when custom dates change
  useEffect(() => {
    setTempStartDate(customStartDate || '');
    setTempEndDate(customEndDate || '');
  }, [customStartDate, customEndDate]);

  const selectedPreset = datePresets.find(p => p.value === value) || datePresets[0];
  
  // Display custom range if selected
  const displayLabel = value === 'custom' && customStartDate && customEndDate
    ? `${customStartDate} - ${customEndDate}`
    : selectedPreset.label;

  const handleApplyCustomRange = () => {
    if (tempStartDate && tempEndDate) {
      if (onCustomRange) {
        onCustomRange(tempStartDate, tempEndDate);
      }
      onChange('custom');
      setShowCustomInputs(false);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border transition-colors"
        style={{ 
          borderColor: isOpen ? accentColor : borderColor,
          color: textColor,
          backgroundColor: 'transparent'
        }}
      >
        <Calendar className="w-4 h-4" style={{ color: accentColor }} />
        <span className="max-w-[180px] truncate">{displayLabel}</span>
        <ChevronDown className="w-4 h-4" style={{ color: textColor }} />
      </button>

      {isOpen && (
        <div 
          className="absolute top-full left-0 mt-1 py-1 rounded-lg shadow-lg z-50 min-w-[280px]"
          style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}` }}
        >
          {/* Preset options */}
          {datePresets.filter(p => p.value !== 'custom').map((preset) => (
            <button
              key={preset.value}
              onClick={() => {
                onChange(preset.value);
                setShowCustomInputs(false);
                setIsOpen(false);
              }}
              className="w-full px-4 py-2 text-left text-sm transition-colors"
              style={{ 
                backgroundColor: value === preset.value && !showCustomInputs ? `${accentColor}15` : 'transparent',
                color: value === preset.value && !showCustomInputs ? accentColor : textColor
              }}
              onMouseEnter={(e) => {
                if (value !== preset.value) e.target.style.backgroundColor = hoverBg;
              }}
              onMouseLeave={(e) => {
                if (value !== preset.value) e.target.style.backgroundColor = 'transparent';
              }}
            >
              {preset.label}
            </button>
          ))}
          
          {/* Custom Range Option */}
          <div className="border-t" style={{ borderColor }}>
            <button
              onClick={() => setShowCustomInputs(!showCustomInputs)}
              className="w-full px-4 py-2 text-left text-sm transition-colors flex items-center justify-between"
              style={{ 
                backgroundColor: value === 'custom' || showCustomInputs ? `${accentColor}15` : 'transparent',
                color: value === 'custom' || showCustomInputs ? accentColor : textColor
              }}
              onMouseEnter={(e) => {
                if (value !== 'custom' && !showCustomInputs) e.target.style.backgroundColor = hoverBg;
              }}
              onMouseLeave={(e) => {
                if (value !== 'custom' && !showCustomInputs) e.target.style.backgroundColor = 'transparent';
              }}
            >
              Custom Range
              <ChevronDown 
                className={`w-4 h-4 transition-transform ${showCustomInputs ? 'rotate-180' : ''}`} 
              />
            </button>
            
            {/* Custom Date Inputs */}
            {showCustomInputs && (
              <div className="px-4 py-3 space-y-3">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: textColor }}>
                    From
                  </label>
                  <input
                    type="date"
                    value={tempStartDate}
                    onChange={(e) => setTempStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm"
                    style={{ 
                      backgroundColor: inputBg, 
                      border: `1px solid ${borderColor}`,
                      color: textColor 
                    }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: textColor }}>
                    To
                  </label>
                  <input
                    type="date"
                    value={tempEndDate}
                    onChange={(e) => setTempEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm"
                    style={{ 
                      backgroundColor: inputBg, 
                      border: `1px solid ${borderColor}`,
                      color: textColor 
                    }}
                  />
                </div>
                <button
                  onClick={handleApplyCustomRange}
                  disabled={!tempStartDate || !tempEndDate}
                  className="w-full py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50"
                  style={{ backgroundColor: accentColor }}
                >
                  Apply
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Generic Select Dropdown
function SelectDropdown({ label, icon: Icon, value, options, onChange, theme, accentColor }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const textColor = theme === 'dark' ? '#ffffff' : '#1e293b';
  const borderColor = theme === 'dark' ? '#334155' : '#e2e8f0';
  const cardBg = theme === 'dark' ? '#1e293b' : '#ffffff';
  const hoverBg = theme === 'dark' ? '#334155' : '#f1f5f9';

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(o => o.value === value) || options[0];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border transition-colors"
        style={{ 
          borderColor: isOpen ? accentColor : borderColor,
          color: textColor,
          backgroundColor: 'transparent'
        }}
      >
        {Icon && <Icon className="w-4 h-4" style={{ color: accentColor }} />}
        {selectedOption?.label || label}
        <ChevronDown className="w-4 h-4" style={{ color: textColor }} />
      </button>

      {isOpen && (
        <div 
          className="absolute top-full left-0 mt-1 py-1 rounded-lg shadow-lg z-50 min-w-[150px]"
          style={{ backgroundColor: cardBg, border: `1px solid ${borderColor}` }}
        >
          {options.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className="w-full px-4 py-2 text-left text-sm transition-colors"
              style={{ 
                backgroundColor: value === option.value ? `${accentColor}15` : 'transparent',
                color: value === option.value ? accentColor : textColor
              }}
              onMouseEnter={(e) => {
                if (value !== option.value) e.target.style.backgroundColor = hoverBg;
              }}
              onMouseLeave={(e) => {
                if (value !== option.value) e.target.style.backgroundColor = 'transparent';
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Confirm Delete Modal
export function ConfirmModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = 'Confirm Delete',
  message = 'Are you sure you want to delete this item? This action cannot be undone.',
  confirmText = 'Delete',
  cancelText = 'Cancel',
  theme = 'light',
  accentColor = '#0B39A8',
  danger = true
}) {
  if (!isOpen) return null;

  const cardBg = theme === 'dark' ? '#1e293b' : '#ffffff';
  const textColor = theme === 'dark' ? '#ffffff' : '#1e293b';
  const subtextColor = theme === 'dark' ? '#94a3b8' : '#64748b';
  const borderColor = theme === 'dark' ? '#334155' : '#e2e8f0';

  return (
    <div 
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div 
        className="w-full max-w-md rounded-2xl p-6"
        style={{ backgroundColor: cardBg }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-xl font-bold mb-2" style={{ color: textColor }}>
          {title}
        </h3>
        <p className="mb-6" style={{ color: subtextColor }}>
          {message}
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 rounded-xl font-semibold border"
            style={{ borderColor, color: textColor }}
          >
            {cancelText}
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 px-4 py-3 rounded-xl font-semibold text-white"
            style={{ backgroundColor: danger ? '#dc2626' : accentColor }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

// Empty State Component
export function EmptyState({ 
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  theme = 'light',
  accentColor = '#0B39A8'
}) {
  const textColor = theme === 'dark' ? '#ffffff' : '#1e293b';
  const subtextColor = theme === 'dark' ? '#94a3b8' : '#64748b';

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      {Icon && (
        <div 
          className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
          style={{ backgroundColor: `${accentColor}15` }}
        >
          <Icon className="w-8 h-8" style={{ color: accentColor }} />
        </div>
      )}
      <h3 className="text-lg font-semibold mb-2" style={{ color: textColor }}>
        {title}
      </h3>
      <p className="text-sm mb-6 max-w-sm" style={{ color: subtextColor }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="px-6 py-3 rounded-xl font-semibold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: accentColor }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

// Stats Card Component
export function StatsCard({ label, value, icon: Icon, trend, theme = 'light', accentColor = '#0B39A8' }) {
  const cardBg = theme === 'dark' ? '#1e293b' : '#ffffff';
  const textColor = theme === 'dark' ? '#ffffff' : '#1e293b';
  const subtextColor = theme === 'dark' ? '#94a3b8' : '#64748b';

  return (
    <div 
      className="p-4 rounded-xl flex items-center gap-4"
      style={{ backgroundColor: cardBg }}
    >
      {Icon && (
        <div 
          className="w-12 h-12 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: `${accentColor}15` }}
        >
          <Icon className="w-6 h-6" style={{ color: accentColor }} />
        </div>
      )}
      <div>
        <p className="text-2xl font-bold" style={{ color: textColor }}>{value}</p>
        <p className="text-sm" style={{ color: subtextColor }}>{label}</p>
        {trend && (
          <p className={`text-xs ${trend > 0 ? 'text-green-500' : 'text-red-500'}`}>
            {trend > 0 ? '+' : ''}{trend}
          </p>
        )}
      </div>
    </div>
  );
}

export default FilterBar;
