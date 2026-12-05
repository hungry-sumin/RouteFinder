import type { Request, Response } from 'express';
import { createGroupService } from '../services/group.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { readUuid } from '../utils/input.js';

export function createGroupController(
  groupService = createGroupService(),
) {
  const list = asyncHandler(async (_req: Request, res: Response) => {
    const groups = await groupService.listGroups();
    res.json({ success: true, data: groups });
  });

  const detail = asyncHandler(async (req: Request, res: Response) => {
    const groupId = readUuid(req.params.id, 'id');
    const group = await groupService.getGroupById(groupId);
    res.json({ success: true, data: group });
  });

  const remove = asyncHandler(async (req: Request, res: Response) => {
    const groupId = readUuid(req.params.id, 'id');
    await groupService.deleteGroup(groupId, req.auth!.id);
    res.status(204).send();
  });

  const create = asyncHandler(async (req: Request, res: Response) => {
    const group = await groupService.createGroup(req.body, req.auth!);
    res.status(201).json({ success: true, data: group });
  });

  const join = asyncHandler(async (req: Request, res: Response) => {
    const groupId = readUuid(req.params.id, 'id');
    await groupService.joinGroup(groupId, req.auth!.id);
    res.status(201).json({ success: true });
  });

  const leave = asyncHandler(async (req: Request, res: Response) => {
    const groupId = readUuid(req.params.id, 'id');
    await groupService.leaveGroup(groupId, req.auth!.id);
    res.status(204).send();
  });

  const listMessages = asyncHandler(async (req: Request, res: Response) => {
    const groupId = readUuid(req.params.id, 'id');
    const messages = await groupService.listMessages(groupId, req.auth!.id);
    res.json({ success: true, data: messages });
  });

  const sendMessage = asyncHandler(async (req: Request, res: Response) => {
    const groupId = readUuid(req.params.id, 'id');
    const message = await groupService.sendMessage(
      groupId,
      req.body,
      req.auth!,
    );
    res.status(201).json({ success: true, data: message });
  });

  return {
    list,
    detail,
    create,
    join,
    leave,
    remove,
    listMessages,
    sendMessage,
  };
}
