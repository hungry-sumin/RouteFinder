import { Router, type RequestHandler } from 'express';
import { createSpotController } from '../controllers/spot.controller.js';

export function createSpotRouter(
  isAuthenticated: RequestHandler,
  requireAdmin: RequestHandler,
  rateLimiter: RequestHandler,
  controller = createSpotController(),
) {
  const router = Router();
  router.get('/', controller.list);
  router.get('/popular', controller.popular);
  router.get('/:id', controller.detail);

  router.post(
    '/',
    isAuthenticated,
    requireAdmin,
    rateLimiter,
    controller.create,
  );
  router.put(
    '/:id',
    isAuthenticated,
    requireAdmin,
    rateLimiter,
    controller.update,
  );
  router.delete(
    '/:id',
    isAuthenticated,
    requireAdmin,
    rateLimiter,
    controller.remove,
  );
  return router;
}
