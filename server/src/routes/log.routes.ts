import { Router, type RequestHandler } from 'express';
import { createLogController } from '../controllers/log.controller.js';

export function createLogRouter(
  isAuthenticated: RequestHandler,
  rateLimiter: RequestHandler,
  controller = createLogController(),
) {
  const router = Router();
  router.get('/', isAuthenticated, controller.list);
  router.get('/:id', isAuthenticated, controller.detail);
  router.post('/', isAuthenticated, rateLimiter, controller.create);
  router.put('/:id', isAuthenticated, rateLimiter, controller.update);
  router.delete('/:id', isAuthenticated, rateLimiter, controller.remove);
  return router;
}
