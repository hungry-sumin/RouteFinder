import type { NextFunction, Request, Response } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from '../config/supabase.js';
import type { ProfileDbRow } from '../types/database.types.js';
import { HttpError } from '../utils/httpError.js';

export function createAuthMiddleware(
  getClient: () => SupabaseClient = getSupabaseAdmin,
) {
  const isAuthenticated = async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new HttpError(401, '인증 토큰이 필요합니다.');
      }

      const token = authHeader.slice('Bearer '.length).trim();
      if (!token) {
        throw new HttpError(401, '유효한 인증 토큰이 아닙니다.');
      }

      const supabase = getClient();
      const { data: userData, error: authError } =
        await supabase.auth.getUser(token);

      if (authError || !userData?.user) {
        throw new HttpError(401, '인증 세션이 만료되었거나 유효하지 않습니다.');
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userData.user.id)
        .maybeSingle();

      if (profileError || !profile) {
        throw new HttpError(401, '사용자 프로필을 확인할 수 없습니다.');
      }

      const typedProfile = profile as ProfileDbRow;
      if (!typedProfile.is_active) {
        throw new HttpError(403, '비활성화된 계정입니다.');
      }

      req.auth = {
        id: typedProfile.id,
        email: typedProfile.email || userData.user.email || '',
        name: typedProfile.name,
        avatar: typedProfile.avatar,
        userType: typedProfile.user_type,
        isActive: typedProfile.is_active,
      };

      next();
    } catch (err) {
      next(err);
    }
  };

  const requireAdmin = (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): void => {
    if (!req.auth) {
      next(new HttpError(401, '인증이 필요합니다.'));
      return;
    }
    if (req.auth.userType !== 'admin') {
      next(new HttpError(403, '관리자 권한이 필요합니다.'));
      return;
    }
    next();
  };

  return { isAuthenticated, requireAdmin };
}

const defaultAuth = createAuthMiddleware();
export const isAuthenticated = defaultAuth.isAuthenticated;
export const requireAdmin = defaultAuth.requireAdmin;
