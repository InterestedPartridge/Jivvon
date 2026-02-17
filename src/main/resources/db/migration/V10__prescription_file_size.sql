-- Add file_size and mime_type columns to prescription table
ALTER TABLE prescription ADD COLUMN file_size BIGINT;
ALTER TABLE prescription ADD COLUMN mime_type VARCHAR(255);
