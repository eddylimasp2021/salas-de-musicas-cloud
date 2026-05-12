-- Cursos
CREATE TABLE IF NOT EXISTS public.courses (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
    title text NOT NULL,
    description text,
    thumbnail_url text,
    is_published boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Módulos do Curso
CREATE TABLE IF NOT EXISTS public.course_modules (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE NOT NULL,
    title text NOT NULL,
    order_index integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Aulas (Lições)
CREATE TABLE IF NOT EXISTS public.course_lessons (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    module_id uuid REFERENCES public.course_modules(id) ON DELETE CASCADE NOT NULL,
    title text NOT NULL,
    video_url text,
    content text,
    order_index integer NOT NULL DEFAULT 0,
    is_free_preview boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;

-- Policies for Courses
CREATE POLICY "Courses viewable by everyone in tenant" ON public.courses
    FOR SELECT USING (true); -- simplificado para visualização pública (ou de alunos) da vitrine

CREATE POLICY "Owners can manage courses" ON public.courses
    FOR ALL USING (
        EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );

-- Policies for Modules
CREATE POLICY "Modules viewable by everyone" ON public.course_modules
    FOR SELECT USING (true);

CREATE POLICY "Owners can manage modules" ON public.course_modules
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.courses c 
            JOIN public.tenants t ON t.id = c.tenant_id 
            WHERE c.id = course_id AND t.owner_id = auth.uid()
        ) OR public.has_role(auth.uid(), 'admin')
    );

-- Policies for Lessons
CREATE POLICY "Lessons viewable by everyone" ON public.course_lessons
    FOR SELECT USING (true);

CREATE POLICY "Owners can manage lessons" ON public.course_lessons
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.course_modules m
            JOIN public.courses c ON c.id = m.course_id
            JOIN public.tenants t ON t.id = c.tenant_id 
            WHERE m.id = module_id AND t.owner_id = auth.uid()
        ) OR public.has_role(auth.uid(), 'admin')
    );

-- Triggers
CREATE TRIGGER update_courses_updated_at
    BEFORE UPDATE ON public.courses
    FOR EACH ROW EXECUTE FUNCTION update_applications_updated_at();

CREATE TRIGGER update_course_lessons_updated_at
    BEFORE UPDATE ON public.course_lessons
    FOR EACH ROW EXECUTE FUNCTION update_applications_updated_at();
