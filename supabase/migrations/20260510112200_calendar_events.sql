CREATE TABLE IF NOT EXISTS public.calendar_events (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
    title text NOT NULL,
    description text,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    type text DEFAULT 'live_class',
    created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

-- Everyone in the tenant can view the calendar events
CREATE POLICY "Events are viewable by everyone in tenant" ON public.calendar_events
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = calendar_events.tenant_id 
            AND tenant_members.user_id = auth.uid()
        )
        OR EXISTS (
            SELECT 1 FROM public.tenants 
            WHERE tenants.id = calendar_events.tenant_id 
            AND tenants.owner_id = auth.uid()
        )
        OR public.has_role(auth.uid(), 'admin')
    );

-- Teachers and admins can insert events
CREATE POLICY "Teachers can insert events" ON public.calendar_events
    FOR INSERT WITH CHECK (
        public.has_role(auth.uid(), 'teacher')
        OR public.has_role(auth.uid(), 'admin')
        OR EXISTS (
            SELECT 1 FROM public.tenants 
            WHERE tenants.id = calendar_events.tenant_id 
            AND tenants.owner_id = auth.uid()
        )
    );

-- Teachers and admins can update their events or tenant events
CREATE POLICY "Teachers can update events" ON public.calendar_events
    FOR UPDATE USING (
        public.has_role(auth.uid(), 'teacher')
        OR public.has_role(auth.uid(), 'admin')
        OR EXISTS (
            SELECT 1 FROM public.tenants 
            WHERE tenants.id = calendar_events.tenant_id 
            AND tenants.owner_id = auth.uid()
        )
    );

CREATE POLICY "Teachers can delete events" ON public.calendar_events
    FOR DELETE USING (
        public.has_role(auth.uid(), 'teacher')
        OR public.has_role(auth.uid(), 'admin')
        OR EXISTS (
            SELECT 1 FROM public.tenants 
            WHERE tenants.id = calendar_events.tenant_id 
            AND tenants.owner_id = auth.uid()
        )
    );
