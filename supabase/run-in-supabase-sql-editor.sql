-- ============================================================
-- FULL SCHEMA SETUP FOR SLIDES-BUZZ
-- Run this in: Supabase Dashboard > SQL Editor > New Query
-- Safe to run on a fresh project.
-- ============================================================

-- ── 1. SESSIONS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  join_code TEXT NOT NULL UNIQUE,
  pdf_url TEXT NOT NULL,
  slide_count INTEGER NOT NULL DEFAULT 0,
  current_slide INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'active', 'ended')),
  active_question_id UUID,
  show_leaderboard BOOLEAN NOT NULL DEFAULT false,
  question_state TEXT NOT NULL DEFAULT 'idle' CHECK (question_state IN ('idle', 'active', 'stopped', 'revealed')),
  timer_end TIMESTAMPTZ,
  instructor_id UUID REFERENCES auth.users(id),
  subject TEXT,
  group_name TEXT,
  is_tailored BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

-- Drop old policies if they exist, then recreate
DROP POLICY IF EXISTS "Anyone can create sessions" ON public.sessions;
DROP POLICY IF EXISTS "Anyone can view sessions" ON public.sessions;
DROP POLICY IF EXISTS "Anyone can update sessions" ON public.sessions;
DROP POLICY IF EXISTS "Anyone can delete sessions" ON public.sessions;

CREATE POLICY "Anyone can create sessions" ON public.sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view sessions"   ON public.sessions FOR SELECT USING (true);
CREATE POLICY "Anyone can update sessions" ON public.sessions FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete sessions" ON public.sessions FOR DELETE USING (true);

-- ── 2. QUESTIONS ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  slide_number INTEGER NOT NULL,
  question_text TEXT NOT NULL,
  option_a TEXT NOT NULL DEFAULT '',
  option_b TEXT NOT NULL DEFAULT '',
  option_c TEXT NOT NULL DEFAULT '',
  option_d TEXT NOT NULL DEFAULT '',
  correct_option TEXT NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
  time_limit INTEGER NOT NULL DEFAULT 30,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can create questions" ON public.questions;
DROP POLICY IF EXISTS "Anyone can view questions"   ON public.questions;
DROP POLICY IF EXISTS "Anyone can update questions" ON public.questions;
DROP POLICY IF EXISTS "Anyone can delete questions" ON public.questions;

CREATE POLICY "Anyone can create questions" ON public.questions FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view questions"   ON public.questions FOR SELECT USING (true);
CREATE POLICY "Anyone can update questions" ON public.questions FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete questions" ON public.questions FOR DELETE USING (true);

-- ── 3. STUDENTS ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.students (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  student_ext_id TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  user_id UUID REFERENCES auth.users(id),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can create students" ON public.students;
DROP POLICY IF EXISTS "Anyone can view students"   ON public.students;
DROP POLICY IF EXISTS "Anyone can update students" ON public.students;
DROP POLICY IF EXISTS "Anyone can delete students" ON public.students;

CREATE POLICY "Anyone can create students" ON public.students FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view students"   ON public.students FOR SELECT USING (true);
CREATE POLICY "Anyone can update students" ON public.students FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete students" ON public.students FOR DELETE USING (true);

-- ── 4. ANSWERS ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.answers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  selected_option TEXT NOT NULL CHECK (selected_option IN ('A', 'B', 'C', 'D')),
  is_correct BOOLEAN NOT NULL DEFAULT false,
  points_earned INTEGER NOT NULL DEFAULT 0,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(question_id, student_id)
);

ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can create answers" ON public.answers;
DROP POLICY IF EXISTS "Anyone can view answers"   ON public.answers;
DROP POLICY IF EXISTS "Anyone can update answers" ON public.answers;
DROP POLICY IF EXISTS "Anyone can delete answers" ON public.answers;

CREATE POLICY "Anyone can create answers" ON public.answers FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can view answers"   ON public.answers FOR SELECT USING (true);
CREATE POLICY "Anyone can update answers" ON public.answers FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete answers" ON public.answers FOR DELETE USING (true);

-- ── 5. INSTRUCTOR SUBJECTS ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.instructor_subjects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  instructor_id UUID REFERENCES auth.users(id),
  instructor_token TEXT,
  title TEXT NOT NULL,
  code TEXT NOT NULL,
  group_name TEXT DEFAULT '',
  last_used TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.instructor_subjects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can manage instructor subjects" ON public.instructor_subjects;
CREATE POLICY "Anyone can manage instructor subjects" ON public.instructor_subjects FOR ALL USING (true) WITH CHECK (true);

-- ── 6. PROFILES ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('instructor', 'student')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile"       ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile"       ON public.profiles;

CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile"       ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile"       ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- ── 7. AUTO-CREATE PROFILE ON SIGNUP ─────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'full_name',
    COALESCE(new.raw_user_meta_data->>'role', 'student')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── 8. REALTIME ──────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE public.sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.questions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.students;
ALTER PUBLICATION supabase_realtime ADD TABLE public.answers;

-- ── 9. STORAGE BUCKET FOR PDFs ───────────────────────────────
INSERT INTO storage.buckets (id, name, public)
VALUES ('slides', 'slides', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Anyone can upload slides" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view slides"   ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete slides" ON storage.objects;

CREATE POLICY "Anyone can upload slides" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'slides');
CREATE POLICY "Anyone can view slides"   ON storage.objects FOR SELECT USING (bucket_id = 'slides');
CREATE POLICY "Anyone can delete slides" ON storage.objects FOR DELETE USING (bucket_id = 'slides');

-- ── 10. BACKFILL PROFILES FOR EXISTING USERS ─────────────────
INSERT INTO public.profiles (id, full_name, role)
SELECT
  id,
  raw_user_meta_data->>'full_name',
  COALESCE(raw_user_meta_data->>'role', 'student')
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- ✅ Done!
SELECT 'All tables, policies, triggers, and storage created successfully!' AS result;
