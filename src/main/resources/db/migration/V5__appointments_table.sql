-- Create appointments table for scheduling patient appointments
CREATE TABLE appointments (
    id BIGSERIAL PRIMARY KEY,
    patient_id BIGINT NOT NULL,
    doctor_name VARCHAR(255) NOT NULL,
    clinic_name VARCHAR(255),
    specialty VARCHAR(100),
    appointment_date TIMESTAMP NOT NULL,
    duration_minutes INTEGER DEFAULT 30,
    status VARCHAR(50) NOT NULL DEFAULT 'SCHEDULED',
    reason TEXT,
    notes TEXT,
    reminder_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_appointment_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- Create indexes for faster queries
CREATE INDEX idx_appointment_patient_id ON appointments(patient_id);
CREATE INDEX idx_appointment_date ON appointments(appointment_date);
CREATE INDEX idx_appointment_status ON appointments(status);

-- Add comments for clarity
COMMENT ON TABLE appointments IS 'Stores patient appointments with doctors';
COMMENT ON COLUMN appointments.status IS 'Status: SCHEDULED, COMPLETED, CANCELLED, RESCHEDULED';
COMMENT ON COLUMN appointments.duration_minutes IS 'Appointment duration in minutes';
