import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createManagerInboxRepository } from './manager-inbox.repository.js';
import { markManagerInboxReadSchema, respondManagerInboxMessageSchema } from './manager-inbox.schemas.js';
import { ManagerInboxService } from './manager-inbox.service.js';
import { AppError } from '../../http/app-error.js';

const managerInboxService = new ManagerInboxService(createManagerInboxRepository(prisma));

export async function getMyManagerInbox(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const inbox = await managerInboxService.getMyManagerInbox(auth.userId);

  response.json({ inbox });
}

export async function markMyManagerInboxRead(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = markManagerInboxReadSchema.parse(request.body);
  const inbox = await managerInboxService.markMyManagerInboxRead(auth.userId, input.messageIds ?? []);

  response.json({ inbox });
}

export async function respondToMyManagerInboxMessage(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = respondManagerInboxMessageSchema.parse(request.body);
  const result = await managerInboxService.respondToMyManagerInboxMessage(auth.userId, input);

  response.json({ inbox: { ...result, responseEffect: undefined }, responseEffect: result.responseEffect ?? null });
}

export async function purgeMyManagerInbox(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const club = await prisma.club.findFirst({ where: { ownerId: auth.userId, kind: 'HUMAN' }, select: { id: true } });
  if (!club) {
    throw new AppError('Aucun club trouvé.', 404, 'CLUB_NOT_FOUND');
  }

  await prisma.managerInboxMessage.deleteMany({
    where: { clubId: club.id },
  });

  const inbox = await managerInboxService.getMyManagerInbox(auth.userId);
  response.json({ inbox });
}
