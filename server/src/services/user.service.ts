import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../config/supabase.js';
import { toUserResponse, type UserResponse } from '../models/profile.model.js';
import type { ProfileDbRow, UserType } from '../types/database.types.js';
import { HttpError } from '../utils/httpError.js';
import {
  readEnumValue,
  readOptionalNullableHttpsUrl,
  readOptionalString,
  requireObject,
} from '../utils/input.js';

export function createUserService(
  getClient: () => SupabaseClient = getSupabaseAdmin,
) {
  const getCurrentProfile = async (userId: string): Promise<UserResponse> => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      throw new HttpError(404, '사용자를 찾을 수 없습니다.');
    }
    return toUserResponse(data as ProfileDbRow);
  };

  const updateOwnProfile = async (
    userId: string,
    rawBody: unknown,
  ): Promise<UserResponse> => {
    const body = requireObject(rawBody);
    const name = readOptionalString(body.name, '이름', 50);
    const avatar = readOptionalNullableHttpsUrl(body.avatar, '아바타 URL');

    const updatePayload: Partial<Pick<ProfileDbRow, 'name' | 'avatar'>> = {};
    if (name !== undefined) {
      if (name.length === 0) {
        throw new HttpError(400, '이름은 비어 있을 수 없습니다.');
      }
      updatePayload.name = name;
    }
    if (avatar !== undefined) {
      updatePayload.avatar = avatar;
    }

    if (Object.keys(updatePayload).length === 0) {
      throw new HttpError(400, '수정할 프로필 필드가 없습니다.');
    }

    const supabase = getClient();
    const { data, error } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', userId)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new HttpError(500, '프로필 수정에 실패했습니다.');
    }
    if (!data) {
      throw new HttpError(404, '사용자를 찾을 수 없습니다.');
    }
    return toUserResponse(data as ProfileDbRow);
  };

  const deactivateAccount = async (userId: string): Promise<UserResponse> => {
    const supabase = getClient();
    const { data, error } = await supabase.rpc('deactivate_account', {
      p_user_id: userId,
    });

    if (error) {
      if (error.message.includes('LAST_ADMIN')) {
        throw new HttpError(
          409,
          '마지막 활성 관리자의 계정은 비활성화할 수 없습니다.',
        );
      }
      if (error.message.includes('USER_NOT_FOUND')) {
        throw new HttpError(404, '사용자를 찾을 수 없습니다.');
      }
      throw new HttpError(500, '계정 비활성화 처리에 실패했습니다.');
    }

    return toUserResponse(data as ProfileDbRow);
  };

  const listActiveUsers = async (): Promise<UserResponse[]> => {
    const supabase = getClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      throw new HttpError(500, '사용자 목록 조회에 실패했습니다.');
    }
    return ((data as ProfileDbRow[]) ?? []).map(toUserResponse);
  };

  const changeUserType = async (
    targetUserId: string,
    rawBody: unknown,
  ): Promise<UserResponse> => {
    const body = requireObject(rawBody);
    const userType = readEnumValue<UserType>(
      body.userType,
      ['user', 'admin'],
      'userType',
    );

    const supabase = getClient();
    const { data, error } = await supabase.rpc('set_user_type', {
      p_target_user_id: targetUserId,
      p_new_user_type: userType,
    });

    if (error) {
      if (error.message.includes('LAST_ADMIN')) {
        throw new HttpError(
          409,
          '마지막 활성 관리자의 권한은 해제할 수 없습니다.',
        );
      }
      if (error.message.includes('USER_NOT_FOUND')) {
        throw new HttpError(404, '대상 사용자를 찾을 수 없습니다.');
      }
      throw new HttpError(500, '사용자 권한 변경에 실패했습니다.');
    }

    return toUserResponse(data as ProfileDbRow);
  };

  return {
    getCurrentProfile,
    updateOwnProfile,
    deactivateAccount,
    listActiveUsers,
    changeUserType,
  };
}
