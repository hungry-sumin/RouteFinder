import rateLimit from 'express-rate-limit';

function buildRateLimitMessage(message: string) {
  return {
    success: false,
    message,
    error: { message },
  };
}

export const writeRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: buildRateLimitMessage(
    '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.',
  ),
});

export const submissionRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: buildRateLimitMessage(
    '제보 요청이 너무 많습니다. 1분 후 다시 시도해 주세요.',
  ),
});

export const messageRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: buildRateLimitMessage(
    '메시지 전송이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.',
  ),
});
