-- Certificados Emitidos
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

CREATE POLICY "Certificates are viewable by everyone" ON public.certificates
    FOR SELECT USING (true); -- public for verification purposes

CREATE POLICY "Owners can issue certificates" ON public.certificates
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );

CREATE POLICY "Owners can delete certificates" ON public.certificates
    FOR DELETE USING (
        EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );
