import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../config/supabase.js';
import {
  toClimbingLogResponse,
  type ClimbingLogResponse,
} from '../models/community.model.js';
import type { ClimbingLogDbRow } from '../types/database.types.js';
import { HttpError } from '../utils/httpError.js';
import {
  readOptionalNullableHttpsUrl,
  readOptionalString,
  readRequiredString,
  readUuid,
  requireObject,
} from '../utils/input.js';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function readValidDateString(value: unknown): string {
  const str = readRequiredString(value, '등반 일자', 10, 10);
  if (!ISO_DATE_REGEX.test(str) || Number.isNaN(Date.parse(str))) {
    throw new HttpError(400, '등반 일자는 YYYY-MM-DD 형식이어야 합니다.');
  }
  return str;
}

export function createLogService(
  getClient: () => SupabaseClient = getSupabaseAdmin,
) {
  const listMyLogs = async (userId: string): Promise<ClimbingLogResponse[]> => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('climbing_logs')
      .select('*')
      .eq('user_id', userId)
      .order('climbed_at', { ascending: false });

    if (error) {
      throw new HttpError(500, '등반 기록 조회에 실패했습니다.');
    }
    return ((data as ClimbingLogDbRow[]) ?? []).map(toClimbingLogResponse);
  };

  const getLogById = async (
    logId: string,
    userId: string,
  ): Promise<ClimbingLogResponse> => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('climbing_logs')
      .select('*')
      .eq('id', logId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      throw new HttpError(500, '등반 기록 상세 조회에 실패했습니다.');
    }
    if (!data) {
      throw new HttpError(404, '등반 기록을 찾을 수 없습니다.');
    }
    return toClimbingLogResponse(data as ClimbingLogDbRow);
  };

  const createLog = async (
    rawBody: unknown,
    userId: string,
  ): Promise<ClimbingLogResponse> => {
    const body = requireObject(rawBody);
    const spotId =
      body.spotId !== undefined && body.spotId !== null && body.spotId !== ''
        ? readUuid(body.spotId, 'spotId')
        : null;
    const spotName = readRequiredString(body.spotName, '등반지명', 1, 80);
    const routeName = readRequiredString(body.routeName, '루트명', 1, 80);
    const grade = readRequiredString(body.grade, '난이도', 1, 30);
    const climbedAt =
      body.climbedAt !== undefined
        ? readValidDateString(body.climbedAt)
        : new Date().toISOString().slice(0, 10);
    const memo = readOptionalString(body.memo, '메모', 1000) ?? '';
    const photoUrl =
      readOptionalNullableHttpsUrl(body.photoUrl, '인증 이미지 URL') ?? null;
    const isCompleted =
      typeof body.isCompleted === 'boolean' ? body.isCompleted : true;

    const supabase = getClient();
    const { data, error } = await supabase
      .from('climbing_logs')
      .insert({
        user_id: userId,
        spot_id: spotId,
        spot_name: spotName,
        route_name: routeName,
        grade,
        climbed_at: climbedAt,
        memo,
        photo_url: photoUrl,
        is_completed: isCompleted,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new HttpError(500, '등반 기록 저장에 실패했습니다.');
    }
    return toClimbingLogResponse(data as ClimbingLogDbRow);
  };

  const updateLog = async (
    logId: string,
    rawBody: unknown,
    userId: string,
  ): Promise<ClimbingLogResponse> => {
    const body = requireObject(rawBody);
    const updatePayload: Record<string, unknown> = {};

    if (body.spotName !== undefined) {
      updatePayload.spot_name = readRequiredString(
        body.spotName,
        '등반지명',
        1,
        80,
      );
    }
    if (body.routeName !== undefined) {
      updatePayload.route_name = readRequiredString(
        body.routeName,
        '루트명',
        1,
        80,
      );
    }
    if (body.grade !== undefined) {
      updatePayload.grade = readRequiredString(body.grade, '난이도', 1, 30);
    }
    if (body.climbedAt !== undefined) {
      updatePayload.climbed_at = readValidDateString(body.climbedAt);
    }
    if (body.memo !== undefined) {
      updatePayload.memo = readOptionalString(body.memo, '메모', 1000);
    }
    if (body.photoUrl !== undefined) {
      updatePayload.photo_url = readOptionalNullableHttpsUrl(
        body.photoUrl,
        '인증 이미지 URL',
      );
    }
    if (body.isCompleted !== undefined) {
      if (typeof body.isCompleted !== 'boolean') {
        throw new HttpError(400, 'isCompleted는 불리언 값이어야 합니다.');
      }
      updatePayload.is_completed = body.isCompleted;
    }

    if (Object.keys(updatePayload).length === 0) {
      throw new HttpError(400, '수정할 기록 필드가 없습니다.');
    }

    const supabase = getClient();
    const { data, error } = await supabase
      .from('climbing_logs')
      .update(updatePayload)
      .eq('id', logId)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new HttpError(500, '등반 기록 수정에 실패했습니다.');
    }
    if (!data) {
      throw new HttpError(404, '수정할 등반 기록을 찾을 수 없습니다.');
    }
    return toClimbingLogResponse(data as ClimbingLogDbRow);
  };

  const deleteLog = async (logId: string, userId: string): Promise<void> => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('climbing_logs')
      .delete()
      .eq('id', logId)
      .eq('user_id', userId)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new HttpError(500, '등반 기록 삭제에 실패했습니다.');
    }
    if (!data) {
      throw new HttpError(404, '삭제할 등반 기록을 찾을 수 없습니다.');
    }
  };

  return {
    listMyLogs,
    getLogById,
    createLog,
    updateLog,
    deleteLog,
  };
}
