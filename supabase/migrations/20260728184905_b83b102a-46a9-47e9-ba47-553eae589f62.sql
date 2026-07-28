-- 1. Notifications ---------------------------------------------------------
CREATE TABLE public.user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  type TEXT NOT NULL DEFAULT 'system',
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.user_notifications TO authenticated;
GRANT ALL ON public.user_notifications TO service_role;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own notifications select" ON public.user_notifications
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own notifications update" ON public.user_notifications
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX idx_user_notifications_user ON public.user_notifications (user_id, created_at DESC);

-- 2. Throttle ---------------------------------------------------------------
CREATE TABLE public.access_throttle (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  endpoint TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
  attempts INTEGER NOT NULL DEFAULT 0,
  total_attempts INTEGER NOT NULL DEFAULT 0,
  strikes INTEGER NOT NULL DEFAULT 0,
  blocked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, endpoint)
);
GRANT SELECT ON public.access_throttle TO authenticated;
GRANT ALL ON public.access_throttle TO service_role;
ALTER TABLE public.access_throttle ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own throttle select" ON public.access_throttle
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

-- 3. Room grants ------------------------------------------------------------
CREATE TABLE public.room_access_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  room TEXT NOT NULL DEFAULT '*',
  role app_role NOT NULL DEFAULT 'student',
  granted_by UUID,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  auto_renew BOOLEAN NOT NULL DEFAULT false,
  renew_days INTEGER NOT NULL DEFAULT 30,
  sla_minutes INTEGER NOT NULL DEFAULT 1440,
  status TEXT NOT NULL DEFAULT 'active',
  revoked_at TIMESTAMPTZ,
  revoked_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id, room)
);
GRANT SELECT ON public.room_access_grants TO authenticated;
GRANT ALL ON public.room_access_grants TO service_role;
ALTER TABLE public.room_access_grants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "grants visible to own user, members and admins" ON public.room_access_grants
  FOR SELECT TO authenticated USING (
    user_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
    OR public.is_tenant_member(tenant_id, auth.uid())
    OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
  );
CREATE INDEX idx_room_grants_lookup ON public.room_access_grants (tenant_id, user_id, room);
CREATE TRIGGER trg_room_grants_updated BEFORE UPDATE ON public.room_access_grants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Permission audit trail -------------------------------------------------
CREATE TABLE public.permission_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID,
  room TEXT,
  target_user_id UUID,
  target_email TEXT,
  actor_id UUID,
  actor_email TEXT,
  action TEXT NOT NULL,
  role app_role,
  expires_at TIMESTAMPTZ,
  reason TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.permission_audit TO authenticated;
GRANT ALL ON public.permission_audit TO service_role;
ALTER TABLE public.permission_audit ENABLE ROW LEVEL SECURITY;
CREATE POLICY "permission audit for admins and owners" ON public.permission_audit
  FOR SELECT TO authenticated USING (
    public.has_role(auth.uid(), 'admin')
    OR target_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
  );
CREATE INDEX idx_permission_audit_tenant ON public.permission_audit (tenant_id, created_at DESC);

-- 5. Progressive throttle routine -------------------------------------------
CREATE OR REPLACE FUNCTION public.register_denied_attempt(_endpoint TEXT, _window_minutes INTEGER DEFAULT 10)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  row public.access_throttle%ROWTYPE;
  block_minutes INTEGER := 0;
BEGIN
  IF uid IS NULL THEN RETURN jsonb_build_object('blocked', false, 'attempts', 0); END IF;

  INSERT INTO public.access_throttle (user_id, endpoint, attempts, total_attempts, window_start)
  VALUES (uid, _endpoint, 1, 1, now())
  ON CONFLICT (user_id, endpoint) DO UPDATE SET
    attempts = CASE WHEN public.access_throttle.window_start < now() - make_interval(mins => _window_minutes)
                    THEN 1 ELSE public.access_throttle.attempts + 1 END,
    window_start = CASE WHEN public.access_throttle.window_start < now() - make_interval(mins => _window_minutes)
                    THEN now() ELSE public.access_throttle.window_start END,
    total_attempts = public.access_throttle.total_attempts + 1,
    updated_at = now()
  RETURNING * INTO row;

  IF row.attempts >= 20 THEN block_minutes := 120;
  ELSIF row.attempts >= 15 THEN block_minutes := 30;
  ELSIF row.attempts >= 10 THEN block_minutes := 5;
  ELSIF row.attempts >= 5 THEN block_minutes := 1;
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

CREATE OR REPLACE FUNCTION public.check_access_block(_endpoint TEXT)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT jsonb_build_object(
        'blocked', t.blocked_until IS NOT NULL AND t.blocked_until > now(),
        'attempts', t.attempts,
        'blocked_until', t.blocked_until,
        'retry_after_seconds', GREATEST(0, COALESCE(EXTRACT(EPOCH FROM (t.blocked_until - now()))::int, 0)))
     FROM public.access_throttle t
     WHERE t.user_id = auth.uid() AND t.endpoint = _endpoint),
    jsonb_build_object('blocked', false, 'attempts', 0)
  );
$$;

CREATE OR REPLACE FUNCTION public.clear_access_throttle(_endpoint TEXT)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.access_throttle
     SET attempts = 0, blocked_until = NULL, window_start = now(), updated_at = now()
   WHERE user_id = auth.uid() AND endpoint = _endpoint;
$$;

-- 6. Grant expiry / renewal -------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_room_grant_lifecycle()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  g RECORD;
  touched INTEGER := 0;
BEGIN
  FOR g IN SELECT * FROM public.room_access_grants
            WHERE status = 'active' AND expires_at IS NOT NULL AND expires_at <= now()
  LOOP
    IF g.auto_renew THEN
      UPDATE public.room_access_grants
         SET expires_at = now() + make_interval(days => GREATEST(1, g.renew_days)), updated_at = now()
       WHERE id = g.id;
      INSERT INTO public.permission_audit (tenant_id, room, target_user_id, actor_id, action, role, expires_at, reason)
      VALUES (g.tenant_id, g.room, g.user_id, NULL, 'auto_renew', g.role,
              now() + make_interval(days => GREATEST(1, g.renew_days)), 'Renovação automática por SLA');
      INSERT INTO public.user_notifications (user_id, type, title, body, link)
      VALUES (g.user_id, 'system', 'Acesso renovado automaticamente',
              'Seu acesso à sala ' || g.room || ' foi renovado.', '/access-requests');
    ELSE
      UPDATE public.room_access_grants SET status = 'expired', updated_at = now() WHERE id = g.id;
      INSERT INTO public.permission_audit (tenant_id, room, target_user_id, actor_id, action, role, reason)
      VALUES (g.tenant_id, g.room, g.user_id, NULL, 'expire', g.role, 'Expirado por prazo');
      INSERT INTO public.user_notifications (user_id, type, title, body, link)
      VALUES (g.user_id, 'alert', 'Acesso expirado',
              'Seu acesso à sala ' || g.room || ' expirou. Solicite novamente se precisar.', '/access-requests');
    END IF;
    touched := touched + 1;
  END LOOP;
  RETURN touched;
END;
$$;

CREATE OR REPLACE FUNCTION public.has_room_access(_tenant_id UUID, _user_id UUID, _room TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.room_access_grants g
     WHERE g.tenant_id = _tenant_id
       AND g.user_id = _user_id
       AND g.status = 'active'
       AND (g.room = _room OR g.room = '*')
       AND (g.expires_at IS NULL OR g.expires_at > now())
  );
$$;