import type { SupabaseClient } from '@supabase/supabase-js';
import { createSpotService } from '../src/services/spot.service.js';
import { createSubmissionService } from '../src/services/submission.service.js';
import { createUserService } from '../src/services/user.service.js';
import type { AuthUser } from '../src/types/auth.types.js';
import { HttpError } from '../src/utils/httpError.js';

const VERIFIED_USER: AuthUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'real@routefinder.kr',
  name: '진짜제보자',
  avatar: null,
  userType: 'user',
  isActive: true,
};

describe('Server Services Input Whitelist & Partial Update Validation', () => {
  it('blocks javascript: protocol in avatar URL update', async () => {
    const userService = createUserService(() => ({}) as SupabaseClient);
    await expect(
      userService.updateOwnProfile(VERIFIED_USER.id, {
        avatar: 'javascript:alert(1)',
      }),
    ).rejects.toBeInstanceOf(HttpError);
  });

  it('ignores spoofed submitter fields and status on createSubmission', async () => {
    let capturedInsert: Record<string, unknown> | null = null;
    const mockClient = {
      from: () => ({
        insert: (payload: Record<string, unknown>) => {
          capturedInsert = payload;
          return {
            select: () => ({
              single: async () => ({
                data: {
                  id: '99999999-9999-4999-8999-999999999999',
                  ...payload,
                  rejection_reason: null,
                  reviewed_by: null,
                  reviewed_at: null,
                  created_at: '2026-12-01T00:00:00Z',
                  updated_at: '2026-12-01T00:00:00Z',
                },
                error: null,
              }),
            }),
          };
        },
      }),
    } as unknown as SupabaseClient;

    const submissionService = createSubmissionService(() => mockClient);
    const result = await submissionService.createSubmission(
      {
        name: '신규암벽',
        region: '강원',
        address: '강원도 어딘가',
        latitude: 37.5,
        longitude: 127.8,
        terrainType: 'natural',
        gradeMin: '5.8',
        gradeMax: '5.11a',
        submittedBy: 'spoofed-id',
        submitterName: '사칭자',
        submitterEmail: 'spoof@evil.test',
        status: 'approved',
      },
      VERIFIED_USER,
    );

    expect(capturedInsert).not.toBeNull();
    expect(capturedInsert!['submitted_by']).toBe(VERIFIED_USER.id);
    expect(capturedInsert!['submitter_name']).toBe(VERIFIED_USER.name);
    expect(capturedInsert!['submitter_email']).toBe(VERIFIED_USER.email);
    expect(capturedInsert!['status']).toBe('pending');
    expect(result.status).toBe('pending');
  });

  it('preserves omitted undefined fields during partial updateSpot', async () => {
    let capturedUpdate: Record<string, unknown> | null = null;
    const mockClient = {
      from: () => ({
        update: (payload: Record<string, unknown>) => {
          capturedUpdate = payload;
          return {
            eq: () => ({
              select: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: '44444444-4444-4444-8444-444444444444',
                    name: '기존등반지',
                    region: '서울/경기',
                    address: '기존주소',
                    latitude: 37.6,
                    longitude: 126.9,
                    terrain_type: 'natural',
                    grade_min: '5.8',
                    grade_max: '5.12a',
                    difficulty_tags: ['5.10a'],
                    description: '수정된 설명',
                    parking_info: '기존주차정보',
                    popular_score: 50,
                    source_submission_id: null,
                    created_by: null,
                    created_at: '2026-12-01T00:00:00Z',
                    updated_at: '2026-12-01T00:00:00Z',
                  },
                  error: null,
                }),
              }),
            }),
          };
        },
      }),
    } as unknown as SupabaseClient;

    const spotService = createSpotService(() => mockClient);
    await spotService.updateSpot('44444444-4444-4444-8444-444444444444', {
      description: '수정된 설명',
    });

    expect(capturedUpdate).toEqual({ description: '수정된 설명' });
    expect('name' in capturedUpdate!).toBe(false);
    expect('parking_info' in capturedUpdate!).toBe(false);
  });
});
