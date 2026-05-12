REVOKE EXECUTE ON FUNCTION public.is_tenant_owner(uuid, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.can_access_tenant(uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_tenant_owner(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_tenant(uuid, uuid) TO authenticated;