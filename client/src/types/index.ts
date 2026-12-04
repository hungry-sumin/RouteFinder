export type UserType = 'user' | 'admin';
export type TerrainType = 'natural' | 'indoor_bouldering' | 'lead' | 'mixed';
export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

export interface AppUser {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  userType: UserType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ClimbingSpot {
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

export interface SpotSubmission {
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

export interface ClimbingGroup {
  id: string;
  title: string;
  description: string;
  spotId: string | null;
  scheduledAt: string | null;
  maxMembers: number;
  difficultyLevel: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  groupId: string;
  senderId: string;
  senderName: string;
  content: string;
  taggedSpotIds: string[];
  createdAt: string;
}

export interface ClimbingLog {
  id: string;
  userId: string;
  spotId: string | null;
  spotName: string;
  routeName: string;
  grade: string;
  climbedAt: string;
  memo: string;
  photoUrl: string | null;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SpotFilterState {
  searchQuery: string;
  region: string;
  terrainType: TerrainType | 'all';
  difficultyKeyword: string;
}

export interface TextSegment {
  type: 'text' | 'tag';
  value: string;
  spotName?: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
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
