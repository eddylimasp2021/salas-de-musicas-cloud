ALTER TABLE public.notification_deliveries
  ADD COLUMN IF NOT EXISTS attempts integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS max_attempts integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS next_attempt_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_attempt_at timestamptz,
  ADD COLUMN IF NOT EXISTS html text,
  ADD COLUMN IF NOT EXISTS link text;

CREATE INDEX IF NOT EXISTS notification_deliveries_retry_idx
  ON public.notification_deliveries (status, next_attempt_at)
  WHERE status IN ('pending','retrying');