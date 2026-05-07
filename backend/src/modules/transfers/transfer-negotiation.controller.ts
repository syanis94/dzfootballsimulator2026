import type { Request, Response } from 'express';

import { prisma } from '../../database/prisma.js';
import { requireAuthContext } from '../../http/auth-context.js';
import { createTransferNegotiationRepository } from './transfer-negotiation.repository.js';
import {
  createTransferNegotiationSchema,
  sellerTransferNegotiationResponseSchema,
  sendTransferNegotiationOfferSchema,
  transferNegotiationParamsSchema,
} from './transfer-negotiation.schemas.js';
import { TransferNegotiationService } from './transfer-negotiation.service.js';

const transferNegotiationService = new TransferNegotiationService(createTransferNegotiationRepository(prisma));

export async function listMyTransferNegotiations(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const negotiations = await transferNegotiationService.listNegotiations(auth.userId);
  response.json({ negotiations });
}

export async function createMyTransferNegotiation(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const input = createTransferNegotiationSchema.parse(request.body);
  const negotiation = await transferNegotiationService.createNegotiation(auth.userId, input);
  response.status(201).json({ negotiation });
}

export async function getMyTransferNegotiation(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { id } = transferNegotiationParamsSchema.parse(request.params);
  const negotiation = await transferNegotiationService.getNegotiation(auth.userId, id);
  response.json({ negotiation });
}

export async function sendMyTransferNegotiationOffer(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { id } = transferNegotiationParamsSchema.parse(request.params);
  const input = sendTransferNegotiationOfferSchema.parse(request.body);
  const negotiation = await transferNegotiationService.sendOffer(auth.userId, id, input.terms);
  response.json({ negotiation });
}

export async function respondMySellerTransferNegotiation(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { id } = transferNegotiationParamsSchema.parse(request.params);
  const input = sellerTransferNegotiationResponseSchema.parse(request.body);
  const negotiation = await transferNegotiationService.respondAsSellerClub(auth.userId, id, input);
  response.json({ negotiation });
}

export async function cancelMyTransferNegotiation(request: Request, response: Response) {
  const auth = requireAuthContext(request);
  const { id } = transferNegotiationParamsSchema.parse(request.params);
  const negotiation = await transferNegotiationService.cancelNegotiation(auth.userId, id);
  response.json({ negotiation });
}
