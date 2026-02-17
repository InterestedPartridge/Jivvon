-- Convert LocalDate fields to LocalDateTime (TIMESTAMP) for all document entities

-- Prescription table
ALTER TABLE prescription ALTER COLUMN visit_date TYPE TIMESTAMP;

-- Lab Reports table  
ALTER TABLE lab_reports ALTER COLUMN test_date TYPE TIMESTAMP;

-- Vaccination Records table
ALTER TABLE vaccination_records ALTER COLUMN vaccination_date TYPE TIMESTAMP;
ALTER TABLE vaccination_records ALTER COLUMN next_dose_date TYPE TIMESTAMP;

-- Discharge Summaries table
ALTER TABLE discharge_summaries ALTER COLUMN admission_date TYPE TIMESTAMP;
ALTER TABLE discharge_summaries ALTER COLUMN discharge_date TYPE TIMESTAMP;
ALTER TABLE discharge_summaries ALTER COLUMN follow_up_date TYPE TIMESTAMP;

-- Other Documents table
ALTER TABLE other_documents ALTER COLUMN document_date TYPE TIMESTAMP;
