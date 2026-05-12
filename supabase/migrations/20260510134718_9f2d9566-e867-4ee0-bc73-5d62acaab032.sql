REVOKE EXECUTE ON FUNCTION public.is_tenant_owner(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.can_access_tenant(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_tenant_owner(uuid, uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.can_access_tenant(uuid, uuid) FROM authenticated;