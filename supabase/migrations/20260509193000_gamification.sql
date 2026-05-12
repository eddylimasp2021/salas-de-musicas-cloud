-- Perfis de Gamificação (XP, Nível)
CREATE TABLE IF NOT EXISTS public.gamification_profiles (
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
    tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
    xp integer DEFAULT 0,
    level integer DEFAULT 1,
    streak_days integer DEFAULT 0,
    last_practice_date date,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Conquistas (Badges) disponíveis na plataforma
CREATE TABLE IF NOT EXISTS public.achievements (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    description text NOT NULL,
    icon text,
    xp_reward integer DEFAULT 50,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Conquistas Desbloqueadas pelos usuários
CREATE TABLE IF NOT EXISTS public.user_achievements (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    achievement_id uuid REFERENCES public.achievements(id) ON DELETE CASCADE NOT NULL,
    unlocked_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id, achievement_id)
);

-- Análises de IA (Feedback de prática)
CREATE TABLE IF NOT EXISTS public.ai_practice_sessions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
    instrument text,
    duration_minutes integer,
    ai_feedback text,
    score integer,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- RLS
ALTER TABLE public.gamification_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_practice_sessions ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own gamification profile" ON public.gamification_profiles
    FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()));

CREATE POLICY "System or user can update their own gamification profile" ON public.gamification_profiles
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Achievements viewable by everyone" ON public.achievements
    FOR SELECT USING (true);

CREATE POLICY "Users view own achievements" ON public.user_achievements
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view own AI sessions" ON public.ai_practice_sessions
    FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin') OR EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = tenant_id AND t.owner_id = auth.uid()));

CREATE POLICY "Users can insert own AI sessions" ON public.ai_practice_sessions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Triggers
CREATE TRIGGER update_gamification_updated_at
    BEFORE UPDATE ON public.gamification_profiles
    FOR EACH ROW EXECUTE FUNCTION update_applications_updated_at();
