import type {
  SpotSubmissionDbRow,
  SubmissionStatus,
  TerrainType,
} from '../types/database.types.js';

export interface SubmissionResponse {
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
  status: SubmissionStatus;
  rejectionReason: string | null;
  submittedBy: string;
  submitterName: string;
  submitterEmail: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function toSubmissionResponse(
  row: SpotSubmissionDbRow,
): SubmissionResponse {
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
    status: row.status,
    rejectionReason: row.rejection_reason,
    submittedBy: row.submitted_by,
    submitterName: row.submitter_name,
    submitterEmail: row.submitter_email,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
