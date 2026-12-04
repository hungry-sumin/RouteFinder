import fs from 'node:fs';
import path from 'node:path';

const loadPglite = () => import('@electric-sql/pglite').then((m) => m.PGlite);
type PGliteInstance = InstanceType<Awaited<ReturnType<typeof loadPglite>>>;

const SCHEMA_PATH = path.resolve(__dirname, '../../supabase/schema.sql');
const SEED_PATH = path.resolve(__dirname, '../../supabase/seed.sql');

const SUPABASE_TEST_PREAMBLE = `
  CREATE SCHEMA IF NOT EXISTS auth;
  CREATE TABLE IF NOT EXISTS auth.users (
    id UUID PRIMARY KEY,
    email TEXT,
    raw_user_meta_data JSONB DEFAULT '{}'::jsonb
  );
  CREATE OR REPLACE FUNCTION auth.uid()
  RETURNS UUID
  LANGUAGE SQL
  STABLE
  AS $$
    SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::UUID;
  $$;

  DO $$
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      CREATE ROLE anon NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      CREATE ROLE authenticated NOLOGIN;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
      CREATE ROLE service_role NOLOGIN;
    END IF;
  END;
  $$;

  GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
  GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
`;

describe('Supabase Schema, Triggers, Privileges, and Transactional RPCs (PGlite)', () => {
  let db: PGliteInstance;

  beforeEach(async () => {
    const PGlite = await loadPglite();
    db = new PGlite();
    await db.exec(SUPABASE_TEST_PREAMBLE);
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    await db.exec(schemaSql);
  });

  afterEach(async () => {
    await db.close();
  });

  it('loads seed.sql idempotently without duplicate errors', async () => {
    const seedSql = fs.readFileSync(SEED_PATH, 'utf8');
    await db.exec(seedSql);
    await db.exec(seedSql);

    const res = await db.query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM public.climbing_spots',
    );
    expect(Number(res.rows[0].count)).toBeGreaterThanOrEqual(10);
  });

  it('forces user_type = user on signup trigger even if raw_user_meta_data tries to spoof admin', async () => {
    const userId = '11111111-1111-4111-8111-111111111111';
    await db.query(
      `INSERT INTO auth.users (id, email, raw_user_meta_data)
       VALUES ($1, 'attacker@test.kr', '{"name":"해커","user_type":"admin"}'::jsonb)`,
      [userId],
    );

    const profileRes = await db.query<{ user_type: string; is_active: boolean }>(
      'SELECT user_type, is_active FROM public.profiles WHERE id = $1',
      [userId],
    );
    expect(profileRes.rows[0]).toEqual({ user_type: 'user', is_active: true });
  });

  it('blocks anon and authenticated direct access to profiles, climbing_spots, and spot_submissions (42501)', async () => {
    await expect(
      db.exec('SET LOCAL ROLE anon; SELECT * FROM public.climbing_spots;'),
    ).rejects.toThrow(/permission denied/i);

    await expect(
      db.exec('SET LOCAL ROLE authenticated; SELECT * FROM public.profiles;'),
    ).rejects.toThrow(/permission denied/i);

    await expect(
      db.exec(
        'SET LOCAL ROLE authenticated; SELECT * FROM public.spot_submissions;',
      ),
    ).rejects.toThrow(/permission denied/i);
  });

  it('approves spot submission atomically and stays idempotent on repeat calls', async () => {
    const submitterId = '11111111-1111-4111-8111-111111111111';
    const adminId = '22222222-2222-4222-8222-222222222222';
    const subId = '55555555-5555-4555-8555-555555555555';

    await db.query(
      `INSERT INTO auth.users (id, email) VALUES ($1, 'u@test.kr'), ($2, 'a@test.kr')`,
      [submitterId, adminId],
    );

    await db.query(
      `INSERT INTO public.spot_submissions (
        id, name, region, address, latitude, longitude,
        terrain_type, grade_min, grade_max, submitted_by, submitter_name, submitter_email
      ) VALUES (
        $1, '신규제보암장', '강원', '강원도 춘천시', 37.88, 127.73,
        'natural', '5.8', '5.11b', $2, '제보자', 'u@test.kr'
      )`,
      [subId, submitterId],
    );

    const firstApprove = await db.query<{ id: string; name: string }>(
      'SELECT id, name FROM public.approve_climbing_spot($1, $2)',
      [subId, adminId],
    );
    expect(firstApprove.rows[0].name).toBe('신규제보암장');

    // Second call must return existing spot without duplicating
    const secondApprove = await db.query<{ id: string; name: string }>(
      'SELECT id, name FROM public.approve_climbing_spot($1, $2)',
      [subId, adminId],
    );
    expect(secondApprove.rows[0].id).toBe(firstApprove.rows[0].id);

    const subStatus = await db.query<{ status: string }>(
      'SELECT status FROM public.spot_submissions WHERE id = $1',
      [subId],
    );
    expect(subStatus.rows[0].status).toBe('approved');
  });

  it('protects last active admin from demotion or deactivation (LAST_ADMIN)', async () => {
    const adminId = '22222222-2222-4222-8222-222222222222';
    await db.query(
      `INSERT INTO auth.users (id, email) VALUES ($1, 'onlyadmin@test.kr')`,
      [adminId],
    );
    await db.query(
      `UPDATE public.profiles SET user_type = 'admin' WHERE id = $1`,
      [adminId],
    );

    await expect(
      db.query(`SELECT * FROM public.set_user_type($1, 'user')`, [adminId]),
    ).rejects.toThrow(/LAST_ADMIN/);

    await expect(
      db.query(`SELECT * FROM public.deactivate_account($1)`, [adminId]),
    ).rejects.toThrow(/LAST_ADMIN/);
  });

  it('enforces group membership RLS on messages to prevent IDOR', async () => {
    const memberId = '11111111-1111-4111-8111-111111111111';
    const outsiderId = '22222222-2222-4222-8222-222222222222';
    const groupId = '66666666-6666-4666-8666-666666666666';

    await db.query(
      `INSERT INTO auth.users (id, email) VALUES ($1, 'm@test.kr'), ($2, 'o@test.kr')`,
      [memberId, outsiderId],
    );
    await db.query(
      `INSERT INTO public.groups (id, title, created_by) VALUES ($1, '비밀등반방', $2)`,
      [groupId, memberId],
    );
    await db.query(
      `INSERT INTO public.messages (group_id, sender_id, sender_name, content) VALUES ($1, $2, '멤버', '인수봉 가자')`,
      [groupId, memberId],
    );

    // Outsider reads 0 rows under authenticated RLS
    await db.exec('BEGIN');
    await db.exec(`SET LOCAL ROLE authenticated`);
    await db.exec(`SELECT set_config('request.jwt.claim.sub', '${outsiderId}', true)`);
    const outsiderRead = await db.query(
      'SELECT * FROM public.messages WHERE group_id = $1',
      [groupId],
    );
    await db.exec('COMMIT');
    expect(outsiderRead.rows).toHaveLength(0);

    // Member reads 1 row
    await db.exec('BEGIN');
    await db.exec(`SET LOCAL ROLE authenticated`);
    await db.exec(`SELECT set_config('request.jwt.claim.sub', '${memberId}', true)`);
    const memberRead = await db.query(
      'SELECT * FROM public.messages WHERE group_id = $1',
      [groupId],
    );
    await db.exec('COMMIT');
    expect(memberRead.rows).toHaveLength(1);
  });
});
