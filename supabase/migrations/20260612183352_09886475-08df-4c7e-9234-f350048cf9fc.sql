
-- 1) audit_logs: remove ability for admins (any user) to insert; only service_role writes
DROP POLICY IF EXISTS "admins write audit" ON public.audit_logs;
REVOKE INSERT ON public.audit_logs FROM authenticated;
-- service_role retains full access via earlier GRANT ALL

-- 2) video_reviews: add tenant scoping
ALTER TABLE public.video_reviews
  ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS video_reviews_tenant_id_idx ON public.video_reviews(tenant_id);

-- Replace permissive teacher policies with tenant-scoped ones
DROP POLICY IF EXISTS "view video reviews: owner, admin or teacher" ON public.video_reviews;
DROP POLICY IF EXISTS "update video reviews: owner, teacher or admin" ON public.video_reviews;
DROP POLICY IF EXISTS "delete video reviews: owner or admin" ON public.video_reviews;
DROP POLICY IF EXISTS "students create own video reviews" ON public.video_reviews;

CREATE POLICY "view video reviews: owner, admin, or tenant teacher"
ON public.video_reviews
FOR SELECT
USING (
  student_id = auth.uid()
  OR private.has_role(auth.uid(), 'admin'::app_role)
  OR (
    private.has_role(auth.uid(), 'teacher'::app_role)
    AND tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id, auth.uid())
  )
);

CREATE POLICY "students create own video reviews"
ON public.video_reviews
FOR INSERT
WITH CHECK (student_id = auth.uid());

CREATE POLICY "update video reviews: owner, admin, or tenant teacher"
ON public.video_reviews
FOR UPDATE
USING (
  student_id = auth.uid()
  OR private.has_role(auth.uid(), 'admin'::app_role)
  OR (
    private.has_role(auth.uid(), 'teacher'::app_role)
    AND tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id, auth.uid())
  )
)
WITH CHECK (
  student_id = auth.uid()
  OR private.has_role(auth.uid(), 'admin'::app_role)
  OR (
    private.has_role(auth.uid(), 'teacher'::app_role)
    AND tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id, auth.uid())
  )
);

CREATE POLICY "delete video reviews: owner or admin"
ON public.video_reviews
FOR DELETE
USING (
  student_id = auth.uid()
  OR private.has_role(auth.uid(), 'admin'::app_role)
);
