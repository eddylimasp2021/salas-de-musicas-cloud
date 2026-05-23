ALTER TABLE public.webhook_logs ADD COLUMN IF NOT EXISTS processing_ms INTEGER;
CREATE INDEX IF NOT EXISTS idx_webhook_logs_event_type ON public.webhook_logs(event_type);