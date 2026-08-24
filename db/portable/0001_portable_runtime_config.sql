-- =========================================================================
-- 0001_portable_runtime_config.sql
-- Execute DEPOIS de aplicar todas as migrations de supabase/migrations/ no
-- seu projeto Supabase próprio.
--
-- Objetivo: remover URLs e chaves fixas (específicas da plataforma) dos jobs
-- de cron, passando a lê-las de uma tabela privada de configuração.
--
-- Depois de executar, defina os valores (NUNCA versione as chaves):
--   select private.set_runtime_config('app_base_url', 'https://app.suaescola.com.br');
--   select private.set_runtime_config('cron_api_key', '<anon key do seu projeto>');
--   select private.set_runtime_config('functions_base_url', 'https://<ref>.supabase.co/functions/v1');
--   select private.set_runtime_config('service_role_key', '<service role key>');
-- =========================================================================

CREATE SCHEMA IF NOT EXISTS private;

CREATE TABLE IF NOT EXISTS private.runtime_config (
  key text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Sem GRANTs: o schema `private` não é exposto pela Data API (PostgREST só
-- publica `public`). Apenas superuser/cron leem esta tabela.
ALTER TABLE private.runtime_config ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION private.set_runtime_config(_key text, _value text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = private
AS $$
  INSERT INTO private.runtime_config (key, value)
  VALUES (_key, _value)
  ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now();
$$;

CREATE OR REPLACE FUNCTION private.runtime_config_value(_key text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = private
AS $$
  SELECT value FROM private.runtime_config WHERE key = _key;
$$;

REVOKE ALL ON FUNCTION private.set_runtime_config(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.runtime_config_value(text) FROM PUBLIC;

-- ------------------------------------------------------------------ cron --
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Reprocessa a fila de e-mails (endpoint público do app, protegido por apikey).
CREATE OR REPLACE FUNCTION private.run_email_queue_job()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = private, public
AS $$
DECLARE
  base_url text := private.runtime_config_value('app_base_url');
  api_key  text := private.runtime_config_value('cron_api_key');
BEGIN
  IF base_url IS NULL OR api_key IS NULL THEN
    RETURN; -- ainda não configurado: no-op seguro
  END IF;
  PERFORM net.http_post(
    url := base_url || '/api/public/hooks/process-notification-emails',
    headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', api_key),
    body := '{"source":"pg_cron"}'::jsonb
  );
END;
$$;

-- Avalia alertas de webhook (edge function do próprio projeto).
CREATE OR REPLACE FUNCTION private.run_webhook_alerts_job()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = private, public
AS $$
DECLARE
  fn_url text := private.runtime_config_value('functions_base_url');
  key    text := private.runtime_config_value('service_role_key');
BEGIN
  IF fn_url IS NULL OR key IS NULL THEN
    RETURN;
  END IF;
  PERFORM net.http_post(
    url := fn_url || '/evaluate-webhook-alerts',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || key),
    body := '{}'::jsonb
  );
END;
$$;

REVOKE ALL ON FUNCTION private.run_email_queue_job() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.run_webhook_alerts_job() FROM PUBLIC;

-- Reagenda os jobs usando as funções portáveis.
SELECT cron.unschedule('process-notification-emails')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'process-notification-emails');

SELECT cron.unschedule('evaluate-webhook-alerts')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'evaluate-webhook-alerts');

SELECT cron.schedule(
  'process-notification-emails',
  '*/5 * * * *',
  $$ SELECT private.run_email_queue_job(); $$
);

SELECT cron.schedule(
  'evaluate-webhook-alerts',
  '*/5 * * * *',
  $$ SELECT private.run_webhook_alerts_job(); $$
);
