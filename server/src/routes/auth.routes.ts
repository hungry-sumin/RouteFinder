import { Router, type RequestHandler } from 'express';
import { createAuthController } from '../controllers/auth.controller.js';

export function createAuthRouter(
  isAuthenticated: RequestHandler,
  controller = createAuthController(),
) {
  const router = Router();
  router.get('/me', isAuthenticated, controller.me);
  return router;
}
