import { Router } from 'express';

import { asyncHandler } from '../../http/async-handler.js';
import { authenticate } from '../../http/authenticate.js';
import { getMyTransferMarket } from './transfer-market.controller.js';
import {
  cancelMyTransferNegotiation,
  createMyTransferNegotiation,
  getMyTransferNegotiation,
  listMyTransferNegotiations,
  respondMySellerTransferNegotiation,
  sendMyTransferNegotiationOffer,
} from './transfer-negotiation.controller.js';

export const transferMarketRoutes = Router();

transferMarketRoutes.use(authenticate);

transferMarketRoutes.get('/market', asyncHandler(getMyTransferMarket));
transferMarketRoutes.get('/negotiations', asyncHandler(listMyTransferNegotiations));
transferMarketRoutes.post('/negotiations', asyncHandler(createMyTransferNegotiation));
transferMarketRoutes.get('/negotiations/:id', asyncHandler(getMyTransferNegotiation));
transferMarketRoutes.post('/negotiations/:id/offers', asyncHandler(sendMyTransferNegotiationOffer));
transferMarketRoutes.post('/negotiations/:id/seller-response', asyncHandler(respondMySellerTransferNegotiation));
transferMarketRoutes.post('/negotiations/:id/cancel', asyncHandler(cancelMyTransferNegotiation));
