import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createTransferMarketRepository } from './transfer-market.repository.js';
import { TransferMarketService } from './transfer-market.service.js';

const transferMarketService = new TransferMarketService(createTransferMarketRepository(prisma));

export async function getMyTransferMarket(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const transferMarket = await transferMarketService.getMyTransferMarket(auth.userId);

  response.json({ transferMarket });
}
