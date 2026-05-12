-- Create audit_logs table
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id),
    action text NOT NULL,
    target_type text,
    target_id text,
    details jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS for audit_logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Policy to view logs (only admins)
CREATE POLICY "Admins can view all audit logs" ON public.audit_logs
    FOR SELECT
    USING (public.has_role('admin', auth.uid()));

-- Policy to insert logs (admins or system)
CREATE POLICY "Users can insert audit logs if they are admin" ON public.audit_logs
    FOR INSERT
    WITH CHECK (public.has_role('admin', auth.uid()));

-- RPC to automatically promote the super admin based on email
-- Called from frontend or backend to ensure eddylimainformatica@gmail.com is always admin
CREATE OR REPLACE FUNCTION public.ensure_super_admin(target_email text)
RETURNS boolean AS $$
DECLARE
    super_admin_id uuid;
    current_role text;
BEGIN
    -- Verify the target_email matches our protected super admin
    IF target_email != 'eddylimainformatica@gmail.com' THEN
        RETURN false;
    END IF;

    -- Get user ID
    SELECT id INTO super_admin_id FROM auth.users WHERE email = target_email;
    
    IF super_admin_id IS NOT NULL THEN
        -- Check if already admin
        SELECT role INTO current_role FROM public.user_roles WHERE user_id = super_admin_id LIMIT 1;
        
        IF current_role != 'admin' OR current_role IS NULL THEN
            -- Clean existing
            DELETE FROM public.user_roles WHERE user_id = super_admin_id;
            -- Grant admin
            INSERT INTO public.user_roles (id, user_id, role)
            VALUES (gen_random_uuid(), super_admin_id, 'admin');
            
            -- Log the promotion
            INSERT INTO public.audit_logs (user_id, action, target_type, target_id, details)
            VALUES (super_admin_id, 'system_auto_promotion', 'user_roles', super_admin_id::text, '{"promoted_to": "admin"}'::jsonb);
            
            RETURN true;
        END IF;
        RETURN true; -- Already admin
    END IF;
    
    RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
