-- Recria a tabela de certificados caso não exista (safe migration)
CREATE TABLE IF NOT EXISTS public.certificates (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
    course_name text NOT NULL,
    instructor_name text NOT NULL,
    issue_date date DEFAULT CURRENT_DATE,
    verification_code text UNIQUE,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts on re-run
DROP POLICY IF EXISTS "Certificates are viewable by everyone" ON public.certificates;
DROP POLICY IF EXISTS "Owners can issue certificates" ON public.certificates;
DROP POLICY IF EXISTS "Owners can delete certificates" ON public.certificates;
DROP POLICY IF EXISTS "Teachers can issue certificates" ON public.certificates;

-- Anyone can view certificates (needed for public verification by code)
CREATE POLICY "Certificates are viewable by everyone" ON public.certificates
    FOR SELECT USING (true);

-- Teachers, school owners and admins can issue certificates
CREATE POLICY "Teachers can issue certificates" ON public.certificates
    FOR INSERT WITH CHECK (
        public.has_role(auth.uid(), 'teacher') OR
        public.has_role(auth.uid(), 'admin') OR
        EXISTS (
            SELECT 1 FROM public.tenants t
            WHERE t.id = tenant_id AND t.owner_id = auth.uid()
        )
    );

-- Teachers, owners and admins can delete certificates
CREATE POLICY "Owners can delete certificates" ON public.certificates
    FOR DELETE USING (
        public.has_role(auth.uid(), 'teacher') OR
        public.has_role(auth.uid(), 'admin') OR
        EXISTS (
            SELECT 1 FROM public.tenants t
            WHERE t.id = tenant_id AND t.owner_id = auth.uid()
        )
    );
