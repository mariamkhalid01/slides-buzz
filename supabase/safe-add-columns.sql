-- SAFE: Only adds missing columns and tables. No data loss.
-- Run in Supabase Dashboard > SQL Editor

-- 1. Add missing columns to sessions (won't touch existing data)
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS instructor_id UUID REFERENCES auth.users(id);
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS subject TEXT;
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS group_name TEXT;
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS is_tailored BOOLEAN DEFAULT false;

-- 2. Add missing column to students
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- 3. Default empty strings for optional question options
ALTER TABLE public.questions ALTER COLUMN option_c SET DEFAULT '';
ALTER TABLE public.questions ALTER COLUMN option_d SET DEFAULT '';

-- 4. Create instructor_subjects table if missing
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

-- 5. Create profiles table if missing
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('instructor', 'student')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- 6. Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', COALESCE(new.raw_user_meta_data->>'role', 'student'))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Backfill profiles for existing users
INSERT INTO public.profiles (id, full_name, role)
SELECT id, raw_user_meta_data->>'full_name', COALESCE(raw_user_meta_data->>'role', 'student')
FROM auth.users
ON CONFLICT (id) DO NOTHING;

SELECT 'Done! All columns added safely.' AS result;
