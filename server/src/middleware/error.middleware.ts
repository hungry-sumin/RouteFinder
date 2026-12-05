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

  const bodyParserErr = err as { status?: number; type?: string } | null;
  if (bodyParserErr?.type === 'entity.too.large') {
    const message = '요청 본문 크기가 허용 한도(100KB)를 초과했습니다.';
    res.status(413).json({
      success: false,
      message,
      error: { message },
    });
    return;
  }
  if (bodyParserErr?.type === 'entity.parse.failed') {
    const message = '올바른 JSON 형식의 요청 본문이 아닙니다.';
    res.status(400).json({
      success: false,
      message,
      error: { message },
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
