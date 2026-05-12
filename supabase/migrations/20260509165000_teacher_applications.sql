-- Create applications table for teachers and schools
CREATE TABLE IF NOT EXISTS public.applications (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    profile_id uuid REFERENCES public.profiles(id) NOT NULL,
    type text NOT NULL CHECK (type IN ('teacher', 'school')),
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    details jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- Policies for applicants
CREATE POLICY "Users can view their own applications" ON public.applications
    FOR SELECT USING (auth.uid() = profile_id);

CREATE POLICY "Users can insert their own applications" ON public.applications
    FOR INSERT WITH CHECK (auth.uid() = profile_id);

-- Policies for admins
CREATE POLICY "Admins can view all applications" ON public.applications
    FOR SELECT USING (public.has_role('admin', auth.uid()));

CREATE POLICY "Admins can update all applications" ON public.applications
    FOR UPDATE USING (public.has_role('admin', auth.uid()));

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_applications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_applications_updated_at
    BEFORE UPDATE ON public.applications
    FOR EACH ROW
    EXECUTE FUNCTION update_applications_updated_at();
