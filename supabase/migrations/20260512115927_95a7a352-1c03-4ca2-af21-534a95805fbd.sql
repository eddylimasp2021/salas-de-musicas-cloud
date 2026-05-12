
ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS stripe_secret_key TEXT,
  ADD COLUMN IF NOT EXISTS stripe_publishable_key TEXT,
  ADD COLUMN IF NOT EXISTS stripe_webhook_secret TEXT,
  ADD COLUMN IF NOT EXISTS stripe_mode TEXT NOT NULL DEFAULT 'test',
  ADD COLUMN IF NOT EXISTS pix_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS card_enabled BOOLEAN NOT NULL DEFAULT true;

-- Restrict access: only owner or admin can read sensitive Stripe config.
-- Existing select policy already covers members; we keep it but app code must NOT expose secret_key to non-owners.
-- Provide a SECURITY DEFINER helper to fetch only public payment info safely.
CREATE OR REPLACE FUNCTION public.get_tenant_payment_info(_tenant_id UUID)
RETURNS TABLE(
  id UUID,
  name TEXT,
  slug TEXT,
  pix_enabled BOOLEAN,
  card_enabled BOOLEAN,
  stripe_publishable_key TEXT,
  stripe_ready BOOLEAN
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT t.id, t.name, t.slug, t.pix_enabled, t.card_enabled, t.stripe_publishable_key,
         (t.stripe_secret_key IS NOT NULL AND length(t.stripe_secret_key) > 0) AS stripe_ready
  FROM public.tenants t
  WHERE t.id = _tenant_id;
$$;
