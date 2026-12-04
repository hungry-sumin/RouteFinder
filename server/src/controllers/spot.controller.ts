import type { Request, Response } from 'express';
import { createSpotService } from '../services/spot.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { readUuid } from '../utils/input.js';

export function createSpotController(
  spotService = createSpotService(),
) {
  const list = asyncHandler(async (req: Request, res: Response) => {
    const spots = await spotService.listSpots({
      region: typeof req.query.region === 'string' ? req.query.region : undefined,
      terrainType:
        typeof req.query.terrainType === 'string'
          ? req.query.terrainType
          : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      difficulty:
        typeof req.query.difficulty === 'string'
          ? req.query.difficulty
          : undefined,
    });
    res.json({ success: true, data: spots });
  });

  const popular = asyncHandler(async (_req: Request, res: Response) => {
    const spots = await spotService.listPopularSpots();
    res.json({ success: true, data: spots });
  });

  const detail = asyncHandler(async (req: Request, res: Response) => {
    const id = readUuid(req.params.id, 'id');
    const spot = await spotService.getSpotById(id);
    res.json({ success: true, data: spot });
  });

  const create = asyncHandler(async (req: Request, res: Response) => {
    const spot = await spotService.createSpot(req.body, req.auth!.id);
    res.status(201).json({ success: true, data: spot });
  });

  const update = asyncHandler(async (req: Request, res: Response) => {
    const id = readUuid(req.params.id, 'id');
    const spot = await spotService.updateSpot(id, req.body);
    res.json({ success: true, data: spot });
  });

  const remove = asyncHandler(async (req: Request, res: Response) => {
    const id = readUuid(req.params.id, 'id');
    await spotService.deleteSpot(id);
    res.status(204).send();
  });

  return {
    list,
    popular,
    detail,
    create,
    update,
    remove,
  };
}
