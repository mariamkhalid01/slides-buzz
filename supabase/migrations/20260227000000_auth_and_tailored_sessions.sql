
-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('instructor', 'student')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles 
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile" ON public.profiles 
  FOR UPDATE USING (auth.uid() = id);

-- Handle profile creation on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', COALESCE(new.raw_user_meta_data->>'role', 'student'));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Add group_name and instructor_id to sessions
ALTER TABLE public.sessions 
  ADD COLUMN IF NOT EXISTS instructor_id UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS subject TEXT,
  ADD COLUMN IF NOT EXISTS group_name TEXT,
  ADD COLUMN IF NOT EXISTS is_tailored BOOLEAN DEFAULT false;

-- Add instructor_id and group_name to instructor_subjects
ALTER TABLE public.instructor_subjects 
  ADD COLUMN IF NOT EXISTS instructor_id UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS group_name TEXT;

-- Update uniqueness for instructor_subjects if possible
-- Dropping old unique constraint if it exists (instructor_token, code)
-- ALTER TABLE public.instructor_subjects DROP CONSTRAINT IF EXISTS instructor_subjects_instructor_token_code_key;
-- New uniqueness: (instructor_id, title, group_name)
-- Note: code can also be unique but we want the same code for the same (subject, group)
-- Actually let's just make (instructor_id, title, group_name) unique.

-- Policy for instructor_subjects to handle authenticated users
CREATE POLICY "Authenticated instructors can manage their subjects"
  ON public.instructor_subjects
  FOR ALL
  USING (auth.uid() = instructor_id OR (instructor_id IS NULL AND true)); -- Allowing public for backward compatibility or guests

-- Update students table to link to auth.users
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add policy for students to see their own data
CREATE POLICY "Students can view their own data"
  ON public.students
  FOR SELECT
  USING (auth.uid() = user_id OR (user_id IS NULL AND true));

-- New table for tailored session memberships if needed? 
-- The user said "students leaderboard per each session" which can be derived from students table.
