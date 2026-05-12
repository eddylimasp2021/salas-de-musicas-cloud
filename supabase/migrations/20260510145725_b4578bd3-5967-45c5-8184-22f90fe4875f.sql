CREATE TABLE public.certificates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  user_id UUID NOT NULL,
  course_name TEXT NOT NULL,
  instructor_name TEXT,
  verification_code TEXT NOT NULL UNIQUE,
  issue_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view certificates: own, tenant owner or admin"
ON public.certificates FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR private.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = certificates.tenant_id AND t.owner_id = auth.uid())
  OR private.is_tenant_member(tenant_id, auth.uid())
);

CREATE POLICY "issue certificates: teachers, owners, admins"
ON public.certificates FOR INSERT TO authenticated
WITH CHECK (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = certificates.tenant_id AND t.owner_id = auth.uid())
  OR private.has_role(auth.uid(), 'teacher'::app_role)
);

CREATE POLICY "delete certificates: owner or admin"
ON public.certificates FOR DELETE TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = certificates.tenant_id AND t.owner_id = auth.uid())
);

CREATE INDEX idx_certificates_tenant ON public.certificates(tenant_id);
CREATE INDEX idx_certificates_user ON public.certificates(user_id);