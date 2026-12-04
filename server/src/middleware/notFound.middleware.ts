import type { Request, Response } from 'express';

export function notFoundHandler(_req: Request, res: Response): void {
  const message = '요청하신 API 엔드포인트를 찾을 수 없습니다.';
  res.status(404).json({
    success: false,
    message,
    error: { message },
  });
}
