-- Routefinder (루트파인더) Database Schema
-- Security rules:
-- 1. Enable RLS on all public tables.
-- 2. Always set `SET search_path = ''` in functions & triggers.
-- 3. Delegate passwords/tokens strictly to `auth.users`.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Utility trigger function: updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- 2. Tables
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL,
  avatar_url TEXT,
  home_region TEXT DEFAULT '서울/경기',
  preferred_grade TEXT DEFAULT 'V2',
  bio TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.climbing_spots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  region TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  terrain_type TEXT NOT NULL CHECK (terrain_type IN ('natural', 'indoor_bouldering', 'lead', 'mixed')),
  grade_min TEXT NOT NULL,
  grade_max TEXT NOT NULL,
  difficulty_tags TEXT[] NOT NULL DEFAULT '{}',
  description TEXT NOT NULL DEFAULT '',
  parking_info TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  spot_id UUID REFERENCES public.climbing_spots(id) ON DELETE SET NULL,
  scheduled_at TIMESTAMPTZ,
  max_members INTEGER NOT NULL DEFAULT 6 CHECK (max_members BETWEEN 2 AND 30),
  difficulty_level TEXT NOT NULL DEFAULT '초급~중급',
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('leader', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  tagged_spot_ids UUID[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.climbing_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  spot_id UUID REFERENCES public.climbing_spots(id) ON DELETE SET NULL,
  spot_name TEXT NOT NULL,
  route_name TEXT NOT NULL,
  grade TEXT NOT NULL,
  climbed_at DATE NOT NULL DEFAULT CURRENT_DATE,
  memo TEXT DEFAULT '',
  photo_url TEXT,
  is_completed BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 3. Indexes
CREATE INDEX IF NOT EXISTS idx_climbing_spots_region_terrain
  ON public.climbing_spots (region, terrain_type);

CREATE INDEX IF NOT EXISTS idx_groups_spot_scheduled
  ON public.groups (spot_id, scheduled_at);

CREATE INDEX IF NOT EXISTS idx_group_members_group_user
  ON public.group_members (group_id, user_id);

CREATE INDEX IF NOT EXISTS idx_messages_group_created
  ON public.messages (group_id, created_at);

CREATE INDEX IF NOT EXISTS idx_climbing_logs_user_date
  ON public.climbing_logs (user_id, climbed_at DESC);

-- 4. Triggers
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_climbing_logs_updated_at ON public.climbing_logs;
CREATE TRIGGER trg_climbing_logs_updated_at
  BEFORE UPDATE ON public.climbing_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  default_nickname TEXT;
BEGIN
  default_nickname := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'nickname'), ''),
    split_part(COALESCE(NEW.email, 'climber'), '@', 1)
  );

  INSERT INTO public.profiles (id, nickname, avatar_url)
  VALUES (
    NEW.id,
    default_nickname,
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.add_group_creator_as_member()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'leader')
  ON CONFLICT (group_id, user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_groups_add_creator ON public.groups;
CREATE TRIGGER trg_groups_add_creator
  AFTER INSERT ON public.groups
  FOR EACH ROW
  EXECUTE FUNCTION public.add_group_creator_as_member();

-- 5. Enable Row Level Security (RLS) on ALL tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.climbing_spots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.climbing_logs ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies (Least Privilege)
-- profiles
DROP POLICY IF EXISTS "profiles_select_all" ON public.profiles;
CREATE POLICY "profiles_select_all"
  ON public.profiles FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- climbing_spots (public read-only catalog)
DROP POLICY IF EXISTS "climbing_spots_select_all" ON public.climbing_spots;
CREATE POLICY "climbing_spots_select_all"
  ON public.climbing_spots FOR SELECT
  TO anon, authenticated
  USING (true);

-- groups
DROP POLICY IF EXISTS "groups_select_all" ON public.groups;
CREATE POLICY "groups_select_all"
  ON public.groups FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "groups_insert_authenticated" ON public.groups;
CREATE POLICY "groups_insert_authenticated"
  ON public.groups FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "groups_update_creator" ON public.groups;
CREATE POLICY "groups_update_creator"
  ON public.groups FOR UPDATE
  TO authenticated
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "groups_delete_creator" ON public.groups;
CREATE POLICY "groups_delete_creator"
  ON public.groups FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);

-- group_members
DROP POLICY IF EXISTS "group_members_select_all" ON public.group_members;
CREATE POLICY "group_members_select_all"
  ON public.group_members FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "group_members_insert_self" ON public.group_members;
CREATE POLICY "group_members_insert_self"
  ON public.group_members FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "group_members_delete_self_or_leader" ON public.group_members;
CREATE POLICY "group_members_delete_self_or_leader"
  ON public.group_members FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.groups g
      WHERE g.id = group_members.group_id
        AND g.created_by = auth.uid()
    )
  );

-- messages (only group members can read and send)
DROP POLICY IF EXISTS "messages_select_group_member" ON public.messages;
CREATE POLICY "messages_select_group_member"
  ON public.messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = messages.group_id
        AND gm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "messages_insert_group_member" ON public.messages;
CREATE POLICY "messages_insert_group_member"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = messages.group_id
        AND gm.user_id = auth.uid()
    )
  );

-- climbing_logs (owner-only CRUD)
DROP POLICY IF EXISTS "climbing_logs_select_own" ON public.climbing_logs;
CREATE POLICY "climbing_logs_select_own"
  ON public.climbing_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "climbing_logs_insert_own" ON public.climbing_logs;
CREATE POLICY "climbing_logs_insert_own"
  ON public.climbing_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "climbing_logs_update_own" ON public.climbing_logs;
CREATE POLICY "climbing_logs_update_own"
  ON public.climbing_logs FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "climbing_logs_delete_own" ON public.climbing_logs;
CREATE POLICY "climbing_logs_delete_own"
  ON public.climbing_logs FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 7. Realtime publication for live chat
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END;
$$;
