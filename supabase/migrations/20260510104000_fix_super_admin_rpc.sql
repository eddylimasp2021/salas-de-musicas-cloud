-- Replaces the ensure_super_admin function to use SECURITY DEFINER
-- This allows the function to bypass RLS and promote the user to admin
CREATE OR REPLACE FUNCTION public.ensure_super_admin(target_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    super_admin_id uuid;
BEGIN
    -- Verify the target_email matches our protected super admin
    IF target_email != 'eddylimainformatica@gmail.com' THEN
        RETURN false;
    END IF;

    -- Get user ID
    SELECT id INTO super_admin_id FROM auth.users WHERE email = target_email;
    
    IF super_admin_id IS NULL THEN
        RETURN false;
    END IF;

    -- Remove any existing role
    DELETE FROM public.user_roles WHERE user_id = super_admin_id;
    
    -- Force insert admin role
    INSERT INTO public.user_roles (user_id, role) VALUES (super_admin_id, 'admin');
    
    RETURN true;
END;
$$;
