import { Router, type RequestHandler } from 'express';
import { createGroupController } from '../controllers/group.controller.js';

export function createGroupRouter(
  isAuthenticated: RequestHandler,
  rateLimiter: RequestHandler,
  controller = createGroupController(),
) {
  const router = Router();
  router.get('/', isAuthenticated, controller.list);
  router.post('/', isAuthenticated, rateLimiter, controller.create);
  router.post('/:id/join', isAuthenticated, rateLimiter, controller.join);
  router.delete('/:id/leave', isAuthenticated, rateLimiter, controller.leave);
  router.get('/:id/messages', isAuthenticated, controller.listMessages);
  router.post(
    '/:id/messages',
    isAuthenticated,
    rateLimiter,
    controller.sendMessage,
  );
  return router;
}
