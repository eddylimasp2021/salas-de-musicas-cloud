
-- course_materials table
CREATE TABLE IF NOT EXISTS public.course_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL,
  type text NOT NULL DEFAULT 'apostila', -- 'apostila' | 'aula' | 'licao'
  title text NOT NULL,
  description text,
  file_url text,
  external_url text,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.course_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "view materials: tenant members or admin"
ON public.course_materials FOR SELECT TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = course_materials.tenant_id AND t.owner_id = auth.uid())
  OR private.is_tenant_member(tenant_id, auth.uid())
);

CREATE POLICY "manage materials: teachers, owners, admins"
ON public.course_materials FOR ALL TO authenticated
USING (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = course_materials.tenant_id AND t.owner_id = auth.uid())
  OR private.has_role(auth.uid(), 'teacher'::app_role)
)
WITH CHECK (
  private.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = course_materials.tenant_id AND t.owner_id = auth.uid())
  OR private.has_role(auth.uid(), 'teacher'::app_role)
);

CREATE TRIGGER trg_course_materials_updated
BEFORE UPDATE ON public.course_materials
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('course-files', 'course-files', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "course-files public read"
ON storage.objects FOR SELECT
USING (bucket_id = 'course-files');

CREATE POLICY "course-files authenticated upload"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'course-files');

CREATE POLICY "course-files owner update"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'course-files' AND owner = auth.uid());

CREATE POLICY "course-files owner delete"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'course-files' AND owner = auth.uid());
