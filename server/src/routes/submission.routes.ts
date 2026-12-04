import { Router, type RequestHandler } from 'express';
import { createSubmissionController } from '../controllers/submission.controller.js';

export function createSubmissionRouter(
  isAuthenticated: RequestHandler,
  requireAdmin: RequestHandler,
  rateLimiter: RequestHandler,
  controller = createSubmissionController(),
) {
  const router = Router();
  router.post('/', isAuthenticated, rateLimiter, controller.create);

  router.get('/', isAuthenticated, requireAdmin, controller.list);
  router.post(
    '/:id/approve',
    isAuthenticated,
    requireAdmin,
    rateLimiter,
    controller.approve,
  );
  router.put(
    '/:id',
    isAuthenticated,
    requireAdmin,
    rateLimiter,
    controller.reject,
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
