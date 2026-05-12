CREATE TABLE public.courses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  thumbnail_url TEXT,
  video_url TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_courses_tenant ON public.courses(tenant_id);

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view courses: published or tenant staff/admin"
ON public.courses FOR SELECT TO authenticated
USING (
  is_published = true
  OR private.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM tenants t WHERE t.id = courses.tenant_id AND t.owner_id = auth.uid())
  OR private.is_tenant_member(tenant_id, auth.uid())
);

CREATE POLICY "manage courses: teachers, owners, admins"
ON public.courses FOR ALL TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM tenants t WHERE t.id = courses.tenant_id AND t.owner_id = auth.uid())
  OR private.has_role(auth.uid(), 'teacher'::app_role)
)
WITH CHECK (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM tenants t WHERE t.id = courses.tenant_id AND t.owner_id = auth.uid())
  OR private.has_role(auth.uid(), 'teacher'::app_role)
);

CREATE TRIGGER courses_set_updated_at
BEFORE UPDATE ON public.courses
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();