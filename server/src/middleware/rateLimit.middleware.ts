import rateLimit from 'express-rate-limit';

export const writeRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
    error: { message: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.' },
  },
});
