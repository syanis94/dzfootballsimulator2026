import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createFinanceRepository } from './finance.repository.js';
import {
  chooseSponsorSchema,
  updateMatchBonusesSchema,
  updateTicketSettingsSchema,
} from './finance.schemas.js';
import { FinanceService } from './finance.service.js';

const financeService = new FinanceService(createFinanceRepository(prisma));

export async function getMyClubFinance(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const finance = await financeService.getMyClubFinance(auth.userId);

  response.json({ finance });
}

export async function chooseSponsor(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const finance = await financeService.chooseSponsor(
    auth.userId,
    chooseSponsorSchema.parse(request.body),
  );

  response.json({ finance });
}

export async function updateTicketSettings(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const finance = await financeService.updateTicketSettings(
    auth.userId,
    updateTicketSettingsSchema.parse(request.body),
  );

  response.json({ finance });
}

export async function updateMatchBonuses(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const finance = await financeService.updateMatchBonuses(
    auth.userId,
    updateMatchBonusesSchema.parse(request.body),
  );

  response.json({ finance });
}
