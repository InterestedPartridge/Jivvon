-- Create medication_timings table for multiple daily doses
CREATE TABLE medication_timings (
    medication_id BIGINT NOT NULL,
    timing VARCHAR(20) NOT NULL,
    FOREIGN KEY (medication_id) REFERENCES medications(id) ON DELETE CASCADE
);

-- Migrate existing timing data to new table
INSERT INTO medication_timings (medication_id, timing)
SELECT id, timing
FROM medications
WHERE timing IS NOT NULL;

-- Drop the old timing column
ALTER TABLE medications DROP COLUMN timing;

-- Add index for better query performance
CREATE INDEX idx_medication_timings ON medication_timings(medication_id);
