import type {
  ClimbingLogRow,
  ClimbingSpotRow,
  GroupMemberRow,
  GroupRow,
  MessageRow,
  ProfileRow,
  TerrainType,
} from './database';

export type {
  ClimbingLogRow,
  ClimbingSpotRow,
  GroupMemberRow,
  GroupRow,
  MessageRow,
  ProfileRow,
  TerrainType,
};

export interface SpotFilterState {
  searchQuery: string;
  region: string;
  terrainType: TerrainType | 'all';
  difficultyKeyword: string;
}

export interface GroupWithDetails extends GroupRow {
  spot?: ClimbingSpotRow | null;
  member_count?: number;
}

export interface ChatMessageWithSender extends MessageRow {
  sender?: Pick<ProfileRow, 'id' | 'nickname' | 'avatar_url'> | null;
}

export interface TextSegment {
  type: 'text' | 'tag';
  value: string;
  spotName?: string;
}

export const TERRAIN_LABELS: Record<TerrainType, string> = {
  natural: '자연암벽',
  indoor_bouldering: '실내볼더링',
  lead: '리드',
  mixed: '복합(리드+볼더링)',
};

export const REGION_OPTIONS = [
  '전체',
  '서울/경기',
  '강원',
  '전라',
  '경상',
  '충청',
  '제주',
] as const;
