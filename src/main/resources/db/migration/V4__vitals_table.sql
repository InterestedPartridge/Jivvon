-- Create vitals table for tracking patient vital signs
CREATE TABLE vital_signs (
    id BIGSERIAL PRIMARY KEY,
    patient_id BIGINT NOT NULL,
    vital_type VARCHAR(50) NOT NULL,
    vital_value VARCHAR(100) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    recorded_at TIMESTAMP NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_vital_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
);

-- Create index for faster queries
CREATE INDEX idx_vital_patient_id ON vital_signs(patient_id);
CREATE INDEX idx_vital_type ON vital_signs(vital_type);
CREATE INDEX idx_vital_recorded_at ON vital_signs(recorded_at);

-- Add comments for clarity
COMMENT ON TABLE vital_signs IS 'Stores patient vital sign measurements';
COMMENT ON COLUMN vital_signs.vital_type IS 'Type of vital: BLOOD_PRESSURE, BLOOD_SUGAR, HEART_RATE, WEIGHT, TEMPERATURE, OXYGEN_SATURATION';
COMMENT ON COLUMN vital_signs.vital_value IS 'Measured value (e.g., 118/75 for BP, 72 for HR)';
COMMENT ON COLUMN vital_signs.unit IS 'Unit of measurement (e.g., mmHg, mg/dL, BPM, kg, °C, %)';
