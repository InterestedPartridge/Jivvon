# Medication Tracking Feature - Low Level Design (LLD)

## 1. Overview
The medication tracking system allows patients to:
- Add medications with multiple daily timings (e.g., POST_BREAKFAST, PRE_DINNER)
- View which medications are due each day based on frequency
- Mark doses as taken for specific days
- View historical dose compliance

---

## 2. Data Model

### 2.1 Backend Entities

#### Medication Entity
```java
class Medication {
    Long id;
    Patient patient;
    String medicineName;
    String dosage;
    List<Timing> timings;              // e.g., [POST_BREAKFAST, PRE_DINNER]
    LocalDate startDate;
    LocalDate endDate;                 // nullable for ongoing
    Frequency frequency;               // DAILY, WEEKLY, BI_WEEKLY, MONTHLY, CUSTOM
    String customDays;                 // comma-separated: "0,2,4" (Sun, Tue, Thu)
    Boolean reminderEnabled;
    String notes;
}

enum Timing {
    PRE_BREAKFAST, POST_BREAKFAST, 
    PRE_LUNCH, POST_LUNCH,
    PRE_DINNER, POST_DINNER,
    BEDTIME
}

enum Frequency {
    DAILY,      // Every day
    WEEKLY,     // Once per week (on same day as startDate)
    BI_WEEKLY,  // Every 2 weeks
    MONTHLY,    // Once per month
    CUSTOM      // Specific days of week
}
```

#### MedicationDoseLog Entity
```java
class MedicationDoseLog {
    Long id;
    Medication medication;
    LocalDateTime takenAt;  // When the dose was actually taken
    String notes;
}
```

### 2.2 Frontend State
```javascript
{
  medications: [
    {
      id: 1,
      medicineName: "Iron",
      dosage: "10mg",
      timings: ["PRE_DINNER"],
      startDate: "2026-02-01",
      endDate: null,
      frequency: "WEEKLY",
      customDays: null,
      notes: null,
      
      // Computed for current week:
      doseLogs: {
        "2026-01-27": null,      // Not due this day
        "2026-01-28": null,      // Not due this day
        "2026-01-29": null,      // Not due this day
        "2026-01-30": null,      // Not due this day
        "2026-01-31": null,      // Not due this day
        "2026-02-01": {          // Due today (Saturday, same weekday as startDate)
          taken: true,
          logId: 123,
          takenAt: "2026-02-01T18:30:00"
        },
        "2026-02-02": null       // Not due this day
      }
    }
  ]
}
```

---

## 3. Business Logic

### 3.1 Determining if Medication is Due on a Date

```javascript
function isMedicationDueOnDate(medication, date) {
    // Check if date is within medication period
    if (date < medication.startDate) return false;
    if (medication.endDate && date > medication.endDate) return false;
    
    const daysSinceStart = daysBetween(medication.startDate, date);
    
    switch (medication.frequency) {
        case 'DAILY':
            return true;
            
        case 'WEEKLY':
            // Due on same day of week as start date
            return date.getDay() === medication.startDate.getDay();
            
        case 'BI_WEEKLY':
            // Due every 14 days from start date
            return daysSinceStart % 14 === 0;
            
        case 'MONTHLY':
            // Due on same day of month as start date
            return date.getDate() === medication.startDate.getDate();
            
        case 'CUSTOM':
            // Due on specific days of week
            const daysArray = medication.customDays; // e.g., [0, 2, 4] for Sun, Tue, Thu
            return daysArray.includes(date.getDay());
            
        default:
            return false;
    }
}
```

### 3.2 Weekly View Logic

For a given week (Mon-Sun), for each medication:
1. For each day in the week:
   - Check if medication is due on that day using `isMedicationDueOnDate()`
   - If due, check if there's a dose log for that day
   - Display: Empty checkbox (not due), Unchecked box (due but not taken), Checked box (taken)

---

## 4. API Endpoints

### 4.1 Get Medications with Dose Logs for Week
```
GET /api/v1/medications/patients/{patientId}?weekStart=2026-01-27&weekEnd=2026-02-02
```

**Response:**
```json
[
  {
    "id": 1,
    "medicineName": "Iron",
    "dosage": "10mg",
    "timings": ["PRE_DINNER"],
    "startDate": "2026-02-01",
    "endDate": null,
    "frequency": "WEEKLY",
    "customDays": null,
    "doseLogs": [
      {
        "date": "2026-02-01",
        "taken": true,
        "logId": 123,
        "takenAt": "2026-02-01T18:30:00Z"
      }
    ]
  }
]
```

### 4.2 Mark Dose as Taken
```
POST /api/v1/medications/{medId}/doses
Content-Type: application/json

{
  "takenAt": "2026-02-01T18:30:00Z",  // Optional, defaults to now
  "notes": "Taken with food"          // Optional
}
```

### 4.3 Unmark Dose (Delete Dose Log)
```
DELETE /api/v1/medications/{medId}/doses/{logId}
```

### 4.4 Get Dose History
```
GET /api/v1/medications/{medId}/doses?from=2026-01-01&to=2026-02-01
```

---

## 5. Frontend Implementation

### 5.1 Component Structure
```
Medications.jsx
├── Header (Title + Add Button)
├── MedicationCard (for each medication)
│   ├── MedicationInfo (name, dosage, timings, frequency)
│   ├── MedicationMeta (dates, notes)
│   └── WeeklyTracker
│       └── DayCheckbox (for each day Mon-Sun)
```

### 5.2 State Management

```javascript
// Initial load
useEffect(() => {
  const weekStart = startOfWeek(currentWeek);
  const weekEnd = endOfWeek(currentWeek);
  fetchMedicationsForWeek(patientId, weekStart, weekEnd);
}, [currentWeek, patientId]);

// Fetch medications with dose logs
async function fetchMedicationsForWeek(patientId, weekStart, weekEnd) {
  const response = await fetch(
    `/api/v1/medications/patients/${patientId}/week?` +
    `weekStart=${format(weekStart, 'yyyy-MM-dd')}&` +
    `weekEnd=${format(weekEnd, 'yyyy-MM-dd')}`
  );
  const data = await response.json();
  
  // Transform to include daily status
  const medicationsWithDaily = data.map(med => ({
    ...med,
    dailyStatus: computeDailyStatus(med, weekStart, weekEnd)
  }));
  
  setMedications(medicationsWithDaily);
}

// Compute daily status for the week
function computeDailyStatus(medication, weekStart, weekEnd) {
  const dailyStatus = {};
  let currentDate = new Date(weekStart);
  
  while (currentDate <= weekEnd) {
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    const isDue = isMedicationDueOnDate(medication, currentDate);
    
    if (!isDue) {
      dailyStatus[dateStr] = { due: false };
    } else {
      // Check if there's a dose log for this date
      const log = medication.doseLogs?.find(log => 
        format(new Date(log.takenAt), 'yyyy-MM-dd') === dateStr
      );
      
      dailyStatus[dateStr] = {
        due: true,
        taken: !!log,
        logId: log?.id,
        takenAt: log?.takenAt
      };
    }
    
    currentDate = addDays(currentDate, 1);
  }
  
  return dailyStatus;
}

// Mark dose as taken
async function markDoseTaken(medId, date) {
  const response = await fetch(`/api/v1/medications/${medId}/doses`, {
    method: 'POST',
    headers: { 
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      takenAt: new Date(date).toISOString()
    })
  });
  
  if (response.ok) {
    // Refresh medications
    fetchMedicationsForWeek(patientId, weekStart, weekEnd);
  }
}

// Unmark dose
async function unmarkDose(medId, logId) {
  await fetch(`/api/v1/medications/${medId}/doses/${logId}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  
  // Refresh medications
  fetchMedicationsForWeek(patientId, weekStart, weekEnd);
}
```

### 5.3 UI Rendering Logic

```javascript
// In the WeeklyTracker component
{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((dayName, index) => {
  const date = addDays(weekStart, index);
  const dateStr = format(date, 'yyyy-MM-dd');
  const dayStatus = medication.dailyStatus[dateStr];
  
  // Not due on this day - show disabled/hidden
  if (!dayStatus.due) {
    return (
      <div key={dayName} className="flex flex-col items-center gap-1.5">
        <span className="text-xs">{dayName}</span>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center opacity-30"
             style={{ border: '2px dashed #cbd5e1' }}>
          <span className="text-xs">-</span>
        </div>
      </div>
    );
  }
  
  // Due but not taken - show unchecked box
  if (!dayStatus.taken) {
    return (
      <div key={dayName} className="flex flex-col items-center gap-1.5">
        <span className="text-xs">{dayName}</span>
        <button
          onClick={() => markDoseTaken(medication.id, date)}
          className="w-9 h-9 rounded-xl border-2 hover:bg-blue-50"
          style={{ borderColor: '#cbd5e1' }}
        />
      </div>
    );
  }
  
  // Taken - show checked box
  return (
    <div key={dayName} className="flex flex-col items-center gap-1.5">
      <span className="text-xs">{dayName}</span>
      <button
        onClick={() => unmarkDose(medication.id, dayStatus.logId)}
        className="w-9 h-9 rounded-xl flex items-center justify-center shadow-md"
        style={{ backgroundColor: '#0B39A8' }}
      >
        <Check className="w-5 h-5 text-white" strokeWidth={3} />
      </button>
    </div>
  );
})}
```

---

## 6. Backend Implementation

### 6.1 Enhanced Repository Method
```java
// In MedicationRepository
@Query("""
    SELECT m FROM Medication m
    LEFT JOIN FETCH m.doseLogs logs
    WHERE m.patient = :patient
      AND :date BETWEEN m.startDate AND COALESCE(m.endDate, :date)
      AND logs.takenAt BETWEEN :weekStart AND :weekEnd
    ORDER BY m.startDate DESC
""")
List<Medication> findByPatientWithLogsForWeek(
    Patient patient, 
    LocalDate date,
    LocalDateTime weekStart, 
    LocalDateTime weekEnd
);
```

### 6.2 Service Method Enhancement
```java
public List<MedicationResponse> listForPatientWithWeekLogs(
    Long patientId, 
    String callerEmail,
    LocalDate weekStart,
    LocalDate weekEnd
) {
    Patient patient = getPatientByEmail(callerEmail);
    if (!patient.getId().equals(patientId)) {
        throw new AccessDeniedException("Access denied");
    }
    
    LocalDateTime weekStartTime = weekStart.atStartOfDay();
    LocalDateTime weekEndTime = weekEnd.atTime(23, 59, 59);
    
    List<Medication> meds = medicationRepository
        .findByPatientWithLogsForWeek(patient, LocalDate.now(), weekStartTime, weekEndTime);
    
    return meds.stream()
        .map(this::toResponseWithLogs)
        .collect(Collectors.toList());
}
```

---

## 7. Implementation Steps

### Phase 1: Backend Enhancement ✅ (Already Done)
- [x] Medication entity with List<Timing>
- [x] MedicationDoseLog entity
- [x] POST /doses endpoint
- [x] GET /doses endpoint

### Phase 2: Frontend Logic (To Fix)
- [ ] Remove random dose generation
- [ ] Implement `isMedicationDueOnDate()` function
- [ ] Implement `computeDailyStatus()` function
- [ ] Update `fetchMedications()` to compute daily status
- [ ] Update UI to show:
  - Dashed border for "not due" days
  - Empty checkbox for "due but not taken"
  - Filled checkbox for "taken"

### Phase 3: API Integration
- [ ] Implement `markDoseTaken()` API call
- [ ] Implement `unmarkDose()` API call
- [ ] Handle optimistic updates
- [ ] Add error handling and retry logic

### Phase 4: Testing
- [ ] Test DAILY frequency
- [ ] Test WEEKLY frequency (Iron example)
- [ ] Test CUSTOM frequency
- [ ] Test dose marking/unmarking
- [ ] Test week navigation

---

## 8. Example Scenarios

### Scenario 1: Daily Medication
```
Medication: Vitamin D, 1000IU
Timings: [POST_BREAKFAST]
Frequency: DAILY
Start: 2026-01-27

Weekly View (Jan 27 - Feb 2):
Mon Tue Wed Thu Fri Sat Sun
[✓] [✓] [ ] [✓] [ ] [ ] [ ]

- All days show checkbox (due every day)
- Mon, Tue, Thu marked as taken
- Wed, Fri, Sat, Sun not taken yet
```

### Scenario 2: Weekly Medication
```
Medication: Iron, 10mg
Timings: [PRE_DINNER]
Frequency: WEEKLY
Start: 2026-02-01 (Saturday)

Weekly View (Jan 27 - Feb 2):
Mon Tue Wed Thu Fri Sat Sun
[-] [-] [-] [-] [-] [✓] [-]

- Only Saturday shows checkbox (started on Saturday, so due every Saturday)
- Saturday marked as taken
- Other days show dashed border (not due)
```

### Scenario 3: Custom Days
```
Medication: Blood Pressure, 5mg
Timings: [POST_BREAKFAST, POST_DINNER]
Frequency: CUSTOM
CustomDays: [1, 3, 5] (Mon, Wed, Fri)
Start: 2026-01-27

Weekly View (Jan 27 - Feb 2):
Mon Tue Wed Thu Fri Sat Sun
[✓] [-] [ ] [-] [✓] [-] [-]

- Mon, Wed, Fri show checkboxes (custom days)
- Mon and Fri marked as taken
- Wed not taken yet
- Other days show dashed border (not due)
```

---

## 9. Key Issues in Current Implementation

1. **Random Dose Generation** ❌
   ```javascript
   // CURRENT (WRONG):
   doses: {
     Mon: Math.random() > 0.5,  // Random!
     Tue: Math.random() > 0.5,
     ...
   }
   ```

2. **No Frequency Logic** ❌
   - Not checking if medication is due on specific days
   - Should respect WEEKLY, CUSTOM, etc.

3. **No Dose Log Integration** ❌
   - Not fetching actual dose logs from backend
   - Not calling POST /doses when user marks taken

4. **Incorrect Day Labels** ❌
   - Using ['Mon', 'Tue', ...] but not matching to actual calendar dates

---

## 10. Next Steps

1. **Implement frequency calculation logic** in frontend
2. **Fetch dose logs from backend** for the current week
3. **Update UI rendering** to show correct status per day
4. **Implement mark/unmark** API calls
5. **Add visual indicators** for different states (due, not due, taken)

This LLD provides the complete blueprint for fixing the medication tracking feature!
