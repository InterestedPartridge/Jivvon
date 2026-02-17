-- Create lab_reports table for storing patient lab reports
CREATE TABLE lab_reports (
    id BIGSERIAL PRIMARY KEY,
    patient_id BIGINT NOT NULL,
    report_name VARCHAR(255) NOT NULL,
    test_date DATE NOT NULL,
    lab_name VARCHAR(255),
    doctor_name VARCHAR(255),
    category VARCHAR(50) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    status VARCHAR(50) NOT NULL DEFAULT 'READY',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lab_report_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- Create indexes for faster queries
CREATE INDEX idx_lab_report_patient_id ON lab_reports(patient_id);
CREATE INDEX idx_lab_report_test_date ON lab_reports(test_date);
CREATE INDEX idx_lab_report_category ON lab_reports(category);
CREATE INDEX idx_lab_report_status ON lab_reports(status);

-- Add comments for clarity
COMMENT ON TABLE lab_reports IS 'Stores patient lab reports and test results';
COMMENT ON COLUMN lab_reports.category IS 'Category: BLOOD_TEST, URINE_TEST, IMAGING, BIOPSY, OTHER';
COMMENT ON COLUMN lab_reports.status IS 'Status: PENDING, READY, REVIEWED';
COMMENT ON COLUMN lab_reports.file_path IS 'Path to uploaded report file';
