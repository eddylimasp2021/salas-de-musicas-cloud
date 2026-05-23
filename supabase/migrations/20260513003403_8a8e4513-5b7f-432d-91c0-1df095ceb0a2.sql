-- Webhook logs table for tracking Stripe webhook attempts per tenant
CREATE TABLE public.webhook_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  event_id TEXT,
  event_type TEXT,
  signature_valid BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'received', -- received | processed | failed
  error_message TEXT,
  payload JSONB,
  http_status INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_webhook_logs_tenant ON public.webhook_logs(tenant_id, created_at DESC);
CREATE INDEX idx_webhook_logs_status ON public.webhook_logs(status);

ALTER TABLE public.webhook_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view webhook logs: tenant owner or admin"
ON public.webhook_logs FOR SELECT TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = webhook_logs.tenant_id AND t.owner_id = auth.uid())
);

ALTER PUBLICATION supabase_realtime ADD TABLE public.webhook_logs;