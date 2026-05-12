DROP POLICY IF EXISTS "members owners admins view tenants" ON public.tenants;
DROP POLICY IF EXISTS "teachers admins create tenants" ON public.tenants;
DROP POLICY IF EXISTS "owners admins update tenants" ON public.tenants;
DROP POLICY IF EXISTS "owners admins delete tenants" ON public.tenants;
DROP POLICY IF EXISTS "view membership safely" ON public.tenant_members;
DROP POLICY IF EXISTS "create membership safely" ON public.tenant_members;
DROP POLICY IF EXISTS "delete membership safely" ON public.tenant_members;

DROP FUNCTION IF EXISTS public.can_access_tenant(uuid, uuid);
DROP FUNCTION IF EXISTS public.is_tenant_owner(uuid, uuid);

CREATE OR REPLACE FUNCTION public.is_tenant_member(_tenant_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tenant_members
    WHERE tenant_id = _tenant_id
      AND user_id = _user_id
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) FROM authenticated;

CREATE POLICY "owners members admins view tenants"
ON public.tenants
FOR SELECT
TO authenticated
USING (
  owner_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
  OR public.is_tenant_member(id, auth.uid())
);

CREATE POLICY "teachers admins create tenants"
ON public.tenants
FOR INSERT
TO authenticated
WITH CHECK (
  owner_id = auth.uid()
  AND (
    public.has_role(auth.uid(), 'teacher'::public.app_role)
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  )
);

CREATE POLICY "owners admins update tenants"
ON public.tenants
FOR UPDATE
TO authenticated
USING (
  owner_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
)
WITH CHECK (
  owner_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "owners admins delete tenants"
ON public.tenants
FOR DELETE
TO authenticated
USING (
  owner_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "memberships visible to self or admin"
ON public.tenant_members
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "memberships created by self or admin"
ON public.tenant_members
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "memberships deleted by self or admin"
ON public.tenant_members
FOR DELETE
TO authenticated
USING (
  user_id = auth.uid()
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);