-- =============================================================================
-- Routefinder (루트파인더) 3-Tier Hybrid Database Schema
-- Security Model (Option B):
--   - Core tables (profiles, climbing_spots, spot_submissions) revoke all
--     direct access from anon/authenticated and are mediated by Express BFF
--     (service_role).
--   - Realtime/User tables (groups, group_members, messages, climbing_logs)
--     deny anon and enforce least-privilege RLS for authenticated.
--   - All functions/triggers explicitly set `SET search_path = ''`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 0. Safe Cleanup for Idempotent Recreation
-- -----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

DROP TABLE IF EXISTS public.climbing_logs CASCADE;
DROP TABLE IF EXISTS public.messages CASCADE;
DROP TABLE IF EXISTS public.group_members CASCADE;
DROP TABLE IF EXISTS public.groups CASCADE;
DROP TABLE IF EXISTS public.climbing_spots CASCADE;
DROP TABLE IF EXISTS public.spot_submissions CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

DROP FUNCTION IF EXISTS public.approve_climbing_spot(UUID, UUID) CASCADE;
DROP FUNCTION IF EXISTS public.set_user_type(UUID, TEXT) CASCADE;
DROP FUNCTION IF EXISTS public.deactivate_account(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.add_group_creator_as_member() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.set_updated_at() CASCADE;

-- -----------------------------------------------------------------------------
-- 1. Utility Trigger Functions
-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  avatar TEXT,
  user_type TEXT NOT NULL DEFAULT 'user' CHECK (user_type IN ('user', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE public.spot_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  terrain_type TEXT NOT NULL CHECK (terrain_type IN ('natural', 'indoor_bouldering', 'lead', 'mixed')),
  grade_min TEXT NOT NULL,
  grade_max TEXT NOT NULL,
  difficulty_tags TEXT[] NOT NULL DEFAULT '{}',
  description TEXT NOT NULL DEFAULT '',
  parking_info TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  submitted_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  submitter_name TEXT NOT NULL DEFAULT '',
  submitter_email TEXT NOT NULL DEFAULT '',
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE public.climbing_spots (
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
  parking_info TEXT NOT NULL DEFAULT '',
  popular_score INTEGER NOT NULL DEFAULT 0,
  source_submission_id UUID UNIQUE REFERENCES public.spot_submissions(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  spot_id UUID REFERENCES public.climbing_spots(id) ON DELETE SET NULL,
  scheduled_at TIMESTAMPTZ,
  max_members INTEGER NOT NULL DEFAULT 6 CHECK (max_members BETWEEN 2 AND 30),
  difficulty_level TEXT NOT NULL DEFAULT '초급~중급',
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE public.group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('leader', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (group_id, user_id)
);

CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  tagged_spot_ids UUID[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE public.climbing_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  spot_id UUID REFERENCES public.climbing_spots(id) ON DELETE SET NULL,
  spot_name TEXT NOT NULL,
  route_name TEXT NOT NULL,
  grade TEXT NOT NULL,
  climbed_at DATE NOT NULL DEFAULT CURRENT_DATE,
  memo TEXT NOT NULL DEFAULT '',
  photo_url TEXT,
  is_completed BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 3. Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX idx_profiles_active_role ON public.profiles (is_active, user_type);
CREATE INDEX idx_spot_submissions_status_created ON public.spot_submissions (status, created_at DESC);
CREATE INDEX idx_climbing_spots_region_terrain ON public.climbing_spots (region, terrain_type);
CREATE INDEX idx_climbing_spots_popular ON public.climbing_spots (popular_score DESC);
CREATE INDEX idx_groups_spot_scheduled ON public.groups (spot_id, scheduled_at);
CREATE INDEX idx_group_members_group_user ON public.group_members (group_id, user_id);
CREATE INDEX idx_messages_group_created ON public.messages (group_id, created_at);
CREATE INDEX idx_climbing_logs_user_date ON public.climbing_logs (user_id, climbed_at DESC);

-- -----------------------------------------------------------------------------
-- 4. Triggers
-- -----------------------------------------------------------------------------
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_spot_submissions_updated_at
  BEFORE UPDATE ON public.spot_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_climbing_spots_updated_at
  BEFORE UPDATE ON public.climbing_spots
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_groups_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_climbing_logs_updated_at
  BEFORE UPDATE ON public.climbing_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Always assign user_type = 'user' regardless of client raw_user_meta_data
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  default_name TEXT;
BEGIN
  default_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'name'), ''),
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'nickname'), ''),
    split_part(COALESCE(NEW.email, 'climber'), '@', 1)
  );

  INSERT INTO public.profiles (id, email, name, avatar, user_type, is_active)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    default_name,
    NULLIF(TRIM(NEW.raw_user_meta_data ->> 'avatar'), ''),
    'user',
    TRUE
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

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

CREATE TRIGGER trg_groups_add_creator
  AFTER INSERT ON public.groups
  FOR EACH ROW
  EXECUTE FUNCTION public.add_group_creator_as_member();

-- -----------------------------------------------------------------------------
-- 5. Transactional RPC Functions (Atomic Locks & Last-Admin Protection)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.approve_climbing_spot(
  p_submission_id UUID,
  p_reviewer_id UUID
)
RETURNS public.climbing_spots
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_sub public.spot_submissions;
  v_spot public.climbing_spots;
BEGIN
  SELECT *
  INTO v_sub
  FROM public.spot_submissions
  WHERE id = p_submission_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SUBMISSION_NOT_FOUND';
  END IF;

  IF v_sub.status = 'approved' THEN
    SELECT *
    INTO v_spot
    FROM public.climbing_spots
    WHERE source_submission_id = p_submission_id;

    IF FOUND THEN
      RETURN v_spot;
    END IF;
    RAISE EXCEPTION 'APPROVED_SPOT_MISSING';
  END IF;

  IF v_sub.status = 'rejected' THEN
    RAISE EXCEPTION 'SUBMISSION_ALREADY_REJECTED';
  END IF;

  INSERT INTO public.climbing_spots (
    name,
    region,
    address,
    latitude,
    longitude,
    terrain_type,
    grade_min,
    grade_max,
    difficulty_tags,
    description,
    parking_info,
    source_submission_id,
    created_by
  )
  VALUES (
    v_sub.name,
    v_sub.region,
    v_sub.address,
    v_sub.latitude,
    v_sub.longitude,
    v_sub.terrain_type,
    v_sub.grade_min,
    v_sub.grade_max,
    v_sub.difficulty_tags,
    v_sub.description,
    v_sub.parking_info,
    p_submission_id,
    v_sub.submitted_by
  )
  RETURNING * INTO v_spot;

  UPDATE public.spot_submissions
  SET
    status = 'approved',
    reviewed_by = p_reviewer_id,
    reviewed_at = timezone('utc', now())
  WHERE id = p_submission_id;

  RETURN v_spot;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_user_type(
  p_target_user_id UUID,
  p_new_user_type TEXT
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_target public.profiles;
  v_remaining_admins INTEGER;
BEGIN
  IF p_new_user_type NOT IN ('user', 'admin') THEN
    RAISE EXCEPTION 'INVALID_USER_TYPE';
  END IF;

  -- Lock all active admins in deterministic order to prevent concurrent last-admin demotion
  PERFORM id
  FROM public.profiles
  WHERE user_type = 'admin' AND is_active = TRUE
  ORDER BY id
  FOR UPDATE;

  SELECT *
  INTO v_target
  FROM public.profiles
  WHERE id = p_target_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  IF v_target.user_type = 'admin' AND v_target.is_active = TRUE AND p_new_user_type = 'user' THEN
    SELECT COUNT(*)
    INTO v_remaining_admins
    FROM public.profiles
    WHERE user_type = 'admin'
      AND is_active = TRUE
      AND id <> p_target_user_id;

    IF v_remaining_admins = 0 THEN
      RAISE EXCEPTION 'LAST_ADMIN';
    END IF;
  END IF;

  UPDATE public.profiles
  SET user_type = p_new_user_type
  WHERE id = p_target_user_id
  RETURNING * INTO v_target;

  RETURN v_target;
END;
$$;

CREATE OR REPLACE FUNCTION public.deactivate_account(
  p_user_id UUID
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_target public.profiles;
  v_remaining_admins INTEGER;
BEGIN
  PERFORM id
  FROM public.profiles
  WHERE user_type = 'admin' AND is_active = TRUE
  ORDER BY id
  FOR UPDATE;

  SELECT *
  INTO v_target
  FROM public.profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  IF v_target.user_type = 'admin' AND v_target.is_active = TRUE THEN
    SELECT COUNT(*)
    INTO v_remaining_admins
    FROM public.profiles
    WHERE user_type = 'admin'
      AND is_active = TRUE
      AND id <> p_user_id;

    IF v_remaining_admins = 0 THEN
      RAISE EXCEPTION 'LAST_ADMIN';
    END IF;
  END IF;

  UPDATE public.profiles
  SET is_active = FALSE
  WHERE id = p_user_id
  RETURNING * INTO v_target;

  RETURN v_target;
END;
$$;

-- Restrict RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.approve_climbing_spot(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_user_type(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.deactivate_account(UUID) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.approve_climbing_spot(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.set_user_type(UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.deactivate_account(UUID) TO service_role;

-- -----------------------------------------------------------------------------
-- 6. Row Level Security (RLS) & Table Privileges (Zero-Trust Option B)
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spot_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.climbing_spots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.climbing_logs ENABLE ROW LEVEL SECURITY;

-- Core Business Tables: Revoke ALL from anon & authenticated (BFF-only access via service_role)
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.spot_submissions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.climbing_spots FROM PUBLIC, anon, authenticated;

GRANT ALL ON TABLE public.profiles TO service_role;
GRANT ALL ON TABLE public.spot_submissions TO service_role;
GRANT ALL ON TABLE public.climbing_spots TO service_role;

-- Realtime & User Tables: Block anon, least-privilege authenticated RLS
REVOKE ALL ON TABLE public.groups FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.group_members FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.messages FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.climbing_logs FROM PUBLIC, anon, authenticated;

GRANT ALL ON TABLE public.groups TO service_role;
GRANT ALL ON TABLE public.group_members TO service_role;
GRANT ALL ON TABLE public.messages TO service_role;
GRANT ALL ON TABLE public.climbing_logs TO service_role;

GRANT SELECT ON TABLE public.groups TO authenticated;
GRANT SELECT ON TABLE public.group_members TO authenticated;
GRANT SELECT, INSERT ON TABLE public.messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.climbing_logs TO authenticated;

-- RLS Policies for authenticated users
CREATE POLICY "groups_select_authenticated"
  ON public.groups FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "group_members_select_own"
  ON public.group_members FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Prevent IDOR: only members of the group can read or insert messages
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

CREATE POLICY "climbing_logs_owner_all"
  ON public.climbing_logs FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 7. Realtime Publication for Live Chat
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'messages'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
    END IF;
  END IF;
END;
$$;
