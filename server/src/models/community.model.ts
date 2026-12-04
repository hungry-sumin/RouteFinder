import type {
  ClimbingLogDbRow,
  GroupDbRow,
  MessageDbRow,
} from '../types/database.types.js';

export interface GroupResponse {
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

export interface MessageResponse {
  id: string;
  groupId: string;
  senderId: string;
  senderName: string;
  content: string;
  taggedSpotIds: string[];
  createdAt: string;
}

export interface ClimbingLogResponse {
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

export function toGroupResponse(row: GroupDbRow): GroupResponse {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    spotId: row.spot_id,
    scheduledAt: row.scheduled_at,
    maxMembers: row.max_members,
    difficultyLevel: row.difficulty_level,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toMessageResponse(row: MessageDbRow): MessageResponse {
  return {
    id: row.id,
    groupId: row.group_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    content: row.content,
    taggedSpotIds: row.tagged_spot_ids ?? [],
    createdAt: row.created_at,
  };
}

export function toClimbingLogResponse(
  row: ClimbingLogDbRow,
): ClimbingLogResponse {
  return {
    id: row.id,
    userId: row.user_id,
    spotId: row.spot_id,
    spotName: row.spot_name,
    routeName: row.route_name,
    grade: row.grade,
    climbedAt: row.climbed_at,
    memo: row.memo,
    photoUrl: row.photo_url,
    isCompleted: row.is_completed,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
