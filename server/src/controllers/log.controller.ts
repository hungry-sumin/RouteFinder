import type { Request, Response } from 'express';
import { createLogService } from '../services/log.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { readUuid } from '../utils/input.js';

export function createLogController(
  logService = createLogService(),
) {
  const list = asyncHandler(async (req: Request, res: Response) => {
    const logs = await logService.listMyLogs(req.auth!.id);
    res.json({ success: true, data: logs });
  });

  const detail = asyncHandler(async (req: Request, res: Response) => {
    const logId = readUuid(req.params.id, 'id');
    const log = await logService.getLogById(logId, req.auth!.id);
    res.json({ success: true, data: log });
  });

  const create = asyncHandler(async (req: Request, res: Response) => {
    const log = await logService.createLog(req.body, req.auth!.id);
    res.status(201).json({ success: true, data: log });
  });

  const update = asyncHandler(async (req: Request, res: Response) => {
    const logId = readUuid(req.params.id, 'id');
    const log = await logService.updateLog(logId, req.body, req.auth!.id);
    res.json({ success: true, data: log });
  });

  const remove = asyncHandler(async (req: Request, res: Response) => {
    const logId = readUuid(req.params.id, 'id');
    await logService.deleteLog(logId, req.auth!.id);
    res.status(204).send();
  });

  return {
    list,
    detail,
    create,
    update,
    remove,
  };
}
