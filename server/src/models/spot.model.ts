import type { ClimbingSpotDbRow, TerrainType } from '../types/database.types.js';

export interface SpotResponse {
  id: string;
  name: string;
  region: string;
  address: string;
  latitude: number;
  longitude: number;
  terrainType: TerrainType;
  gradeMin: string;
  gradeMax: string;
  difficultyTags: string[];
  description: string;
  parkingInfo: string;
  popularScore: number;
  sourceSubmissionId: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export function toSpotResponse(row: ClimbingSpotDbRow): SpotResponse {
  return {
    id: row.id,
    name: row.name,
    region: row.region,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    terrainType: row.terrain_type,
    gradeMin: row.grade_min,
    gradeMax: row.grade_max,
    difficultyTags: row.difficulty_tags ?? [],
    description: row.description,
    parkingInfo: row.parking_info,
    popularScore: row.popular_score,
    sourceSubmissionId: row.source_submission_id,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
