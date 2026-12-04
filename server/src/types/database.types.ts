export type UserType = 'user' | 'admin';
export type TerrainType = 'natural' | 'indoor_bouldering' | 'lead' | 'mixed';
export type SubmissionStatus = 'pending' | 'approved' | 'rejected';
export type GroupRole = 'leader' | 'member';

export interface ProfileDbRow {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  user_type: UserType;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ClimbingSpotDbRow {
  id: string;
  name: string;
  region: string;
  address: string;
  latitude: number;
  longitude: number;
  terrain_type: TerrainType;
  grade_min: string;
  grade_max: string;
  difficulty_tags: string[];
  description: string;
  parking_info: string;
  popular_score: number;
  source_submission_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SpotSubmissionDbRow {
  id: string;
  name: string;
  region: string;
  address: string;
  latitude: number;
  longitude: number;
  terrain_type: TerrainType;
  grade_min: string;
  grade_max: string;
  difficulty_tags: string[];
  description: string;
  parking_info: string;
  status: SubmissionStatus;
  rejection_reason: string | null;
  submitted_by: string;
  submitter_name: string;
  submitter_email: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GroupDbRow {
  id: string;
  title: string;
  description: string;
  spot_id: string | null;
  scheduled_at: string | null;
  max_members: number;
  difficulty_level: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface GroupMemberDbRow {
  id: string;
  group_id: string;
  user_id: string;
  role: GroupRole;
  joined_at: string;
}

export interface MessageDbRow {
  id: string;
  group_id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  tagged_spot_ids: string[];
  created_at: string;
}

export interface ClimbingLogDbRow {
  id: string;
  user_id: string;
  spot_id: string | null;
  spot_name: string;
  route_name: string;
  grade: string;
  climbed_at: string;
  memo: string;
  photo_url: string | null;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}
