CREATE TABLE public.access_denied_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  user_email text,
  role text,
  tenant_id uuid,
  room text,
  route text,
  endpoint text,
  reason text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.access_denied_logs TO authenticated;
GRANT ALL ON public.access_denied_logs TO service_role;

ALTER TABLE public.access_denied_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view access denied logs"
ON public.access_denied_logs FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_access_denied_logs_created_at ON public.access_denied_logs (created_at DESC);
CREATE INDEX idx_access_denied_logs_tenant ON public.access_denied_logs (tenant_id);

CREATE OR REPLACE FUNCTION public.log_access_denied(
  _reason text,
  _role text DEFAULT NULL,
  _tenant_id uuid DEFAULT NULL,
  _room text DEFAULT NULL,
  _route text DEFAULT NULL,
  _endpoint text DEFAULT NULL,
  _details jsonb DEFAULT '{}'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_id uuid;
  uid uuid := auth.uid();
  mail text;
BEGIN
  SELECT email INTO mail FROM auth.users WHERE id = uid;
  INSERT INTO public.access_denied_logs (user_id, user_email, role, tenant_id, room, route, endpoint, reason, details)
  VALUES (uid, mail, _role, _tenant_id, _room, _route, _endpoint, left(coalesce(_reason,'denied'), 500), coalesce(_details, '{}'::jsonb))
  RETURNING id INTO new_id;
  RETURN new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.log_access_denied(text, text, uuid, text, text, text, jsonb) FROM public;
GRANT EXECUTE ON FUNCTION public.log_access_denied(text, text, uuid, text, text, text, jsonb) TO authenticated, anon, service_role;