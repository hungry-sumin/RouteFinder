export type TerrainType = 'natural' | 'indoor_bouldering' | 'lead' | 'mixed';

export type GroupRole = 'leader' | 'member';

export interface ProfileRow {
  id: string;
  nickname: string;
  avatar_url: string | null;
  home_region: string | null;
  preferred_grade: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClimbingSpotRow {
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
  parking_info: string | null;
  created_at: string;
}

export interface GroupRow {
  id: string;
  title: string;
  description: string;
  spot_id: string | null;
  scheduled_at: string | null;
  max_members: number;
  difficulty_level: string;
  created_by: string;
  created_at: string;
}

export interface GroupMemberRow {
  id: string;
  group_id: string;
  user_id: string;
  role: GroupRole;
  joined_at: string;
}

export interface MessageRow {
  id: string;
  group_id: string;
  sender_id: string;
  content: string;
  tagged_spot_ids: string[];
  created_at: string;
}

export interface ClimbingLogRow {
  id: string;
  user_id: string;
  spot_id: string | null;
  spot_name: string;
  route_name: string;
  grade: string;
  climbed_at: string;
  memo: string | null;
  photo_url: string | null;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}
