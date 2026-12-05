import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { toSpotResponse, type SpotResponse } from '../models/spot.model.js';
import type { ClimbingSpotDbRow, TerrainType } from '../types/database.types.js';
import { HttpError } from '../utils/httpError.js';
import {
  readEnumValue,
  readOptionalNumber,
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

export interface SpotListQuery {
  region?: string;
  terrainType?: string;
  search?: string;
  difficulty?: string;
}

export function createSpotService(
  getClient: () => SupabaseClient = getSupabaseAdmin,
) {
  const listSpots = async (query: SpotListQuery = {}): Promise<SpotResponse[]> => {
    const supabase = getClient();
    let req = supabase
      .from('climbing_spots')
      .select('*')
      .order('name', { ascending: true });

    if (query.region && query.region !== '전체') {
      req = req.eq('region', query.region);
    }
    if (query.terrainType && query.terrainType !== 'all') {
      req = req.eq('terrain_type', query.terrainType);
    }

    const { data, error } = await req;
    if (error) {
      throw new HttpError(500, '등반지 목록 조회에 실패했습니다.');
    }

    let spots = ((data as ClimbingSpotDbRow[]) ?? []).map(toSpotResponse);

    if (query.search?.trim()) {
      const q = query.search.trim().toLowerCase();
      spots = spots.filter((s) =>
        [s.name, s.region, s.address, s.description, ...s.difficultyTags]
          .join(' ')
          .toLowerCase()
          .includes(q),
      );
    }

    if (query.difficulty?.trim()) {
      const diff = query.difficulty.trim().toLowerCase();
      spots = spots.filter(
        (s) =>
          s.gradeMin.toLowerCase().includes(diff) ||
          s.gradeMax.toLowerCase().includes(diff) ||
          s.difficultyTags.some((t) => t.toLowerCase().includes(diff)),
      );
    }

    return spots;
  };

  const listPopularSpots = async (limit = 6): Promise<SpotResponse[]> => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('climbing_spots')
      .select('*')
      .order('popular_score', { ascending: false })
      .limit(limit);

    if (error) {
      throw new HttpError(500, '인기 등반지 조회에 실패했습니다.');
    }
    return ((data as ClimbingSpotDbRow[]) ?? []).map(toSpotResponse);
  };

  const getSpotById = async (id: string): Promise<SpotResponse> => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('climbing_spots')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new HttpError(500, '등반지 상세 조회에 실패했습니다.');
    }
    if (!data) {
      throw new HttpError(404, '등반지를 찾을 수 없습니다.');
    }
    return toSpotResponse(data as ClimbingSpotDbRow);
  };

  const createSpot = async (
    rawBody: unknown,
    adminUserId: string,
  ): Promise<SpotResponse> => {
    const body = requireObject(rawBody);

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
      popular_score:
        readOptionalNumber(body.popularScore, '인기도 점수', 0, 10000) ?? 0,
      created_by: adminUserId,
    };

    const supabase = getClient();
    const { data, error } = await supabase
      .from('climbing_spots')
      .insert(payload)
      .select('*')
      .single();

    if (error || !data) {
      if (error?.code === '23505') {
        throw new HttpError(409, '이미 동일한 이름의 등반지가 등록되어 있습니다.');
      }
      throw new HttpError(500, '등반지 등록에 실패했습니다.');
    }

    return toSpotResponse(data as ClimbingSpotDbRow);
  };

  const updateSpot = async (
    id: string,
    rawBody: unknown,
  ): Promise<SpotResponse> => {
    const body = requireObject(rawBody);
    const updatePayload: Record<string, unknown> = {};

    if (body.name !== undefined) {
      updatePayload.name = readRequiredString(body.name, '등반지명', 1, 80);
    }
    if (body.region !== undefined) {
      updatePayload.region = readRequiredString(body.region, '지역', 1, 30);
    }
    if (body.address !== undefined) {
      updatePayload.address = readRequiredString(body.address, '주소', 1, 200);
    }
    if (body.latitude !== undefined) {
      updatePayload.latitude = readRequiredNumber(body.latitude, '위도', -90, 90);
    }
    if (body.longitude !== undefined) {
      updatePayload.longitude = readRequiredNumber(
        body.longitude,
        '경도',
        -180,
        180,
      );
    }
    if (body.terrainType !== undefined) {
      updatePayload.terrain_type = readEnumValue(
        body.terrainType,
        TERRAIN_TYPES,
        'terrainType',
      );
    }
    if (body.gradeMin !== undefined) {
      updatePayload.grade_min = readRequiredString(
        body.gradeMin,
        '최소 난이도',
        1,
        20,
      );
    }
    if (body.gradeMax !== undefined) {
      updatePayload.grade_max = readRequiredString(
        body.gradeMax,
        '최대 난이도',
        1,
        20,
      );
    }
    if (body.difficultyTags !== undefined) {
      updatePayload.difficulty_tags = readOptionalStringArray(
        body.difficultyTags,
        '난이도 태그',
      );
    }
    if (body.description !== undefined) {
      updatePayload.description = readOptionalString(
        body.description,
        '설명',
        2000,
      );
    }
    if (body.parkingInfo !== undefined) {
      updatePayload.parking_info = readOptionalString(
        body.parkingInfo,
        '주차 정보',
        500,
      );
    }
    if (body.popularScore !== undefined) {
      updatePayload.popular_score = readOptionalNumber(
        body.popularScore,
        '인기도 점수',
        0,
        10000,
      );
    }

    if (Object.keys(updatePayload).length === 0) {
      throw new HttpError(400, '수정할 등반지 필드가 없습니다.');
    }

    const supabase = getClient();
    const { data, error } = await supabase
      .from('climbing_spots')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        throw new HttpError(409, '이미 동일한 이름의 등반지가 등록되어 있습니다.');
      }
      throw new HttpError(500, '등반지 수정에 실패했습니다.');
    }
    if (!data) {
      throw new HttpError(404, '수정할 등반지를 찾을 수 없습니다.');
    }

    return toSpotResponse(data as ClimbingSpotDbRow);
  };

  const deleteSpot = async (id: string): Promise<void> => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('climbing_spots')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new HttpError(500, '등반지 삭제에 실패했습니다.');
    }
    if (!data) {
      throw new HttpError(404, '삭제할 등반지를 찾을 수 없습니다.');
    }
  };

  return {
    listSpots,
    listPopularSpots,
    getSpotById,
    createSpot,
    updateSpot,
    deleteSpot,
  };
}
