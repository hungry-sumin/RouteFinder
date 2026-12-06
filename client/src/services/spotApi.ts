import type { ApiSuccessResponse, ClimbingSpot, TerrainType } from '../types';
import { authApi, publicApi } from './http';

export interface CreateSpotPayload {
  name: string;
  region: string;
  address: string;
  latitude: number;
  longitude: number;
  terrainType: TerrainType;
  terrain?: string;
  gradeMin: string;
  gradeMax: string;
  difficultyTags?: string[];
  description?: string;
  parkingInfo?: string;
}

export async function fetchSpots(params?: {
  region?: string;
  terrainType?: string;
  search?: string;
  difficulty?: string;
}): Promise<ClimbingSpot[]> {
  const { data } = await publicApi.get<ApiSuccessResponse<ClimbingSpot[]>>(
    '/api/spots',
    { params },
  );
  return data.data;
}

export async function fetchPopularSpots(): Promise<ClimbingSpot[]> {
  const { data } = await publicApi.get<ApiSuccessResponse<ClimbingSpot[]>>(
    '/api/spots/popular',
  );
  return data.data;
}

export async function fetchSpotById(id: string): Promise<ClimbingSpot> {
  const { data } = await publicApi.get<ApiSuccessResponse<ClimbingSpot>>(
    `/api/spots/${id}`,
  );
  return data.data;
}

export async function createSpot(
  payload: CreateSpotPayload,
): Promise<ClimbingSpot> {
  const { data } = await authApi.post<ApiSuccessResponse<ClimbingSpot>>(
    '/api/spots',
    payload,
  );
  return data.data;
}

export async function updateSpot(
  id: string,
  payload: Partial<CreateSpotPayload>,
): Promise<ClimbingSpot> {
  const { data } = await authApi.put<ApiSuccessResponse<ClimbingSpot>>(
    `/api/spots/${id}`,
    payload,
  );
  return data.data;
}

export async function deleteSpot(id: string): Promise<void> {
  await authApi.delete(`/api/spots/${id}`);
}
