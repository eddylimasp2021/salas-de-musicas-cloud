CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.unschedule('process-notification-emails')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'process-notification-emails');

SELECT cron.schedule(
  'process-notification-emails',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://project--e376e9b2-7092-4a36-bb9f-512b1e42cf55.lovable.app/api/public/hooks/process-notification-emails',
    headers := '{"Content-Type": "application/json", "apikey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNoYXZ6eGptbWR5dmFtY3RnYmVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgzMzEzODQsImV4cCI6MjA5MzkwNzM4NH0.alosBS86owR1KuXHjrwDRIHGa2Ibr2-mkbC5ok6FGWY"}'::jsonb,
    body := '{"source":"pg_cron"}'::jsonb
  );
  $$
);