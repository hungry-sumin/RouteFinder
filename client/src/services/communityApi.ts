import { supabase } from '../config/supabase';
import type {
  ApiSuccessResponse,
  ChatMessage,
  ClimbingGroup,
  ClimbingLog,
} from '../types';
import { authApi } from './http';

export async function fetchGroups(): Promise<ClimbingGroup[]> {
  const { data } =
    await authApi.get<ApiSuccessResponse<ClimbingGroup[]>>('/api/groups');
  return data.data;
}

export async function fetchGroupById(groupId: string): Promise<ClimbingGroup> {
  const { data } = await authApi.get<ApiSuccessResponse<ClimbingGroup>>(
    `/api/groups/${groupId}`,
  );
  return data.data;
}

export async function createGroup(payload: {
  title: string;
  description?: string;
  spotId?: string | null;
  difficultyLevel?: string;
  maxMembers?: number;
}): Promise<ClimbingGroup> {
  const { data } = await authApi.post<ApiSuccessResponse<ClimbingGroup>>(
    '/api/groups',
    payload,
  );
  return data.data;
}

export async function updateGroup(
  groupId: string,
  payload: {
    title?: string;
    description?: string;
    spotId?: string | null;
    difficultyLevel?: string;
    maxMembers?: number;
  },
): Promise<ClimbingGroup> {
  const { data } = await authApi.put<ApiSuccessResponse<ClimbingGroup>>(
    `/api/groups/${groupId}`,
    payload,
  );
  return data.data;
}

export async function deleteGroup(groupId: string): Promise<void> {
  await authApi.delete(`/api/groups/${groupId}`);
}

export async function joinGroup(groupId: string): Promise<void> {
  await authApi.post(`/api/groups/${groupId}/join`);
}

export async function leaveGroup(groupId: string): Promise<void> {
  await authApi.delete(`/api/groups/${groupId}/leave`);
}

export async function fetchMyJoinedGroupIds(userId: string): Promise<string[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('user_id', userId);
  if (error || !data) return [];
  return data.map((row) => row.group_id as string);
}

export async function fetchGroupMessages(
  groupId: string,
): Promise<ChatMessage[]> {
  const { data } = await authApi.get<ApiSuccessResponse<ChatMessage[]>>(
    `/api/groups/${groupId}/messages`,
  );
  return data.data;
}

export async function sendGroupMessage(
  groupId: string,
  content: string,
  taggedSpotIds: string[],
): Promise<ChatMessage> {
  const { data } = await authApi.post<ApiSuccessResponse<ChatMessage>>(
    `/api/groups/${groupId}/messages`,
    { content, taggedSpotIds },
  );
  return data.data;
}

export async function fetchMyLogs(): Promise<ClimbingLog[]> {
  const { data } =
    await authApi.get<ApiSuccessResponse<ClimbingLog[]>>('/api/logs');
  return data.data;
}

export async function createLog(payload: {
  spotName: string;
  spotId?: string | null;
  routeName: string;
  grade: string;
  climbedAt: string;
  memo?: string;
  photoUrl?: string | null;
  isCompleted?: boolean;
}): Promise<ClimbingLog> {
  const { data } = await authApi.post<ApiSuccessResponse<ClimbingLog>>(
    '/api/logs',
    payload,
  );
  return data.data;
}

export async function updateLog(
  logId: string,
  payload: {
    spotName?: string;
    routeName?: string;
    grade?: string;
    climbedAt?: string;
    memo?: string;
    photoUrl?: string | null;
    isCompleted?: boolean;
  },
): Promise<ClimbingLog> {
  const { data } = await authApi.put<ApiSuccessResponse<ClimbingLog>>(
    `/api/logs/${logId}`,
    payload,
  );
  return data.data;
}

export async function deleteLog(logId: string): Promise<void> {
  await authApi.delete(`/api/logs/${logId}`);
}
