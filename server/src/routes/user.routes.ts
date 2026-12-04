import { Router, type RequestHandler } from 'express';
import { createUserController } from '../controllers/user.controller.js';

export function createUserRouter(
  isAuthenticated: RequestHandler,
  requireAdmin: RequestHandler,
  rateLimiter: RequestHandler,
  controller = createUserController(),
) {
  const router = Router();
  router.put('/profile', isAuthenticated, rateLimiter, controller.updateProfile);
  router.delete(
    '/account',
    isAuthenticated,
    rateLimiter,
    controller.deactivateAccount,
  );
  router.get('/all', isAuthenticated, requireAdmin, controller.listAll);
  router.put(
    '/:userId/type',
    isAuthenticated,
    requireAdmin,
    rateLimiter,
    controller.changeUserType,
  );
  return router;
}
