import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../utils/httpError.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const isProd = process.env.NODE_ENV === 'production';

  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: { message: err.message },
    });
    return;
  }

  const message =
    !isProd && err instanceof Error
      ? err.message
      : '서버 내부 오류가 발생했습니다.';

  res.status(500).json({
    success: false,
    message,
    error: { message },
  });
}
