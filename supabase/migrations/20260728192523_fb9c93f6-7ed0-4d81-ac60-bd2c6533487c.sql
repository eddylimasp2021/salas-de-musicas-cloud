CREATE TABLE public.tenant_access_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  room_type text NOT NULL DEFAULT '*',
  window_minutes integer NOT NULL DEFAULT 10,
  level1_attempts integer NOT NULL DEFAULT 5,
  level1_block_minutes integer NOT NULL DEFAULT 1,
  level2_attempts integer NOT NULL DEFAULT 10,
  level2_block_minutes integer NOT NULL DEFAULT 5,
  level3_attempts integer NOT NULL DEFAULT 15,
  level3_block_minutes integer NOT NULL DEFAULT 30,
  level4_attempts integer NOT NULL DEFAULT 20,
  level4_block_minutes integer NOT NULL DEFAULT 120,
  default_grant_days integer NOT NULL DEFAULT 30,
  auto_renew boolean NOT NULL DEFAULT false,
  sla_minutes integer NOT NULL DEFAULT 1440,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, room_type)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenant_access_policies TO authenticated;
GRANT ALL ON public.tenant_access_policies TO service_role;

ALTER TABLE public.tenant_access_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view tenant access policies"
ON public.tenant_access_policies FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.is_tenant_member(tenant_id, auth.uid())
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
);

CREATE POLICY "Admins and owners can insert tenant access policies"
ON public.tenant_access_policies FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
);

CREATE POLICY "Admins and owners can update tenant access policies"
ON public.tenant_access_policies FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
);

CREATE POLICY "Admins and owners can delete tenant access policies"
ON public.tenant_access_policies FOR DELETE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
);

CREATE TRIGGER trg_tenant_access_policies_updated_at
BEFORE UPDATE ON public.tenant_access_policies
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Progressive throttling honouring per-tenant configured thresholds
CREATE OR REPLACE FUNCTION public.register_denied_attempt_v2(
  _endpoint text,
  _tenant_id uuid DEFAULT NULL,
  _room_type text DEFAULT '*'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  uid UUID := auth.uid();
  row public.access_throttle%ROWTYPE;
  pol public.tenant_access_policies%ROWTYPE;
  win INTEGER := 10;
  block_minutes INTEGER := 0;
BEGIN
  IF uid IS NULL THEN RETURN jsonb_build_object('blocked', false, 'attempts', 0); END IF;

  IF _tenant_id IS NOT NULL THEN
    SELECT * INTO pol FROM public.tenant_access_policies
     WHERE tenant_id = _tenant_id AND room_type = COALESCE(_room_type, '*')
     LIMIT 1;
    IF pol.id IS NULL THEN
      SELECT * INTO pol FROM public.tenant_access_policies
       WHERE tenant_id = _tenant_id AND room_type = '*' LIMIT 1;
    END IF;
  END IF;

  win := COALESCE(pol.window_minutes, 10);

  INSERT INTO public.access_throttle (user_id, endpoint, attempts, total_attempts, window_start)
  VALUES (uid, _endpoint, 1, 1, now())
  ON CONFLICT (user_id, endpoint) DO UPDATE SET
    attempts = CASE WHEN public.access_throttle.window_start < now() - make_interval(mins => win)
                    THEN 1 ELSE public.access_throttle.attempts + 1 END,
    window_start = CASE WHEN public.access_throttle.window_start < now() - make_interval(mins => win)
                    THEN now() ELSE public.access_throttle.window_start END,
    total_attempts = public.access_throttle.total_attempts + 1,
    updated_at = now()
  RETURNING * INTO row;

  IF row.attempts >= COALESCE(pol.level4_attempts, 20) THEN block_minutes := COALESCE(pol.level4_block_minutes, 120);
  ELSIF row.attempts >= COALESCE(pol.level3_attempts, 15) THEN block_minutes := COALESCE(pol.level3_block_minutes, 30);
  ELSIF row.attempts >= COALESCE(pol.level2_attempts, 10) THEN block_minutes := COALESCE(pol.level2_block_minutes, 5);
  ELSIF row.attempts >= COALESCE(pol.level1_attempts, 5) THEN block_minutes := COALESCE(pol.level1_block_minutes, 1);
  END IF;

  IF block_minutes > 0 THEN
    UPDATE public.access_throttle
      SET blocked_until = GREATEST(COALESCE(blocked_until, now()), now() + make_interval(mins => block_minutes)),
          strikes = strikes + 1,
          updated_at = now()
      WHERE id = row.id
      RETURNING * INTO row;
  END IF;

  RETURN jsonb_build_object(
    'blocked', row.blocked_until IS NOT NULL AND row.blocked_until > now(),
    'attempts', row.attempts,
    'blocked_until', row.blocked_until,
    'retry_after_seconds', GREATEST(0, COALESCE(EXTRACT(EPOCH FROM (row.blocked_until - now()))::int, 0))
  );
END;
$$;

ALTER PUBLICATION supabase_realtime ADD TABLE public.permission_audit;
ALTER PUBLICATION supabase_realtime ADD TABLE public.room_access_grants;