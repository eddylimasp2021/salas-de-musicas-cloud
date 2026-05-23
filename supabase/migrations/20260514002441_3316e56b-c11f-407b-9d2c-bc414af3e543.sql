
-- Configurações de alertas por escola
CREATE TABLE public.tenant_alert_settings (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  notify_email TEXT,
  notify_webhook_url TEXT,
  email_enabled BOOLEAN NOT NULL DEFAULT false,
  webhook_enabled BOOLEAN NOT NULL DEFAULT false,
  default_failure_pct NUMERIC NOT NULL DEFAULT 5,
  default_p95_ms INTEGER NOT NULL DEFAULT 2000,
  per_event_thresholds JSONB NOT NULL DEFAULT '{}'::jsonb,
  evaluation_window_minutes INTEGER NOT NULL DEFAULT 60,
  cooldown_minutes INTEGER NOT NULL DEFAULT 30,
  min_event_count INTEGER NOT NULL DEFAULT 3,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.tenant_alert_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owners/admins read alert settings" ON public.tenant_alert_settings
  FOR SELECT TO authenticated USING (
    private.has_role(auth.uid(), 'admin'::app_role) OR
    EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
  );

CREATE POLICY "owners/admins upsert alert settings" ON public.tenant_alert_settings
  FOR INSERT TO authenticated WITH CHECK (
    private.has_role(auth.uid(), 'admin'::app_role) OR
    EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
  );

CREATE POLICY "owners/admins update alert settings" ON public.tenant_alert_settings
  FOR UPDATE TO authenticated USING (
    private.has_role(auth.uid(), 'admin'::app_role) OR
    EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
  );

-- Histórico de notificações de alertas (para dedup + auditoria)
CREATE TABLE public.webhook_alert_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  metric TEXT NOT NULL, -- 'failure' | 'p95'
  value NUMERIC NOT NULL,
  threshold NUMERIC NOT NULL,
  channels TEXT[] NOT NULL DEFAULT '{}',
  email_status TEXT,
  webhook_status TEXT,
  details JSONB,
  notified_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_alert_history_tenant_recent ON public.webhook_alert_history (tenant_id, notified_at DESC);
CREATE INDEX idx_alert_history_dedup ON public.webhook_alert_history (tenant_id, event_type, metric, notified_at DESC);

ALTER TABLE public.webhook_alert_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owners/admins read alert history" ON public.webhook_alert_history
  FOR SELECT TO authenticated USING (
    private.has_role(auth.uid(), 'admin'::app_role) OR
    EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid())
  );

-- Trigger updated_at
CREATE TRIGGER trg_alert_settings_updated_at
BEFORE UPDATE ON public.tenant_alert_settings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.webhook_alert_history;

-- Cron: avaliar alertas a cada 5 min
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.schedule(
  'evaluate-webhook-alerts',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://chavzxjmmdyvamctgbem.supabase.co/functions/v1/evaluate-webhook-alerts',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || current_setting('app.settings.service_role_key', true)),
    body := '{}'::jsonb
  );
  $$
);
