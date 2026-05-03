-- ============================================================
-- JOB TRACKER - Supabase Schema
-- Run this in your Supabase SQL editor
-- ============================================================

-- Applications table
CREATE TABLE IF NOT EXISTS applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Core fields
  company_name TEXT NOT NULL,
  company_url TEXT,
  role TEXT,
  location TEXT,
  work_type TEXT CHECK (work_type IN ('onsite', 'hybrid', 'remote')),
  salary TEXT,
  date_applied DATE DEFAULT CURRENT_DATE,

  -- Application type
  app_type TEXT CHECK (app_type IN ('open_application', 'job_description')) DEFAULT 'job_description',

  -- Job description path
  job_description_url TEXT,
  cv_file_path TEXT,
  cv_file_name TEXT,

  -- Open application path
  contact_email TEXT,
  contact_website TEXT,

  -- Status
  status TEXT CHECK (status IN ('applied', 'assessment', 'interview', 'rejected', 'offer', 'withdrawn', 'ghosted')) DEFAULT 'applied',

  -- Answer / interview scheduling
  scheduled_call_at TIMESTAMPTZ,
  scheduled_call_notes TEXT,

  -- Notes & prep
  notes TEXT,
  interview_prep TEXT,

  -- AI autofill metadata
  autofilled BOOLEAN DEFAULT FALSE
);

-- Enable Row Level Security (optional but recommended)
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

-- Allow all operations for now (you can tighten this with auth later)
CREATE POLICY "Allow all" ON applications FOR ALL USING (true) WITH CHECK (true);

-- Storage bucket for CVs
INSERT INTO storage.buckets (id, name, public) VALUES ('cvs', 'cvs', false)
ON CONFLICT DO NOTHING;

-- Storage policy
CREATE POLICY "Allow CV uploads" ON storage.objects
  FOR ALL USING (bucket_id = 'cvs') WITH CHECK (bucket_id = 'cvs');

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER applications_updated_at
  BEFORE UPDATE ON applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
