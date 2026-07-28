CREATE OR REPLACE FUNCTION public.shares_tenant_with(_other_user uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tenant_members a
    JOIN public.tenant_members b ON a.tenant_id = b.tenant_id
    WHERE a.user_id = _user_id AND b.user_id = _other_user
  )
  OR EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.owner_id = _user_id
      AND (t.owner_id = _other_user OR EXISTS (
        SELECT 1 FROM public.tenant_members m WHERE m.tenant_id = t.id AND m.user_id = _other_user
      ))
  )
  OR EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.owner_id = _other_user
      AND EXISTS (
        SELECT 1 FROM public.tenant_members m WHERE m.tenant_id = t.id AND m.user_id = _user_id
      )
  );
$$;

REVOKE ALL ON FUNCTION public.shares_tenant_with(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shares_tenant_with(uuid, uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Profiles viewable by authenticated" ON public.profiles;

CREATE POLICY "Profiles viewable by self, co-members and admins"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
  OR public.shares_tenant_with(id, auth.uid())
);