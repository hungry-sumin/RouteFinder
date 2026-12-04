import type { UserType } from './database.types.js';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  userType: UserType;
  isActive: boolean;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthUser;
    }
  }
}
