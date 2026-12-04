import type { ApiSuccessResponse, AppUser, UserType } from '../types';
import { authApi } from './http';

export async function fetchMe(): Promise<AppUser> {
  const { data } = await authApi.get<ApiSuccessResponse<AppUser>>('/api/auth/me');
  return data.data;
}

export async function updateMyProfile(payload: {
  name?: string;
  avatar?: string | null;
}): Promise<AppUser> {
  const { data } = await authApi.put<ApiSuccessResponse<AppUser>>(
    '/api/users/profile',
    payload,
  );
  return data.data;
}

export async function deactivateMyAccount(): Promise<AppUser> {
  const { data } = await authApi.delete<ApiSuccessResponse<AppUser>>(
    '/api/users/account',
  );
  return data.data;
}

export async function fetchAllUsers(): Promise<AppUser[]> {
  const { data } = await authApi.get<ApiSuccessResponse<AppUser[]>>(
    '/api/users/all',
  );
  return data.data;
}

export async function updateUserType(
  userId: string,
  userType: UserType,
): Promise<AppUser> {
  const { data } = await authApi.put<ApiSuccessResponse<AppUser>>(
    `/api/users/${userId}/type`,
    { userType },
  );
  return data.data;
}
