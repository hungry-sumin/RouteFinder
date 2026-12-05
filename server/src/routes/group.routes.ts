import { Router, type RequestHandler } from 'express';
import { createGroupController } from '../controllers/group.controller.js';

export function createGroupRouter(
  isAuthenticated: RequestHandler,
  rateLimiter: RequestHandler,
  controller = createGroupController(),
  messageLimiter: RequestHandler = rateLimiter,
) {
  const router = Router();
  router.get('/', isAuthenticated, controller.list);
  router.get('/:id', isAuthenticated, controller.detail);
  router.post('/', isAuthenticated, rateLimiter, controller.create);
  router.delete('/:id', isAuthenticated, rateLimiter, controller.remove);
  router.post('/:id/join', isAuthenticated, rateLimiter, controller.join);
  router.delete('/:id/leave', isAuthenticated, rateLimiter, controller.leave);
  router.get('/:id/messages', isAuthenticated, controller.listMessages);
  router.post(
    '/:id/messages',
    isAuthenticated,
    messageLimiter,
    controller.sendMessage,
  );
  return router;
}
