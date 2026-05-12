CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  );
$$;

CREATE OR REPLACE FUNCTION private.is_tenant_member(_tenant_id uuid, _user_id uuid)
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

GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_tenant_member(uuid, uuid) TO authenticated;

DROP POLICY IF EXISTS "admins read applications" ON public.applications;
DROP POLICY IF EXISTS "admins update applications" ON public.applications;
DROP POLICY IF EXISTS "self submit application" ON public.applications;
CREATE POLICY "admins read applications"
ON public.applications
FOR SELECT
TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role) OR profile_id = auth.uid());
CREATE POLICY "admins update applications"
ON public.applications
FOR UPDATE
TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "self submit application"
ON public.applications
FOR INSERT
TO authenticated
WITH CHECK (profile_id = auth.uid());

DROP POLICY IF EXISTS "admins read audit" ON public.audit_logs;
DROP POLICY IF EXISTS "admins write audit" ON public.audit_logs;
CREATE POLICY "admins read audit"
ON public.audit_logs
FOR SELECT
TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "admins write audit"
ON public.audit_logs
FOR INSERT
TO authenticated
WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "owners/admins manage products" ON public.products;
DROP POLICY IF EXISTS "view active plans of tenants you can see" ON public.products;
CREATE POLICY "owners/admins manage products"
ON public.products
FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.id = products.tenant_id
      AND (t.owner_id = auth.uid() OR private.has_role(auth.uid(), 'admin'::public.app_role))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.id = products.tenant_id
      AND (t.owner_id = auth.uid() OR private.has_role(auth.uid(), 'admin'::public.app_role))
  )
);
CREATE POLICY "view active plans of tenants you can see"
ON public.products
FOR SELECT
TO authenticated
USING (
  active = true
  OR EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.id = products.tenant_id
      AND (t.owner_id = auth.uid() OR private.has_role(auth.uid(), 'admin'::public.app_role))
  )
);

DROP POLICY IF EXISTS "view own subs or owner/admin" ON public.subscriptions;
DROP POLICY IF EXISTS "owners/admins update subs" ON public.subscriptions;
DROP POLICY IF EXISTS "self subscribe" ON public.subscriptions;
CREATE POLICY "view own subs or owner/admin"
ON public.subscriptions
FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.id = subscriptions.tenant_id
      AND t.owner_id = auth.uid()
  )
  OR private.has_role(auth.uid(), 'admin'::public.app_role)
);
CREATE POLICY "owners/admins update subs"
ON public.subscriptions
FOR UPDATE
TO authenticated
USING (
  user_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.tenants t
    WHERE t.id = subscriptions.tenant_id
      AND t.owner_id = auth.uid()
  )
  OR private.has_role(auth.uid(), 'admin'::public.app_role)
);
CREATE POLICY "self subscribe"
ON public.subscriptions
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "owners members admins view tenants" ON public.tenants;
DROP POLICY IF EXISTS "teachers admins create tenants" ON public.tenants;
DROP POLICY IF EXISTS "owners admins update tenants" ON public.tenants;
DROP POLICY IF EXISTS "owners admins delete tenants" ON public.tenants;
CREATE POLICY "owners members admins view tenants"
ON public.tenants
FOR SELECT
TO authenticated
USING (
  owner_id = auth.uid()
  OR private.has_role(auth.uid(), 'admin'::public.app_role)
  OR private.is_tenant_member(id, auth.uid())
);
CREATE POLICY "teachers admins create tenants"
ON public.tenants
FOR INSERT
TO authenticated
WITH CHECK (
  owner_id = auth.uid()
  AND (
    private.has_role(auth.uid(), 'teacher'::public.app_role)
    OR private.has_role(auth.uid(), 'admin'::public.app_role)
  )
);
CREATE POLICY "owners admins update tenants"
ON public.tenants
FOR UPDATE
TO authenticated
USING (owner_id = auth.uid() OR private.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (owner_id = auth.uid() OR private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "owners admins delete tenants"
ON public.tenants
FOR DELETE
TO authenticated
USING (owner_id = auth.uid() OR private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "memberships visible to self or admin" ON public.tenant_members;
DROP POLICY IF EXISTS "memberships created by self or admin" ON public.tenant_members;
DROP POLICY IF EXISTS "memberships deleted by self or admin" ON public.tenant_members;
CREATE POLICY "memberships visible to self or admin"
ON public.tenant_members
FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "memberships created by self or admin"
ON public.tenant_members
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid() OR private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "memberships deleted by self or admin"
ON public.tenant_members
FOR DELETE
TO authenticated
USING (user_id = auth.uid() OR private.has_role(auth.uid(), 'admin'::public.app_role));

DROP POLICY IF EXISTS "Admins manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Admins manage roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (private.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (private.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Users can view own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_tenant_member(uuid, uuid) FROM authenticated;