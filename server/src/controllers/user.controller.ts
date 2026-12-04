import type { Request, Response } from 'express';
import { createUserService } from '../services/user.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { readUuid } from '../utils/input.js';

export function createUserController(
  userService = createUserService(),
) {
  const updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const updated = await userService.updateOwnProfile(req.auth!.id, req.body);
    res.json({ success: true, data: updated });
  });

  const deactivateAccount = asyncHandler(async (req: Request, res: Response) => {
    const updated = await userService.deactivateAccount(req.auth!.id);
    res.json({ success: true, data: updated });
  });

  const listAll = asyncHandler(async (_req: Request, res: Response) => {
    const users = await userService.listActiveUsers();
    res.json({ success: true, data: users });
  });

  const changeUserType = asyncHandler(async (req: Request, res: Response) => {
    const userId = readUuid(req.params.userId, 'userId');
    const updated = await userService.changeUserType(userId, req.body);
    res.json({ success: true, data: updated });
  });

  return {
    updateProfile,
    deactivateAccount,
    listAll,
    changeUserType,
  };
}
