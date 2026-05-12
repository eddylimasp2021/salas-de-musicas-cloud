-- Tabela de convites por escola
CREATE TABLE IF NOT EXISTS public.school_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  code text UNIQUE NOT NULL DEFAULT substr(md5(random()::text), 1, 12),
  created_by uuid REFERENCES auth.users(id),
  email text,                        -- convite para email específico (opcional)
  role text NOT NULL DEFAULT 'student',
  status text NOT NULL DEFAULT 'active', -- active | used | revoked
  max_uses integer DEFAULT 1,
  used_count integer DEFAULT 0,
  expires_at timestamptz DEFAULT now() + interval '7 days',
  used_by uuid REFERENCES auth.users(id),
  used_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.school_invites ENABLE ROW LEVEL SECURITY;

-- Professores/admins da escola podem ver e criar convites
CREATE POLICY "tenant_manage_invites" ON public.school_invites
  FOR ALL USING (
    tenant_id IN (
      SELECT id FROM public.tenants WHERE owner_id = auth.uid()
      UNION
      SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()
    )
  );

-- Qualquer um pode ler convite pelo código (para página pública de aceitar)
CREATE POLICY "public_read_invite_by_code" ON public.school_invites
  FOR SELECT USING (status = 'active' AND expires_at > now());
