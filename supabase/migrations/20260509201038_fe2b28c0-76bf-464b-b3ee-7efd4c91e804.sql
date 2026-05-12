REVOKE EXECUTE ON FUNCTION public.ensure_super_admin(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_super_admin(TEXT) TO service_role;