-- Community posts table
CREATE TABLE IF NOT EXISTS public.community_posts (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
    author_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    content text NOT NULL,
    media_url text,
    post_type text DEFAULT 'text', -- text, audio, video
    likes_count integer DEFAULT 0,
    comments_count integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Likes table
CREATE TABLE IF NOT EXISTS public.community_likes (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id uuid REFERENCES public.community_posts(id) ON DELETE CASCADE NOT NULL,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(post_id, user_id)
);

-- Comments table
CREATE TABLE IF NOT EXISTS public.community_comments (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    post_id uuid REFERENCES public.community_posts(id) ON DELETE CASCADE NOT NULL,
    author_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_comments ENABLE ROW LEVEL SECURITY;

-- Posts: visible to all tenant members
CREATE POLICY "Tenant members can view posts" ON public.community_posts FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.tenant_members WHERE tenant_id = community_posts.tenant_id AND user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.tenants WHERE id = community_posts.tenant_id AND owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
);
CREATE POLICY "Authenticated users can post" ON public.community_posts FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Authors can delete own posts" ON public.community_posts FOR DELETE USING (auth.uid() = author_id OR public.has_role(auth.uid(), 'admin'));

-- Likes: visible to all, anyone can like
CREATE POLICY "Anyone can view likes" ON public.community_likes FOR SELECT USING (true);
CREATE POLICY "Authenticated users can like" ON public.community_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unlike" ON public.community_likes FOR DELETE USING (auth.uid() = user_id);

-- Comments: visible to all tenant members
CREATE POLICY "Tenant members can view comments" ON public.community_comments FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.community_posts p
        JOIN public.tenant_members tm ON tm.tenant_id = p.tenant_id
        WHERE p.id = community_comments.post_id AND tm.user_id = auth.uid()
    )
    OR public.has_role(auth.uid(), 'admin')
);
CREATE POLICY "Authenticated users can comment" ON public.community_comments FOR INSERT WITH CHECK (auth.uid() = author_id);
CREATE POLICY "Authors can delete comments" ON public.community_comments FOR DELETE USING (auth.uid() = author_id OR public.has_role(auth.uid(), 'admin'));
