-- Tabela de tenants (Escolas/Professores)
CREATE TABLE IF NOT EXISTS public.tenants (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    slug text NOT NULL UNIQUE,
    logo_url text,
    theme_color text DEFAULT '#1E40AF',
    owner_id uuid REFERENCES public.profiles(id) NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela de vínculo entre usuários (alunos/professores) e as escolas
CREATE TABLE IF NOT EXISTS public.tenant_members (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    joined_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(tenant_id, user_id)
);

-- RLS
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_members ENABLE ROW LEVEL SECURITY;

-- Policies para Tenants (Escolas)
-- Qualquer um pode ver as escolas (necessário para a página de login/landing page da escola)
CREATE POLICY "Tenants are viewable by everyone" ON public.tenants
    FOR SELECT USING (true);

-- Apenas admins ou professores podem criar escolas
CREATE POLICY "Teachers and admins can create tenants" ON public.tenants
    FOR INSERT WITH CHECK (
        public.has_role(auth.uid(), 'admin') OR 
        public.has_role(auth.uid(), 'teacher')
    );

-- Apenas o dono ou admin pode atualizar
CREATE POLICY "Owners and admins can update tenants" ON public.tenants
    FOR UPDATE USING (
        auth.uid() = owner_id OR 
        public.has_role(auth.uid(), 'admin')
    );

-- Policies para Tenant Members (Vínculos)
-- Usuários podem ver suas próprias assinaturas em escolas ou se forem donos da escola
CREATE POLICY "Users can view own memberships or if owner" ON public.tenant_members
    FOR SELECT USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );

-- Permitir que alunos entrem na escola ou donos adicionem alunos
CREATE POLICY "Users can join or owners can add" ON public.tenant_members
    FOR INSERT WITH CHECK (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );

-- Donos podem remover alunos ou alunos podem sair
CREATE POLICY "Owners can remove members or members can leave" ON public.tenant_members
    FOR DELETE USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );

-- Trigger to update updated_at for tenants
CREATE TRIGGER update_tenants_updated_at
    BEFORE UPDATE ON public.tenants
    FOR EACH ROW
    EXECUTE FUNCTION update_applications_updated_at(); -- Reusing the function from previous migration
