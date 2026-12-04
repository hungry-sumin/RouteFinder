import type { Request, Response } from 'express';
import { createSubmissionService } from '../services/submission.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { readUuid } from '../utils/input.js';

export function createSubmissionController(
  submissionService = createSubmissionService(),
) {
  const create = asyncHandler(async (req: Request, res: Response) => {
    const created = await submissionService.createSubmission(
      req.body,
      req.auth!,
    );
    res.status(201).json({ success: true, data: created });
  });

  const list = asyncHandler(async (req: Request, res: Response) => {
    const status =
      typeof req.query.status === 'string' ? req.query.status : undefined;
    const items = await submissionService.listSubmissions(status);
    res.json({ success: true, data: items });
  });

  const approve = asyncHandler(async (req: Request, res: Response) => {
    const id = readUuid(req.params.id, 'id');
    const spot = await submissionService.approveSubmission(id, req.auth!.id);
    res.json({ success: true, data: spot });
  });

  const reject = asyncHandler(async (req: Request, res: Response) => {
    const id = readUuid(req.params.id, 'id');
    const updated = await submissionService.rejectSubmission(
      id,
      req.body,
      req.auth!.id,
    );
    res.json({ success: true, data: updated });
  });

  const remove = asyncHandler(async (req: Request, res: Response) => {
    const id = readUuid(req.params.id, 'id');
    await submissionService.deleteSubmission(id);
    res.status(204).send();
  });

  return {
    create,
    list,
    approve,
    reject,
    remove,
  };
}
