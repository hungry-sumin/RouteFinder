import cors from 'cors';
import express, { type Express } from 'express';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseAdmin } from './config/supabase.js';
import { createAuthController } from './controllers/auth.controller.js';
import { createGroupController } from './controllers/group.controller.js';
import { createLogController } from './controllers/log.controller.js';
import { createSpotController } from './controllers/spot.controller.js';
import { createSubmissionController } from './controllers/submission.controller.js';
import { createUserController } from './controllers/user.controller.js';
import { createAuthMiddleware } from './middleware/auth.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import { notFoundHandler } from './middleware/notFound.middleware.js';
import {
  messageRateLimiter,
  submissionRateLimiter,
  writeRateLimiter,
} from './middleware/rateLimit.middleware.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createGroupRouter } from './routes/group.routes.js';
import { createLogRouter } from './routes/log.routes.js';
import { createSpotRouter } from './routes/spot.routes.js';
import { createSubmissionRouter } from './routes/submission.routes.js';
import { createUserRouter } from './routes/user.routes.js';
import { createGroupService } from './services/group.service.js';
import { createLogService } from './services/log.service.js';
import { createSpotService } from './services/spot.service.js';
import { createSubmissionService } from './services/submission.service.js';
import { createUserService } from './services/user.service.js';

export interface CreateAppOptions {
  getClient?: () => SupabaseClient;
  clientOrigin?: string;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const getClient = options.getClient ?? getSupabaseAdmin;
  const allowedOrigin =
    options.clientOrigin ?? process.env.CLIENT_URL ?? 'http://127.0.0.1:5173';
  const allowedOrigins = allowedOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const app = express();

  app.use(
    cors({
      origin: (requestOrigin, callback) => {
        if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
          callback(null, false);
          return;
        }
        callback(null, requestOrigin);
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: false,
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const { isAuthenticated, requireAdmin } = createAuthMiddleware(getClient);

  const userService = createUserService(getClient);
  const spotService = createSpotService(getClient);
  const submissionService = createSubmissionService(getClient);
  const groupService = createGroupService(getClient);
  const logService = createLogService(getClient);

  app.use(
    '/api/auth',
    createAuthRouter(isAuthenticated, createAuthController(userService)),
  );
  app.use(
    '/api/users',
    createUserRouter(
      isAuthenticated,
      requireAdmin,
      writeRateLimiter,
      createUserController(userService),
    ),
  );
  app.use(
    '/api/spots',
    createSpotRouter(
      isAuthenticated,
      requireAdmin,
      writeRateLimiter,
      createSpotController(spotService),
    ),
  );
  app.use(
    '/api/spot-submissions',
    createSubmissionRouter(
      isAuthenticated,
      requireAdmin,
      submissionRateLimiter,
      createSubmissionController(submissionService),
    ),
  );
  app.use(
    '/api/groups',
    createGroupRouter(
      isAuthenticated,
      writeRateLimiter,
      createGroupController(groupService),
      messageRateLimiter,
    ),
  );
  app.use(
    '/api/logs',
    createLogRouter(
      isAuthenticated,
      writeRateLimiter,
      createLogController(logService),
    ),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
