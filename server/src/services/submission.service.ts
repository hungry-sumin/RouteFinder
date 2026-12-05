import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { toSpotResponse, type SpotResponse } from '../models/spot.model.js';
import {
  toSubmissionResponse,
  type SubmissionResponse,
} from '../models/submission.model.js';
import type { AuthUser } from '../types/auth.types.js';
import type {
  ClimbingSpotDbRow,
  SpotSubmissionDbRow,
  SubmissionStatus,
  TerrainType,
} from '../types/database.types.js';
import { HttpError } from '../utils/httpError.js';
import {
  readEnumValue,
  readOptionalString,
  readOptionalStringArray,
  readRequiredNumber,
  readRequiredString,
  requireObject,
} from '../utils/input.js';

const TERRAIN_TYPES: readonly TerrainType[] = [
  'natural',
  'indoor_bouldering',
  'lead',
  'mixed',
];

const SUBMISSION_STATUSES: readonly SubmissionStatus[] = [
  'pending',
  'approved',
  'rejected',
];

export function createSubmissionService(
  getClient: () => SupabaseClient = getSupabaseAdmin,
) {
  const createSubmission = async (
    rawBody: unknown,
    auth: AuthUser,
  ): Promise<SubmissionResponse> => {
    const body = requireObject(rawBody);

    // Always force submitter identity & pending status from verified req.auth
    const payload = {
      name: readRequiredString(body.name, '등반지명', 1, 80),
      region: readRequiredString(body.region, '지역', 1, 30),
      address: readRequiredString(body.address, '주소', 1, 200),
      latitude: readRequiredNumber(body.latitude, '위도', -90, 90),
      longitude: readRequiredNumber(body.longitude, '경도', -180, 180),
      terrain_type: readEnumValue(body.terrainType, TERRAIN_TYPES, 'terrainType'),
      grade_min: readRequiredString(body.gradeMin, '최소 난이도', 1, 20),
      grade_max: readRequiredString(body.gradeMax, '최대 난이도', 1, 20),
      difficulty_tags:
        readOptionalStringArray(body.difficultyTags, '난이도 태그') ?? [],
      description: readOptionalString(body.description, '설명', 2000) ?? '',
      parking_info:
        readOptionalString(body.parkingInfo, '주차 정보', 500) ?? '',
      status: 'pending' as const,
      submitted_by: auth.id,
      submitter_name: auth.name,
      submitter_email: auth.email,
    };

    const supabase = getClient();
    const { data, error } = await supabase
      .from('spot_submissions')
      .insert(payload)
      .select('*')
      .single();

    if (error || !data) {
      throw new HttpError(500, '등반지 제보 등록에 실패했습니다.');
    }

    return toSubmissionResponse(data as SpotSubmissionDbRow);
  };

  const listSubmissions = async (
    statusFilter?: string,
  ): Promise<SubmissionResponse[]> => {
    const supabase = getClient();
    let req = supabase
      .from('spot_submissions')
      .select('*')
      .order('created_at', { ascending: false });

    if (statusFilter && statusFilter !== 'all') {
      const validStatus = readEnumValue(
        statusFilter,
        SUBMISSION_STATUSES,
        'status',
      );
      req = req.eq('status', validStatus);
    }

    const { data, error } = await req;
    if (error) {
      throw new HttpError(500, '제보 목록 조회에 실패했습니다.');
    }

    return ((data as SpotSubmissionDbRow[]) ?? []).map(toSubmissionResponse);
  };

  const approveSubmission = async (
    submissionId: string,
    reviewerId: string,
  ): Promise<SpotResponse> => {
    const supabase = getClient();
    const { data, error } = await supabase.rpc('approve_climbing_spot', {
      p_submission_id: submissionId,
      p_reviewer_id: reviewerId,
    });

    if (error) {
      if (error.message.includes('SUBMISSION_NOT_FOUND')) {
        throw new HttpError(404, '제보를 찾을 수 없습니다.');
      }
      if (error.message.includes('SUBMISSION_ALREADY_REJECTED')) {
        throw new HttpError(409, '이미 거절된 제보는 승인할 수 없습니다.');
      }
      if (error.code === '23505') {
        throw new HttpError(409, '동일한 이름의 등반지가 이미 존재합니다.');
      }
      throw new HttpError(500, '제보 승인 처리에 실패했습니다.');
    }

    return toSpotResponse(data as ClimbingSpotDbRow);
  };

  const rejectSubmission = async (
    submissionId: string,
    rawBody: unknown,
    reviewerId: string,
  ): Promise<SubmissionResponse> => {
    const body = requireObject(rawBody);
    const status = readEnumValue(body.status, ['rejected'] as const, 'status');
    const rejectionReason =
      readOptionalString(body.rejectionReason, '거절 사유', 500) ?? null;

    const supabase = getClient();
    const { data, error } = await supabase
      .from('spot_submissions')
      .update({
        status,
        rejection_reason: rejectionReason,
        reviewed_by: reviewerId,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', submissionId)
      .eq('status', 'pending')
      .select('*')
      .maybeSingle();

    if (error) {
      throw new HttpError(500, '제보 거절 처리에 실패했습니다.');
    }
    if (!data) {
      throw new HttpError(404, '대기 중인 제보를 찾을 수 없습니다.');
    }

    return toSubmissionResponse(data as SpotSubmissionDbRow);
  };

  const deleteSubmission = async (submissionId: string): Promise<void> => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('spot_submissions')
      .delete()
      .eq('id', submissionId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new HttpError(500, '제보 삭제에 실패했습니다.');
    }
    if (!data) {
      throw new HttpError(404, '삭제할 제보를 찾을 수 없습니다.');
    }
  };

  return {
    createSubmission,
    listSubmissions,
    approveSubmission,
    rejectSubmission,
    deleteSubmission,
  };
}
