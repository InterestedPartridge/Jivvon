# JIVVON Pages - Low Level Design (LLD)

## Overview

This document defines the design for all main pages with consistent filtering, sorting, and future integration capabilities.

---

## 1. Common Components

### 1.1 Filter Bar Component
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [📅 Date Range ▾] [📊 Status ▾] [🏷️ Category ▾] [🔍 Search...] [↻ Reset]  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Common Filter Types
| Filter | Type | Options |
|--------|------|---------|
| Date Range | DatePicker | Today, This Week, This Month, Custom Range |
| Search | Text Input | Search across relevant fields |
| Sort By | Dropdown | Date (Newest/Oldest), Name (A-Z/Z-A) |
| View Mode | Toggle | Grid / List |

### 1.3 Common Actions
- **View**: Open detail modal/page
- **Edit**: Modify record
- **Delete**: Remove with confirmation
- **Download**: For documents
- **Export**: Export filtered data (future)

---

## 2. Documents Page

### 2.1 Layout
```
┌─────────────────────────────────────────────────────────────────────────────┐
│  📄 Documents                                                    [+ Upload] │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─── Category Tabs ───────────────────────────────────────────────────┐   │
│  │ [All] [Prescriptions] [Lab Reports] [Discharge] [Vaccination] [More]│   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── Filters ─────────────────────────────────────────────────────────┐   │
│  │ 📅 Date: [All Time ▾]  🔍 [Search documents...]  📊 Sort: [Newest ▾]│   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── Results: 12 documents ───────────────────────────────────────────┐   │
│  │                                                                     │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │   │
│  │  │ 📋 Rx        │  │ 🧪 Lab       │  │ 💉 Vaccine   │              │   │
│  │  │ Dr. Smith    │  │ Blood Test   │  │ COVID-19     │              │   │
│  │  │ Feb 5, 2026  │  │ Feb 1, 2026  │  │ Jan 15, 2026 │              │   │
│  │  │ [👁] [⬇] [🗑]│  │ [👁] [⬇] [🗑]│  │ [👁] [⬇] [🗑]│              │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘              │   │
│  │                                                                     │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Filters
| Filter | Type | Options |
|--------|------|---------|
| Category | Tabs | All, Prescriptions, Lab Reports, Discharge Summaries, Vaccinations, Insurance, Other |
| Date Range | Dropdown | All Time, Today, This Week, This Month, This Year, Custom |
| Search | Text | Searches: name, doctor, lab, notes |
| Sort | Dropdown | Newest First, Oldest First, Name A-Z |

### 2.3 Document Card Actions
- **View**: Open in modal/new tab
- **Download**: Download file
- **Delete**: Delete with confirmation
- **Extract** (future): AI extraction for Rx/Lab

### 2.4 API Endpoints
```
GET  /api/v1/documents/all?category=&dateFrom=&dateTo=&search=&sort=&page=&size=
GET  /api/v1/documents/{type}  (prescriptions, lab-reports, etc.)
POST /api/v1/documents/{type}
DELETE /api/v1/documents/{type}/{id}
```

---

## 3. Medications Page

### 3.1 Layout
```
┌─────────────────────────────────────────────────────────────────────────────┐
│  💊 Medications                                            [+ Add Medication]│
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─── Quick Stats ─────────────────────────────────────────────────────┐   │
│  │  Active: 5  │  Due Today: 3  │  Missed: 1  │  Completed: 12        │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── Filters ─────────────────────────────────────────────────────────┐   │
│  │ 📊 Status: [All ▾]  ⏰ Timing: [All ▾]  🔍 [Search...]  [↻ Reset]  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── Week View ───────────────────────────────────────────────────────┐   │
│  │         Mon   Tue   Wed   Thu   Fri   Sat   Sun                     │   │
│  │  ┌────────────────────────────────────────────────────────────┐    │   │
│  │  │ Metformin   ✅    ✅    ⏳    ○     ○     ○     ○          │    │   │
│  │  │ 500mg                                                       │    │   │
│  │  └────────────────────────────────────────────────────────────┘    │   │
│  │  ┌────────────────────────────────────────────────────────────┐    │   │
│  │  │ Lisinopril  ✅    ❌    ⏳    ○     ○     ○     ○          │    │   │
│  │  │ 10mg                                                        │    │   │
│  │  └────────────────────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘

Legend: ✅ Taken  ❌ Missed  ⏳ Due  ○ Upcoming
```

### 3.2 Filters
| Filter | Type | Options |
|--------|------|---------|
| Status | Dropdown | All, Active Only, Stopped, Completed |
| Timing | Dropdown | All, Morning, Afternoon, Evening, Night |
| Week | Date Picker | Navigate weeks |
| Search | Text | Search medication name |

### 3.3 Medication Card Actions
- **Mark Taken**: Log dose for today
- **Edit**: Modify medication details
- **Stop**: End medication (soft stop)
- **Delete**: Remove medication
- **View History**: See dose history

### 3.4 API Endpoints
```
GET  /api/v1/medications/my?status=&timing=&date=&search=
POST /api/v1/medications
PUT  /api/v1/medications/{id}
DELETE /api/v1/medications/{id}
POST /api/v1/medications/{id}/doses
GET  /api/v1/medications/{id}/doses?from=&to=
```

---

## 4. Vitals Page

### 4.1 Layout
```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ❤️ Vitals                                                    [+ Add Vital] │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─── Quick Summary ───────────────────────────────────────────────────┐   │
│  │  🩸 BP: 120/80  │  💓 HR: 72  │  🌡️ Temp: 98.6  │  ⚖️ Wt: 70kg    │   │
│  │     Normal          Normal         Normal            -0.5kg         │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── Filters ─────────────────────────────────────────────────────────┐   │
│  │ 📊 Type: [All ▾]  📅 Range: [Last 7 Days ▾]  📈 View: [Chart ▾]    │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── Vital Type Tabs ─────────────────────────────────────────────────┐   │
│  │ [All] [Blood Pressure] [Heart Rate] [Temperature] [Weight] [Sugar] │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── Chart View ──────────────────────────────────────────────────────┐   │
│  │     ▲                                                               │   │
│  │ 140 │          ●                                                    │   │
│  │ 130 │    ●           ●                                              │   │
│  │ 120 │ ●     ●     ●     ●     ●                                     │   │
│  │ 110 │                                                               │   │
│  │     └──────────────────────────────────────────────► Date           │   │
│  │       Feb 1  Feb 2  Feb 3  Feb 4  Feb 5  Feb 6                     │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── History List ────────────────────────────────────────────────────┐   │
│  │  Feb 6, 10:30 AM  │  Blood Pressure  │  120/80 mmHg  │  Normal [🗑] │   │
│  │  Feb 6, 08:00 AM  │  Blood Sugar     │  95 mg/dL     │  Normal [🗑] │   │
│  │  Feb 5, 09:00 PM  │  Heart Rate      │  68 bpm       │  Normal [🗑] │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Filters
| Filter | Type | Options |
|--------|------|---------|
| Vital Type | Tabs/Dropdown | All, Blood Pressure, Heart Rate, Temperature, Weight, Blood Sugar, SpO2 |
| Date Range | Dropdown | Today, Last 7 Days, Last 30 Days, This Year, Custom |
| View Mode | Toggle | Chart / List / Both |
| Status | Dropdown | All, Normal, Abnormal |

### 4.3 Vital Actions
- **Add**: Log new vital reading
- **Delete**: Remove reading
- **View Trend**: See chart for specific vital
- **Export** (future): Export data

### 4.4 API Endpoints
```
GET  /api/v1/vitals?type=&dateFrom=&dateTo=&status=
GET  /api/v1/vitals/latest
GET  /api/v1/vitals/type/{type}
POST /api/v1/vitals
DELETE /api/v1/vitals/{id}
GET  /api/v1/vitals/stats?dateFrom=&dateTo=
```

---

## 5. Appointments Page

### 5.1 Layout
```
┌─────────────────────────────────────────────────────────────────────────────┐
│  📅 Appointments                                         [+ New Appointment] │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─── Quick Stats ─────────────────────────────────────────────────────┐   │
│  │  Upcoming: 3  │  Today: 1  │  This Week: 2  │  Completed: 15        │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── Filters ─────────────────────────────────────────────────────────┐   │
│  │ 📊 Status: [All ▾]  📅 Date: [All ▾]  🏥 Type: [All ▾]  🔍 Search  │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── Status Tabs ─────────────────────────────────────────────────────┐   │
│  │ [All] [Upcoming] [Today] [Past] [Cancelled]                         │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  ┌─── Appointments List ───────────────────────────────────────────────┐   │
│  │                                                                     │   │
│  │  ┌─────────────────────────────────────────────────────────────┐   │   │
│  │  │ 🟢 TODAY                                                     │   │   │
│  │  │ ┌─────────────────────────────────────────────────────────┐ │   │   │
│  │  │ │ 10:30 AM  │  Dr. Smith  │  General Checkup  │ [Edit][❌]│ │   │   │
│  │  │ │           │  City Hospital                   │           │ │   │   │
│  │  │ └─────────────────────────────────────────────────────────┘ │   │   │
│  │  └─────────────────────────────────────────────────────────────┘   │   │
│  │                                                                     │   │
│  │  ┌─────────────────────────────────────────────────────────────┐   │   │
│  │  │ 🔵 UPCOMING                                                  │   │   │
│  │  │ ┌─────────────────────────────────────────────────────────┐ │   │   │
│  │  │ │ Feb 10, 2:00 PM │ Dr. Johnson │ Follow-up  │ [Edit][❌] │ │   │   │
│  │  │ └─────────────────────────────────────────────────────────┘ │   │   │
│  │  │ ┌─────────────────────────────────────────────────────────┐ │   │   │
│  │  │ │ Feb 15, 9:00 AM │ Dr. Lee     │ Lab Review │ [Edit][❌] │ │   │   │
│  │  │ └─────────────────────────────────────────────────────────┘ │   │   │
│  │  └─────────────────────────────────────────────────────────────┘   │   │
│  │                                                                     │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Filters
| Filter | Type | Options |
|--------|------|---------|
| Status | Tabs | All, Upcoming, Today, Past, Cancelled |
| Date Range | Dropdown | All, Today, This Week, This Month, Custom |
| Appointment Type | Dropdown | All, Checkup, Follow-up, Consultation, Lab Review, Emergency |
| Doctor | Dropdown | All doctors (from history) |
| Search | Text | Search doctor, clinic, notes |

### 5.3 Appointment Actions
- **Edit**: Modify appointment details
- **Cancel**: Cancel appointment
- **Delete**: Remove from history
- **Reschedule**: Change date/time
- **Add to Calendar** (future): Sync with device calendar

### 5.4 API Endpoints
```
GET  /api/v1/appointments?status=&dateFrom=&dateTo=&type=&doctor=&search=
GET  /api/v1/appointments/upcoming
GET  /api/v1/appointments/today
GET  /api/v1/appointments/past
POST /api/v1/appointments
PUT  /api/v1/appointments/{id}
DELETE /api/v1/appointments/{id}
PATCH /api/v1/appointments/{id}/cancel
GET  /api/v1/appointments/stats
```

---

## 6. Common Filter Component Design

### 6.1 FilterBar Component Props
```typescript
interface FilterBarProps {
  filters: FilterConfig[];
  values: FilterValues;
  onChange: (values: FilterValues) => void;
  onReset: () => void;
  showSearch?: boolean;
  searchPlaceholder?: string;
}

interface FilterConfig {
  key: string;
  label: string;
  type: 'select' | 'date' | 'dateRange' | 'search' | 'tabs';
  options?: { value: string; label: string }[];
  defaultValue?: any;
}
```

### 6.2 Date Range Presets
```javascript
const datePresets = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Range' },
];
```

### 6.3 Filter State Management
```javascript
// Hook for filter management
function useFilters(defaultFilters) {
  const [filters, setFilters] = useState(defaultFilters);
  const [debouncedFilters, setDebouncedFilters] = useState(defaultFilters);
  
  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters]);
  
  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };
  
  const resetFilters = () => {
    setFilters(defaultFilters);
  };
  
  return { filters, debouncedFilters, updateFilter, resetFilters };
}
```

---

## 7. Backend Filter Implementation

### 7.1 Common Query Parameters
```java
public class BaseFilterParams {
    private String search;
    private LocalDate dateFrom;
    private LocalDate dateTo;
    private String sortBy;      // field name
    private String sortDir;     // ASC or DESC
    private Integer page;       // 0-based
    private Integer size;       // default 20
}
```

### 7.2 Repository Query Example
```java
@Query("""
    SELECT a FROM Appointment a 
    WHERE a.patient.id = :patientId
    AND (:status IS NULL OR a.status = :status)
    AND (:dateFrom IS NULL OR a.appointmentDate >= :dateFrom)
    AND (:dateTo IS NULL OR a.appointmentDate <= :dateTo)
    AND (:search IS NULL OR 
         LOWER(a.doctorName) LIKE LOWER(CONCAT('%', :search, '%')) OR
         LOWER(a.clinicName) LIKE LOWER(CONCAT('%', :search, '%')))
    ORDER BY a.appointmentDate DESC
""")
Page<Appointment> findWithFilters(
    @Param("patientId") Long patientId,
    @Param("status") AppointmentStatus status,
    @Param("dateFrom") LocalDate dateFrom,
    @Param("dateTo") LocalDate dateTo,
    @Param("search") String search,
    Pageable pageable
);
```

---

## 8. Implementation Checklist

### Documents Page
- [x] Category tabs
- [ ] Date range filter
- [ ] Search filter
- [ ] Sort options
- [ ] Delete functionality
- [ ] Empty state

### Medications Page
- [x] Week view with status
- [ ] Status filter (Active/Stopped)
- [ ] Timing filter
- [ ] Search filter
- [ ] Week navigation
- [ ] Delete functionality

### Vitals Page
- [ ] Vital type tabs
- [ ] Date range filter
- [ ] Chart/List toggle
- [ ] Quick summary cards
- [ ] Delete functionality
- [ ] Trend visualization

### Appointments Page
- [ ] Status tabs
- [ ] Date range filter
- [ ] Type filter
- [ ] Search filter
- [ ] Grouped by date
- [ ] Delete functionality

---

## 9. File Structure

```
frontend/src/
├── components/
│   └── common/
│       ├── FilterBar.jsx
│       ├── DateRangePicker.jsx
│       ├── SearchInput.jsx
│       ├── SortDropdown.jsx
│       ├── EmptyState.jsx
│       ├── ConfirmModal.jsx
│       └── Pagination.jsx
├── hooks/
│   ├── useFilters.js
│   ├── useDebounce.js
│   └── usePagination.js
└── pages/
    ├── Documents/
    │   ├── Documents.jsx
    │   └── components/
    ├── Medications/
    │   ├── Medications.jsx
    │   └── components/
    ├── Vitals/
    │   ├── Vitals.jsx
    │   └── components/
    └── Appointments/
        ├── Appointments.jsx
        └── components/
```

---

This LLD provides a consistent, extensible design across all pages with filtering capabilities ready for future enhancements.
