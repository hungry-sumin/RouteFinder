import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../config/supabase.js';
import {
  toGroupResponse,
  toMessageResponse,
  type GroupResponse,
  type MessageResponse,
} from '../models/community.model.js';
import type { AuthUser } from '../types/auth.types.js';
import type { GroupDbRow, MessageDbRow } from '../types/database.types.js';
import { HttpError } from '../utils/httpError.js';
import {
  readOptionalNumber,
  readOptionalString,
  readRequiredString,
  readUuid,
  requireObject,
} from '../utils/input.js';

export function createGroupService(
  getClient: () => SupabaseClient = getSupabaseAdmin,
) {
  const listGroups = async (): Promise<GroupResponse[]> => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('groups')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new HttpError(500, '그룹 목록 조회에 실패했습니다.');
    }
    return ((data as GroupDbRow[]) ?? []).map(toGroupResponse);
  };

  const createGroup = async (
    rawBody: unknown,
    auth: AuthUser,
  ): Promise<GroupResponse> => {
    const body = requireObject(rawBody);
    const title = readRequiredString(body.title, '그룹 제목', 1, 100);
    const description = readOptionalString(body.description, '설명', 1000) ?? '';
    const spotId =
      body.spotId !== undefined && body.spotId !== null && body.spotId !== ''
        ? readUuid(body.spotId, 'spotId')
        : null;
    const scheduledAt =
      readOptionalString(body.scheduledAt, '일정', 64) ?? null;
    const maxMembers =
      readOptionalNumber(body.maxMembers, '최대 인원', 2, 30) ?? 6;
    const difficultyLevel =
      readOptionalString(body.difficultyLevel, '난이도', 40) ?? '초급~중급';

    const supabase = getClient();
    const { data, error } = await supabase
      .from('groups')
      .insert({
        title,
        description,
        spot_id: spotId,
        scheduled_at: scheduledAt,
        max_members: maxMembers,
        difficulty_level: difficultyLevel,
        created_by: auth.id,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new HttpError(500, '그룹 생성에 실패했습니다.');
    }
    return toGroupResponse(data as GroupDbRow);
  };

  const joinGroup = async (groupId: string, userId: string): Promise<void> => {
    const supabase = getClient();
    const { data: group } = await supabase
      .from('groups')
      .select('id')
      .eq('id', groupId)
      .maybeSingle();

    if (!group) {
      throw new HttpError(404, '존재하지 않는 그룹입니다.');
    }

    const { error } = await supabase.from('group_members').upsert(
      {
        group_id: groupId,
        user_id: userId,
        role: 'member',
      },
      { onConflict: 'group_id,user_id' },
    );

    if (error) {
      throw new HttpError(500, '그룹 가입에 실패했습니다.');
    }
  };

  const leaveGroup = async (groupId: string, userId: string): Promise<void> => {
    const supabase = getClient();
    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('group_id', groupId)
      .eq('user_id', userId);

    if (error) {
      throw new HttpError(500, '그룹 탈퇴에 실패했습니다.');
    }
  };

  const ensureGroupMember = async (
    supabase: SupabaseClient,
    groupId: string,
    userId: string,
  ): Promise<void> => {
    const { data: membership, error } = await supabase
      .from('group_members')
      .select('id')
      .eq('group_id', groupId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !membership) {
      throw new HttpError(403, '해당 그룹의 멤버만 접근할 수 있습니다.');
    }
  };

  const listMessages = async (
    groupId: string,
    userId: string,
  ): Promise<MessageResponse[]> => {
    const supabase = getClient();
    await ensureGroupMember(supabase, groupId, userId);

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: true })
      .limit(100);

    if (error) {
      throw new HttpError(500, '메시지 조회에 실패했습니다.');
    }
    return ((data as MessageDbRow[]) ?? []).map(toMessageResponse);
  };

  const sendMessage = async (
    groupId: string,
    rawBody: unknown,
    auth: AuthUser,
  ): Promise<MessageResponse> => {
    const body = requireObject(rawBody);
    const content = readRequiredString(body.content, '메시지', 1, 2000);
    const taggedSpotIds = Array.isArray(body.taggedSpotIds)
      ? body.taggedSpotIds.map((id) => readUuid(id, 'taggedSpotId'))
      : [];

    const supabase = getClient();
    await ensureGroupMember(supabase, groupId, auth.id);

    const { data, error } = await supabase
      .from('messages')
      .insert({
        group_id: groupId,
        sender_id: auth.id,
        sender_name: auth.name,
        content,
        tagged_spot_ids: taggedSpotIds,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new HttpError(500, '메시지 전송에 실패했습니다.');
    }
    return toMessageResponse(data as MessageDbRow);
  };

  return {
    listGroups,
    createGroup,
    joinGroup,
    leaveGroup,
    listMessages,
    sendMessage,
  };
}
