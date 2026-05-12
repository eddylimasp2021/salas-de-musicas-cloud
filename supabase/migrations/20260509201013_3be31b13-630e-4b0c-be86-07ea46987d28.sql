
-- Tenants (schools)
CREATE TABLE public.tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  theme_color TEXT DEFAULT '#1E40AF',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tenant_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);
ALTER TABLE public.tenant_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  interval TEXT NOT NULL DEFAULT 'month',
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active',
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'teacher',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

-- Tenants policies
CREATE POLICY "owners and members view tenants" ON public.tenants FOR SELECT TO authenticated
  USING (owner_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.tenant_members m WHERE m.tenant_id = tenants.id AND m.user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "teachers/admins create tenants" ON public.tenants FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND (public.has_role(auth.uid(), 'teacher') OR public.has_role(auth.uid(), 'admin')));
CREATE POLICY "owners/admins update tenants" ON public.tenants FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "owners/admins delete tenants" ON public.tenants FOR DELETE TO authenticated
  USING (owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- tenant_members
CREATE POLICY "view own membership or owner/admin" ON public.tenant_members FOR SELECT TO authenticated
  USING (user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_members.tenant_id AND t.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "self join or owner/admin add" ON public.tenant_members FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_members.tenant_id AND t.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "leave or owner/admin remove" ON public.tenant_members FOR DELETE TO authenticated
  USING (user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_members.tenant_id AND t.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'));

-- products
CREATE POLICY "view active plans of tenants you can see" ON public.products FOR SELECT TO authenticated
  USING (active = true OR
    EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = products.tenant_id AND (t.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))));
CREATE POLICY "owners/admins manage products" ON public.products FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = products.tenant_id AND (t.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = products.tenant_id AND (t.owner_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))));

-- subscriptions
CREATE POLICY "view own subs or owner/admin" ON public.subscriptions FOR SELECT TO authenticated
  USING (user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = subscriptions.tenant_id AND t.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "self subscribe" ON public.subscriptions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "owners/admins update subs" ON public.subscriptions FOR UPDATE TO authenticated
  USING (user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = subscriptions.tenant_id AND t.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'));

-- audit_logs (admin only)
CREATE POLICY "admins read audit" ON public.audit_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins write audit" ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- applications
CREATE POLICY "admins read applications" ON public.applications FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR profile_id = auth.uid());
CREATE POLICY "self submit application" ON public.applications FOR INSERT TO authenticated
  WITH CHECK (profile_id = auth.uid());
CREATE POLICY "admins update applications" ON public.applications FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ensure_super_admin RPC
CREATE OR REPLACE FUNCTION public.ensure_super_admin(target_email TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID;
BEGIN
  SELECT id INTO uid FROM auth.users WHERE email = target_email LIMIT 1;
  IF uid IS NULL THEN RETURN; END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (uid, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;
