import type { Request, Response } from 'express';
import { createUserService } from '../services/user.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createAuthController(
  userService = createUserService(),
) {
  const me = asyncHandler(async (req: Request, res: Response) => {
    const profile = await userService.getCurrentProfile(req.auth!.id);
    res.json({ success: true, data: profile });
  });

  return { me };
}
