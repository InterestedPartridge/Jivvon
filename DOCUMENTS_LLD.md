# Documents Module - Low Level Design (LLD)

## 1. Overview

The Documents module manages all medical documents with specialized handling for each document type, enabling future AI-powered features like medicine extraction from prescriptions and vitals extraction from lab reports.

---

## 2. Document Types & Future Features

| Document Type | Storage | Future Features |
|---------------|---------|-----------------|
| **Prescription** | `prescriptions` table | Extract medicines → Add to Medications, OCR text extraction, Doctor/Clinic linking |
| **Lab Report** | `lab_reports` table | Extract vitals → Add to Vitals tracker, Trend analysis, Abnormal value alerts |
| **Discharge Summary** | `discharge_summaries` table | Extract diagnoses, procedures, follow-up instructions, medication changes |
| **Vaccination Record** | `vaccination_records` table | Track immunization history, Due date reminders, Certificate generation |
| **Insurance Card** | `insurance_cards` table | Policy details extraction, Claim tracking, Expiry reminders |
| **Other Documents** | `other_documents` table | Generic storage for miscellaneous documents |

---

## 3. Database Schema

### 3.1 Prescriptions Table (Existing - Enhanced)
```sql
CREATE TABLE prescriptions (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    
    -- Document Info
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    
    -- Prescription Details
    doctor_name VARCHAR(255),
    clinic_name VARCHAR(255),
    visit_date DATE NOT NULL,
    diagnosis TEXT,
    
    -- AI Extraction Status
    extraction_status ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED') DEFAULT 'PENDING',
    extracted_text TEXT,
    extracted_medicines JSON,  -- [{name, dosage, frequency, duration}]
    
    -- Metadata
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (patient_id) REFERENCES patients(id)
);
```

### 3.2 Lab Reports Table (Existing - Enhanced)
```sql
CREATE TABLE lab_reports (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    
    -- Document Info
    report_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    
    -- Lab Report Details
    test_date DATE NOT NULL,
    lab_name VARCHAR(255),
    doctor_name VARCHAR(255),
    category ENUM('BLOOD_TEST', 'URINE_TEST', 'IMAGING', 'BIOPSY', 'OTHER') NOT NULL,
    
    -- AI Extraction Status
    extraction_status ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED') DEFAULT 'PENDING',
    extracted_vitals JSON,  -- [{name, value, unit, normalRange, isAbnormal}]
    
    -- Status & Metadata
    status ENUM('PENDING', 'READY', 'REVIEWED') DEFAULT 'READY',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (patient_id) REFERENCES patients(id)
);
```

### 3.3 Discharge Summaries Table (New)
```sql
CREATE TABLE discharge_summaries (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    
    -- Document Info
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    
    -- Discharge Details
    hospital_name VARCHAR(255),
    admission_date DATE,
    discharge_date DATE NOT NULL,
    treating_doctor VARCHAR(255),
    department VARCHAR(100),
    
    -- Medical Info
    diagnosis TEXT,
    procedures_performed TEXT,
    discharge_instructions TEXT,
    follow_up_date DATE,
    
    -- AI Extraction
    extraction_status ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED') DEFAULT 'PENDING',
    extracted_data JSON,
    
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (patient_id) REFERENCES patients(id)
);
```

### 3.4 Vaccination Records Table (New)
```sql
CREATE TABLE vaccination_records (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    
    -- Document Info
    file_name VARCHAR(255),
    file_path VARCHAR(500),
    file_size BIGINT,
    mime_type VARCHAR(100),
    
    -- Vaccination Details
    vaccine_name VARCHAR(255) NOT NULL,
    vaccination_date DATE NOT NULL,
    dose_number INT,  -- 1st, 2nd, booster
    total_doses INT,
    next_due_date DATE,
    
    -- Provider Info
    administered_by VARCHAR(255),
    facility_name VARCHAR(255),
    batch_number VARCHAR(100),
    
    -- Status
    certificate_number VARCHAR(100),
    is_verified BOOLEAN DEFAULT FALSE,
    
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (patient_id) REFERENCES patients(id)
);
```

### 3.5 Insurance Cards Table (New)
```sql
CREATE TABLE insurance_cards (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    
    -- Document Info (front/back images)
    front_file_path VARCHAR(500),
    back_file_path VARCHAR(500),
    file_size BIGINT,
    
    -- Insurance Details
    provider_name VARCHAR(255) NOT NULL,
    policy_number VARCHAR(100),
    group_number VARCHAR(100),
    member_id VARCHAR(100),
    
    -- Validity
    effective_date DATE,
    expiry_date DATE,
    
    -- Coverage Info
    plan_type VARCHAR(100),  -- HMO, PPO, etc.
    coverage_details JSON,
    
    -- Contacts
    customer_service_phone VARCHAR(20),
    claims_phone VARCHAR(20),
    
    -- AI Extraction
    extraction_status ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED') DEFAULT 'PENDING',
    
    is_primary BOOLEAN DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (patient_id) REFERENCES patients(id)
);
```

### 3.6 Other Documents Table (New)
```sql
CREATE TABLE other_documents (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    patient_id BIGINT NOT NULL,
    
    -- Document Info
    document_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    
    -- Categorization
    document_type VARCHAR(100),  -- User-defined type
    document_date DATE,
    
    -- Metadata
    description TEXT,
    tags JSON,  -- ["tag1", "tag2"]
    
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (patient_id) REFERENCES patients(id)
);
```

---

## 4. API Design

### 4.1 Prescriptions API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/prescriptions` | List all prescriptions |
| GET | `/api/v1/prescriptions/{id}` | Get single prescription |
| POST | `/api/v1/prescriptions` | Upload new prescription |
| PUT | `/api/v1/prescriptions/{id}` | Update prescription details |
| DELETE | `/api/v1/prescriptions/{id}` | Delete prescription |
| GET | `/api/v1/prescriptions/{id}/download` | Download file |
| GET | `/api/v1/prescriptions/{id}/view` | View file (inline) |
| POST | `/api/v1/prescriptions/{id}/extract` | Trigger AI extraction |
| GET | `/api/v1/prescriptions/{id}/medicines` | Get extracted medicines |
| POST | `/api/v1/prescriptions/{id}/medicines/add-to-tracker` | Add extracted medicines to medication tracker |

### 4.2 Lab Reports API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/lab-reports` | List all lab reports |
| GET | `/api/v1/lab-reports/category/{category}` | List by category |
| GET | `/api/v1/lab-reports/{id}` | Get single lab report |
| POST | `/api/v1/lab-reports` | Upload new lab report |
| PUT | `/api/v1/lab-reports/{id}` | Update lab report details |
| DELETE | `/api/v1/lab-reports/{id}` | Delete lab report |
| GET | `/api/v1/lab-reports/{id}/download` | Download file |
| POST | `/api/v1/lab-reports/{id}/extract` | Trigger AI extraction |
| GET | `/api/v1/lab-reports/{id}/vitals` | Get extracted vitals |
| POST | `/api/v1/lab-reports/{id}/vitals/add-to-tracker` | Add extracted vitals to vitals tracker |

### 4.3 Discharge Summaries API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/discharge-summaries` | List all discharge summaries |
| GET | `/api/v1/discharge-summaries/{id}` | Get single discharge summary |
| POST | `/api/v1/discharge-summaries` | Upload new discharge summary |
| PUT | `/api/v1/discharge-summaries/{id}` | Update details |
| DELETE | `/api/v1/discharge-summaries/{id}` | Delete discharge summary |
| GET | `/api/v1/discharge-summaries/{id}/download` | Download file |
| POST | `/api/v1/discharge-summaries/{id}/extract` | Trigger AI extraction |

### 4.4 Vaccination Records API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/vaccinations` | List all vaccination records |
| GET | `/api/v1/vaccinations/upcoming` | Get upcoming vaccinations |
| GET | `/api/v1/vaccinations/{id}` | Get single record |
| POST | `/api/v1/vaccinations` | Add new vaccination record |
| PUT | `/api/v1/vaccinations/{id}` | Update record |
| DELETE | `/api/v1/vaccinations/{id}` | Delete record |
| GET | `/api/v1/vaccinations/{id}/download` | Download certificate |
| GET | `/api/v1/vaccinations/certificate` | Generate combined certificate |

### 4.5 Insurance Cards API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/insurance-cards` | List all insurance cards |
| GET | `/api/v1/insurance-cards/{id}` | Get single card |
| POST | `/api/v1/insurance-cards` | Upload new insurance card |
| PUT | `/api/v1/insurance-cards/{id}` | Update card details |
| DELETE | `/api/v1/insurance-cards/{id}` | Delete card |
| GET | `/api/v1/insurance-cards/{id}/download` | Download image |
| POST | `/api/v1/insurance-cards/{id}/extract` | Trigger OCR extraction |
| PATCH | `/api/v1/insurance-cards/{id}/set-primary` | Set as primary insurance |

### 4.6 Other Documents API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/documents/other` | List all other documents |
| GET | `/api/v1/documents/other/{id}` | Get single document |
| POST | `/api/v1/documents/other` | Upload new document |
| PUT | `/api/v1/documents/other/{id}` | Update document |
| DELETE | `/api/v1/documents/other/{id}` | Delete document |
| GET | `/api/v1/documents/other/{id}/download` | Download file |

### 4.7 Unified Documents API (Aggregation)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/documents/all` | Get all documents (unified view) |
| GET | `/api/v1/documents/search?q={query}` | Search across all documents |
| GET | `/api/v1/documents/recent?limit=10` | Get recent documents |
| GET | `/api/v1/documents/stats` | Get document statistics |

---

## 5. Backend Architecture

### 5.1 Package Structure
```
com.jivvon.jivvon/
├── controller/
│   ├── PrescriptionController.java
│   ├── LabReportController.java
│   ├── DischargeSummaryController.java
│   ├── VaccinationController.java
│   ├── InsuranceCardController.java
│   ├── OtherDocumentController.java
│   └── UnifiedDocumentController.java
├── service/
│   ├── PrescriptionService.java
│   ├── LabReportService.java
│   ├── DischargeSummaryService.java
│   ├── VaccinationService.java
│   ├── InsuranceCardService.java
│   ├── OtherDocumentService.java
│   ├── DocumentExtractionService.java  // AI extraction
│   └── FileStorageService.java
├── repository/
│   ├── PrescriptionRepository.java
│   ├── LabReportRepository.java
│   ├── DischargeSummaryRepository.java
│   ├── VaccinationRepository.java
│   ├── InsuranceCardRepository.java
│   └── OtherDocumentRepository.java
├── entity/
│   ├── Prescription.java
│   ├── LabReport.java
│   ├── DischargeSummary.java
│   ├── VaccinationRecord.java
│   ├── InsuranceCard.java
│   └── OtherDocument.java
├── dto/
│   ├── prescription/
│   │   ├── PrescriptionRequest.java
│   │   ├── PrescriptionResponse.java
│   │   └── ExtractedMedicineDTO.java
│   ├── labreport/
│   │   ├── LabReportRequest.java
│   │   ├── LabReportResponse.java
│   │   └── ExtractedVitalDTO.java
│   └── ... (similar for other types)
└── storage/
    └── FileStorageService.java
```

### 5.2 File Storage Structure
```
uploads/
├── prescriptions/
│   └── {patientId}/
│       └── {uuid}-{filename}
├── lab-reports/
│   └── {patientId}/
│       └── {uuid}-{filename}
├── discharge-summaries/
│   └── {patientId}/
│       └── {uuid}-{filename}
├── vaccinations/
│   └── {patientId}/
│       └── {uuid}-{filename}
├── insurance-cards/
│   └── {patientId}/
│       ├── {uuid}-front-{filename}
│       └── {uuid}-back-{filename}
└── other/
    └── {patientId}/
        └── {uuid}-{filename}
```

---

## 6. Frontend Architecture

### 6.1 Component Structure
```
src/pages/Documents/
├── Documents.jsx                 // Main container with tabs
├── components/
│   ├── DocumentTabs.jsx          // Category tabs
│   ├── DocumentGrid.jsx          // Grid view for documents
│   ├── DocumentList.jsx          // List view for documents
│   ├── SearchBar.jsx             // Search component
│   │
│   ├── prescriptions/
│   │   ├── PrescriptionCard.jsx
│   │   ├── PrescriptionDetail.jsx
│   │   ├── PrescriptionUpload.jsx
│   │   └── ExtractedMedicines.jsx    // Show extracted medicines
│   │
│   ├── lab-reports/
│   │   ├── LabReportCard.jsx
│   │   ├── LabReportDetail.jsx
│   │   ├── LabReportUpload.jsx
│   │   └── ExtractedVitals.jsx       // Show extracted vitals
│   │
│   ├── discharge-summaries/
│   │   ├── DischargeSummaryCard.jsx
│   │   ├── DischargeSummaryDetail.jsx
│   │   └── DischargeSummaryUpload.jsx
│   │
│   ├── vaccinations/
│   │   ├── VaccinationCard.jsx
│   │   ├── VaccinationDetail.jsx
│   │   ├── VaccinationUpload.jsx
│   │   └── VaccinationTimeline.jsx   // Timeline view
│   │
│   ├── insurance/
│   │   ├── InsuranceCard.jsx
│   │   ├── InsuranceDetail.jsx
│   │   └── InsuranceUpload.jsx
│   │
│   └── other/
│       ├── OtherDocCard.jsx
│       └── OtherDocUpload.jsx
│
└── hooks/
    ├── usePrescriptions.js
    ├── useLabReports.js
    ├── useDischargeSummaries.js
    ├── useVaccinations.js
    ├── useInsuranceCards.js
    └── useOtherDocuments.js
```

### 6.2 API Service Structure
```javascript
// src/services/documents/
├── prescriptionAPI.js
├── labReportAPI.js
├── dischargeSummaryAPI.js
├── vaccinationAPI.js
├── insuranceCardAPI.js
├── otherDocumentAPI.js
└── index.js  // Unified export
```

---

## 7. UI/UX Design

### 7.1 Documents Page Layout
```
┌─────────────────────────────────────────────────────────────────┐
│  Documents                                    [Search] [+Upload] │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────┐ │
│  │   All    │ │Prescrip- │ │   Lab    │ │Discharge │ │Vaccina-│ │
│  │   (12)   │ │  tions   │ │ Reports  │ │Summaries │ │ tions  │ │
│  └──────────┘ │   (4)    │ │   (5)    │ │   (2)    │ │  (1)   │ │
│               └──────────┘ └──────────┘ └──────────┘ └────────┘ │
│                                                                  │
│  ┌──────────┐ ┌──────────┐                                      │
│  │Insurance │ │  Other   │                                      │
│  │   (0)    │ │   (0)    │                                      │
│  └──────────┘ └──────────┘                                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │ 📋 Prescription │  │ 📋 Prescription │  │ 🧪 Lab Report   │  │
│  │ Dr. Smith       │  │ Dr. Johnson     │  │ Blood Test      │  │
│  │ Feb 5, 2026     │  │ Jan 20, 2026    │  │ Feb 1, 2026     │  │
│  │                 │  │                 │  │                 │  │
│  │ [View] [⬇️] [🗑️]│  │ [View] [⬇️] [🗑️]│  │ [View] [⬇️] [🗑️]│  │
│  │                 │  │                 │  │                 │  │
│  │ [Extract Meds]  │  │ [Extract Meds]  │  │ [Extract Vitals]│  │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 7.2 Prescription Detail View
```
┌─────────────────────────────────────────────────────────────────┐
│  ← Back                                              [⬇️] [🗑️]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  📋 Prescription                                                 │
│  ─────────────────                                              │
│  Doctor: Dr. Smith                                              │
│  Clinic: City Hospital                                          │
│  Date: February 5, 2026                                         │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                                                           │  │
│  │              [PDF/Image Preview]                          │  │
│  │                                                           │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ 💊 Extracted Medicines                    [Add All to Rx] │  │
│  ├───────────────────────────────────────────────────────────┤  │
│  │ □ Amoxicillin 500mg - 3 times daily - 7 days      [Add]  │  │
│  │ □ Paracetamol 650mg - As needed - 5 days          [Add]  │  │
│  │ □ Omeprazole 20mg - Once daily - 14 days          [Add]  │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 7.3 Lab Report Detail View
```
┌─────────────────────────────────────────────────────────────────┐
│  ← Back                                              [⬇️] [🗑️]  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  🧪 Blood Test Report                                           │
│  ────────────────────                                           │
│  Lab: Quest Diagnostics                                         │
│  Test Date: February 1, 2026                                    │
│  Doctor: Dr. Johnson                                            │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │ 📊 Extracted Vitals                  [Add All to Vitals]  │  │
│  ├───────────────────────────────────────────────────────────┤  │
│  │ Parameter      │ Value  │ Normal Range │ Status   │ Add   │  │
│  ├────────────────┼────────┼──────────────┼──────────┼───────┤  │
│  │ Hemoglobin     │ 14.2   │ 13.5-17.5    │ ✅ Normal│ [+]   │  │
│  │ Blood Sugar    │ 126    │ 70-100       │ ⚠️ High  │ [+]   │  │
│  │ Cholesterol    │ 210    │ <200         │ ⚠️ High  │ [+]   │  │
│  │ BP Systolic    │ 128    │ <120         │ ⚠️ High  │ [+]   │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              [PDF Preview]                                │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 8. Data Flow Diagrams

### 8.1 Document Upload Flow
```
User                    Frontend                   Backend                    Storage
 │                         │                          │                          │
 ├─ Select File ──────────►│                          │                          │
 │                         │                          │                          │
 ├─ Fill Details ─────────►│                          │                          │
 │                         │                          │                          │
 │                         ├─ POST /prescriptions ───►│                          │
 │                         │   (multipart/form-data)  │                          │
 │                         │                          ├─ Save File ─────────────►│
 │                         │                          │                          │
 │                         │                          ├─ Save Metadata ─────────►│ DB
 │                         │                          │                          │
 │                         │                          ├─ Queue for Extraction ──►│ Async
 │                         │                          │                          │
 │                         │◄─ 201 Created ───────────┤                          │
 │                         │                          │                          │
 │◄─ Show Success ─────────┤                          │                          │
```

### 8.2 AI Extraction Flow (Future)
```
Background Job              AI Service                  Backend                    DB
     │                          │                          │                       │
     ├─ Fetch Pending Docs ────────────────────────────────►│                       │
     │                          │                          │                       │
     │◄─ Document + File Path ─────────────────────────────┤                       │
     │                          │                          │                       │
     ├─ Send to AI API ────────►│                          │                       │
     │   (image/pdf)            │                          │                       │
     │                          │                          │                       │
     │◄─ Extracted Data ────────┤                          │                       │
     │   (JSON)                 │                          │                       │
     │                          │                          │                       │
     ├─ Update Document ───────────────────────────────────►├─ Save Extracted ────►│
     │   (extraction_status,    │                          │   Data                │
     │    extracted_data)       │                          │                       │
```

---

## 9. Delete Flow

### 9.1 Soft Delete vs Hard Delete
- **Soft Delete**: Keep record with `deleted_at` timestamp (for audit trail)
- **Hard Delete**: Permanently remove record and file (user request)

### 9.2 Delete API Flow
```
DELETE /api/v1/prescriptions/{id}

1. Verify ownership (patient_id matches authenticated user)
2. Check if document exists
3. Delete file from storage
4. Delete record from database (or soft delete)
5. Return 204 No Content
```

### 9.3 Cascade Considerations
- When deleting a prescription, also delete:
  - Extracted medicines that haven't been added to tracker
  - Associated file from storage
  
- When deleting a lab report, also delete:
  - Extracted vitals that haven't been added to tracker
  - Associated file from storage

---

## 10. Security Considerations

1. **File Validation**
   - Accept only: PDF, JPG, JPEG, PNG
   - Max file size: 10MB
   - Virus scan (future)

2. **Access Control**
   - Users can only access their own documents
   - Family members can view (with permission)
   - Delete requires ownership verification

3. **Storage Security**
   - Files stored with UUID names (no original names exposed)
   - Directory structure uses patient ID for isolation
   - No direct file URL access (must go through API)

---

## 11. Implementation Priority

### Phase 1 (Current Sprint)
- [x] Basic document upload/download
- [ ] Separate APIs for each document type
- [ ] Delete functionality
- [ ] Unified document listing

### Phase 2 (Next Sprint)
- [ ] AI extraction service integration
- [ ] Prescription → Medicines extraction
- [ ] Lab Report → Vitals extraction
- [ ] Add extracted items to respective trackers

### Phase 3 (Future)
- [ ] OCR for Insurance cards
- [ ] Vaccination reminders
- [ ] Document sharing with doctors
- [ ] Trend analysis for lab results

---

## 12. API Response Examples

### 12.1 Prescription Response
```json
{
  "id": 1,
  "fileName": "prescription_feb2026.pdf",
  "doctorName": "Dr. Smith",
  "clinicName": "City Hospital",
  "visitDate": "2026-02-05",
  "diagnosis": "Upper respiratory infection",
  "extractionStatus": "COMPLETED",
  "extractedMedicines": [
    {
      "name": "Amoxicillin",
      "dosage": "500mg",
      "frequency": "3 times daily",
      "duration": "7 days",
      "instructions": "Take after meals"
    }
  ],
  "createdAt": "2026-02-05T10:30:00",
  "updatedAt": "2026-02-05T10:35:00"
}
```

### 12.2 Lab Report Response
```json
{
  "id": 1,
  "reportName": "Complete Blood Count",
  "testDate": "2026-02-01",
  "labName": "Quest Diagnostics",
  "doctorName": "Dr. Johnson",
  "category": "BLOOD_TEST",
  "extractionStatus": "COMPLETED",
  "extractedVitals": [
    {
      "name": "Hemoglobin",
      "value": 14.2,
      "unit": "g/dL",
      "normalRange": "13.5-17.5",
      "isAbnormal": false
    },
    {
      "name": "Blood Sugar (Fasting)",
      "value": 126,
      "unit": "mg/dL",
      "normalRange": "70-100",
      "isAbnormal": true
    }
  ],
  "createdAt": "2026-02-01T14:00:00"
}
```

---

This LLD provides a comprehensive foundation for building a robust Documents module with specialized handling for each document type, enabling future AI-powered features.
