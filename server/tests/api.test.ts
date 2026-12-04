import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createApp } from '../src/app.js';

interface MockProfile {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  user_type: 'user' | 'admin';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const USER_ID = '11111111-1111-4111-8111-111111111111';
const ADMIN_ID = '22222222-2222-4222-8222-222222222222';
const INACTIVE_ID = '33333333-3333-4333-8333-333333333333';
const SPOT_ID = '44444444-4444-4444-8444-444444444444';

function createMockSupabase(): SupabaseClient {
  const profiles: Record<string, MockProfile> = {
    [USER_ID]: {
      id: USER_ID,
      email: 'user@routefinder.kr',
      name: '일반클라이머',
      avatar: null,
      user_type: 'user',
      is_active: true,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    },
    [ADMIN_ID]: {
      id: ADMIN_ID,
      email: 'admin@routefinder.kr',
      name: '관리자',
      avatar: null,
      user_type: 'admin',
      is_active: true,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    },
    [INACTIVE_ID]: {
      id: INACTIVE_ID,
      email: 'inactive@routefinder.kr',
      name: '비활성계정',
      avatar: null,
      user_type: 'user',
      is_active: false,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    },
  };

  const tokenToUserId: Record<string, string> = {
    'user-token': USER_ID,
    'admin-token': ADMIN_ID,
    'inactive-token': INACTIVE_ID,
  };

  const mock = {
    auth: {
      getUser: async (token: string) => {
        const uid = tokenToUserId[token];
        if (!uid) {
          return { data: { user: null }, error: { message: 'Invalid token' } };
        }
        return {
          data: { user: { id: uid, email: profiles[uid].email } },
          error: null,
        };
      },
    },
    from: (table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: (_col: string, val: unknown) => ({
              maybeSingle: async () => ({
                data:
                  typeof val === 'string' && profiles[val]
                    ? profiles[val]
                    : null,
                error: null,
              }),
              order: async () => ({
                data: Object.values(profiles).filter((p) => p.is_active),
                error: null,
              }),
            }),
          }),
        };
      }

      if (table === 'climbing_spots') {
        return {
          insert: (payload: Record<string, unknown>) => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: SPOT_ID,
                  ...payload,
                  created_at: '2026-12-01T00:00:00Z',
                  updated_at: '2026-12-01T00:00:00Z',
                },
                error: null,
              }),
            }),
          }),
          delete: () => ({
            eq: () => ({
              select: () => ({
                maybeSingle: async () => ({
                  data: { id: SPOT_ID },
                  error: null,
                }),
              }),
            }),
          }),
        };
      }

      return {};
    },
  };

  return mock as unknown as SupabaseClient;
}

describe('Express BFF API Auth, RBAC, and CORS', () => {
  const app = createApp({
    getClient: () => createMockSupabase(),
    clientOrigin: 'http://127.0.0.1:5173',
  });

  it('GET /health returns 200 ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('rejects inactive account JWT with 403', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer inactive-token');
    expect(res.status).toBe(403);
  });

  it('rejects normal user on admin endpoints with 403', async () => {
    const usersRes = await request(app)
      .get('/api/users/all')
      .set('Authorization', 'Bearer user-token');
    expect(usersRes.status).toBe(403);

    const createSpotRes = await request(app)
      .post('/api/spots')
      .set('Authorization', 'Bearer user-token')
      .send({ name: '테스트암장' });
    expect(createSpotRes.status).toBe(403);
  });

  it('allows admin on /api/users/all (200), POST /api/spots (201), DELETE /api/spots/:id (204)', async () => {
    const usersRes = await request(app)
      .get('/api/users/all')
      .set('Authorization', 'Bearer admin-token');
    expect(usersRes.status).toBe(200);
    expect(Array.isArray(usersRes.body.data)).toBe(true);

    const createRes = await request(app)
      .post('/api/spots')
      .set('Authorization', 'Bearer admin-token')
      .send({
        name: '테스트볼더',
        region: '서울/경기',
        address: '서울특별시 마포구 테스트로 1',
        latitude: 37.55,
        longitude: 126.92,
        terrainType: 'indoor_bouldering',
        gradeMin: 'V0',
        gradeMax: 'V7',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.name).toBe('테스트볼더');

    const deleteRes = await request(app)
      .delete(`/api/spots/${SPOT_ID}`)
      .set('Authorization', 'Bearer admin-token');
    expect(deleteRes.status).toBe(204);
  });

  it('handles CORS preflight for configured origin', async () => {
    const res = await request(app)
      .options('/api/spots')
      .set('Origin', 'http://127.0.0.1:5173')
      .set('Access-Control-Request-Method', 'POST');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(
      'http://127.0.0.1:5173',
    );
  });
});
