import type { ProfileDbRow } from '../types/database.types.js';

export interface UserResponse {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  userType: 'user' | 'admin';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function toUserResponse(row: ProfileDbRow): UserResponse {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatar: row.avatar,
    userType: row.user_type,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
