CREATE OR REPLACE FUNCTION public.is_tenant_owner(_tenant_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tenants
    WHERE id = _tenant_id
      AND owner_id = _user_id
  );
$$;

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

CREATE OR REPLACE FUNCTION public.can_access_tenant(_tenant_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(_user_id, 'admin'::public.app_role)
    OR public.is_tenant_owner(_tenant_id, _user_id)
    OR public.is_tenant_member(_tenant_id, _user_id);
$$;

DROP POLICY IF EXISTS "owners and members view tenants" ON public.tenants;
DROP POLICY IF EXISTS "owners/admins update tenants" ON public.tenants;
DROP POLICY IF EXISTS "owners/admins delete tenants" ON public.tenants;
DROP POLICY IF EXISTS "teachers/admins create tenants" ON public.tenants;

CREATE POLICY "members owners admins view tenants"
ON public.tenants
FOR SELECT
TO authenticated
USING (public.can_access_tenant(id, auth.uid()));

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

DROP POLICY IF EXISTS "view own membership or owner/admin" ON public.tenant_members;
DROP POLICY IF EXISTS "self join or owner/admin add" ON public.tenant_members;
DROP POLICY IF EXISTS "leave or owner/admin remove" ON public.tenant_members;

CREATE POLICY "view membership safely"
ON public.tenant_members
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR public.is_tenant_owner(tenant_id, auth.uid())
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "create membership safely"
ON public.tenant_members
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = auth.uid()
  OR public.is_tenant_owner(tenant_id, auth.uid())
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);

CREATE POLICY "delete membership safely"
ON public.tenant_members
FOR DELETE
TO authenticated
USING (
  user_id = auth.uid()
  OR public.is_tenant_owner(tenant_id, auth.uid())
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);

GRANT EXECUTE ON FUNCTION public.is_tenant_owner(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_tenant(uuid, uuid) TO authenticated;