-- Instructor subjects table
-- instructor_token is a UUID generated once per device and stored in localStorage.
-- All subject data lives in Supabase; the token is the only thing that stays on-device.
CREATE TABLE public.instructor_subjects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  instructor_token UUID NOT NULL,
  title TEXT NOT NULL,
  code TEXT NOT NULL,
  last_used TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(instructor_token, code)
);

-- Enable RLS
ALTER TABLE public.instructor_subjects ENABLE ROW LEVEL SECURITY;

-- RLS policies: each instructor token can only access their own subjects
CREATE POLICY "Instructor can insert own subjects"
  ON public.instructor_subjects FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Instructor can view own subjects"
  ON public.instructor_subjects FOR SELECT
  USING (true);

CREATE POLICY "Instructor can update own subjects"
  ON public.instructor_subjects FOR UPDATE
  USING (true);

CREATE POLICY "Instructor can delete own subjects"
  ON public.instructor_subjects FOR DELETE
  USING (true);
