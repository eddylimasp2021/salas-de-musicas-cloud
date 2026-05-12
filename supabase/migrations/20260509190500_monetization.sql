-- Tabela de Produtos/Planos (Criados pelas Escolas/Professores)
CREATE TABLE IF NOT EXISTS public.products (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
    name text NOT NULL,
    description text,
    price numeric NOT NULL DEFAULT 0,
    interval text NOT NULL DEFAULT 'month' CHECK (interval IN ('month', 'year', 'one_time')),
    stripe_price_id text,
    stripe_product_id text,
    active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Tabela de Assinaturas (Alunos que compraram um plano)
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
    product_id uuid REFERENCES public.products(id) ON DELETE RESTRICT NOT NULL,
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'past_due', 'canceled', 'trialing')),
    stripe_subscription_id text,
    current_period_start timestamp with time zone DEFAULT timezone('utc'::text, now()),
    current_period_end timestamp with time zone,
    cancel_at_period_end boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- Policies para Products
-- Qualquer um pode ver os produtos de uma escola (necessário para a página de vendas)
CREATE POLICY "Products are viewable by everyone" ON public.products
    FOR SELECT USING (true);

-- Apenas donos da escola podem gerenciar seus produtos
CREATE POLICY "Owners can insert products" ON public.products
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );

CREATE POLICY "Owners can update products" ON public.products
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );

-- Policies para Subscriptions
-- Usuário pode ver suas próprias assinaturas; Professor pode ver todas da sua escola
CREATE POLICY "Users view own subscriptions or owners view tenant subs" ON public.subscriptions
    FOR SELECT USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );

-- Atualização das assinaturas é geralmente feita via webhooks (system/admin level), mas vamos permitir inserção local para fins de teste/protótipo
CREATE POLICY "Users can create subscriptions" ON public.subscriptions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own subscriptions" ON public.subscriptions
    FOR UPDATE USING (auth.uid() = user_id);

-- Triggers for updated_at
CREATE TRIGGER update_products_updated_at
    BEFORE UPDATE ON public.products
    FOR EACH ROW EXECUTE FUNCTION update_applications_updated_at();

CREATE TRIGGER update_subscriptions_updated_at
    BEFORE UPDATE ON public.subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_applications_updated_at();
