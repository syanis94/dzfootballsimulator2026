export type NegotiationDecision = 'ACCEPT' | 'COUNTER' | 'REJECT' | 'WALK_AWAY';
export type NegotiationRole = 'BACKUP' | 'IMPORTANT' | 'KEY_PLAYER' | 'PROSPECT' | 'ROTATION';
export type NegotiationPersonality =
  | 'AMBITIOUS'
  | 'LEADER'
  | 'PROFESSIONAL'
  | 'PROMISING'
  | 'REBEL'
  | 'SENSITIVE'
  | 'STAR'
  | string;

export type NegotiationPlayerProfile = {
  age: number;
  currentSalaryMinor: number | null;
  marketValueMinor: number;
  morale: number;
  overall: number;
  personality: NegotiationPersonality;
  potential: number;
};

export type ContractOfferTerms = {
  releaseClauseMinor: number | null;
  role: NegotiationRole;
  salaryMinor: number;
  signingBonusMinor: number;
  years: number;
};

export type ClubTransferOfferTerms = {
  cashAddonMinor: number;
  exchangePlayer: {
    age: number;
    marketValueMinor: number;
    overall: number;
    potential: number;
  } | null;
  transferFeeMinor: number;
};

export type PlayerNegotiationResponse = {
  acceptanceScore: number;
  counterOffer: ContractOfferTerms | null;
  decision: NegotiationDecision;
  message: string;
  patienceDelta: number;
  responseDelayHours: number;
};

export type ClubNegotiationResponse = {
  acceptanceScore: number;
  counterOffer: Pick<ClubTransferOfferTerms, 'cashAddonMinor' | 'transferFeeMinor'> | null;
  decision: Exclude<NegotiationDecision, 'WALK_AWAY'>;
  message: string;
  responseDelayHours: number;
};

export function evaluatePlayerContractOffer(input: {
  currentRound: number;
  offer: ContractOfferTerms;
  player: NegotiationPlayerProfile;
}): PlayerNegotiationResponse {
  const expectedSalaryMinor = estimateExpectedSalaryMinor(input.player);
  const expectedBonusMinor = estimateExpectedSigningBonusMinor(input.player);
  const expectedRole = resolveExpectedRole(input.player);
  const salaryScore = ratioScore(input.offer.salaryMinor, expectedSalaryMinor, 44);
  const bonusScore = ratioScore(input.offer.signingBonusMinor, expectedBonusMinor, 18);
  const roleScore = scoreRole(input.offer.role, expectedRole);
  const yearsScore = scoreYears(input.offer.years, input.player);
  const clauseScore = scoreReleaseClause(input.offer.releaseClauseMinor, input.player);
  const personalityPenalty = getPersonalityStrictness(input.player.personality) * Math.max(0, input.currentRound - 1) * 2;
  const moralePenalty = input.player.morale < 45 ? 8 : input.player.morale < 60 ? 3 : 0;
  const acceptanceScore = clampScore(
    salaryScore + bonusScore + roleScore + yearsScore + clauseScore - personalityPenalty - moralePenalty,
  );

  if (acceptanceScore >= 78) {
    return {
      acceptanceScore,
      counterOffer: null,
      decision: 'ACCEPT',
      message: buildPlayerMessage('ACCEPT', input.player),
      patienceDelta: 4,
      responseDelayHours: estimatePlayerResponseDelayHours(input.currentRound, acceptanceScore, input.player.personality),
    };
  }

  const patienceDelta = Math.round((acceptanceScore - 74) / 4) - getPersonalityStrictness(input.player.personality);
  if (input.currentRound >= 5 && acceptanceScore < 48) {
    return {
      acceptanceScore,
      counterOffer: null,
      decision: 'WALK_AWAY',
      message: buildPlayerMessage('WALK_AWAY', input.player),
      patienceDelta: Math.min(-18, patienceDelta),
      responseDelayHours: estimatePlayerResponseDelayHours(input.currentRound, acceptanceScore, input.player.personality),
    };
  }

  if (acceptanceScore >= 42 || input.currentRound <= 3) {
    return {
      acceptanceScore,
      counterOffer: buildPlayerCounterOffer(input.offer, input.player, expectedSalaryMinor, expectedBonusMinor, expectedRole),
      decision: 'COUNTER',
      message: buildPlayerMessage('COUNTER', input.player),
      patienceDelta: Math.min(-1, patienceDelta),
      responseDelayHours: estimatePlayerResponseDelayHours(input.currentRound, acceptanceScore, input.player.personality),
    };
  }

  return {
    acceptanceScore,
    counterOffer: null,
    decision: 'REJECT',
    message: buildPlayerMessage('REJECT', input.player),
    patienceDelta: Math.min(-8, patienceDelta),
    responseDelayHours: estimatePlayerResponseDelayHours(input.currentRound, acceptanceScore, input.player.personality),
  };
}

export function evaluateBotClubTransferOffer(input: {
  currentRound: number;
  offer: ClubTransferOfferTerms;
  player: NegotiationPlayerProfile;
  sellerClub: {
    budgetMinor: number;
    kind: 'BOT' | 'HUMAN';
    reputation: number;
    squadStrength: number;
  };
}): ClubNegotiationResponse {
  const askingPriceMinor = estimateClubAskingPriceMinor(input.player, input.sellerClub);
  const exchangeValueMinor = estimateExchangeValueForSeller(input.offer.exchangePlayer, input.sellerClub);
  const totalOfferMinor = input.offer.transferFeeMinor + input.offer.cashAddonMinor + exchangeValueMinor;
  const acceptanceScore = clampScore(Math.round((totalOfferMinor / Math.max(1, askingPriceMinor)) * 100));
  const responseDelayHours = estimateClubResponseDelayHours(input.currentRound, acceptanceScore);

  if (acceptanceScore >= 95) {
    return {
      acceptanceScore,
      counterOffer: null,
      decision: 'ACCEPT',
      message: 'Le club vendeur accepte la base de l’accord. Vous pouvez discuter avec le joueur.',
      responseDelayHours,
    };
  }

  if (input.currentRound >= 4 && acceptanceScore < 70) {
    return {
      acceptanceScore,
      counterOffer: null,
      decision: 'REJECT',
      message: 'Le club vendeur estime que l’offre est trop éloignée de la valeur du joueur.',
      responseDelayHours,
    };
  }

  const missingMinor = Math.max(0, askingPriceMinor - totalOfferMinor);
  return {
    acceptanceScore,
    counterOffer: {
      cashAddonMinor: 0,
      transferFeeMinor: roundMoney(input.offer.transferFeeMinor + missingMinor * 0.92),
    },
    decision: 'COUNTER',
    message: 'Le club vendeur est ouvert, mais demande une meilleure compensation.',
    responseDelayHours,
  };
}

export function estimateExpectedSalaryMinor(player: NegotiationPlayerProfile) {
  const currentSalaryMinor = Math.max(0, player.currentSalaryMinor ?? 0);
  const growthGap = Math.max(0, player.potential - player.overall);
  const baseRate = player.overall >= 70 ? 0.11 : player.overall >= 62 ? 0.088 : 0.074;
  const potentialRate = growthGap >= 18 ? 0.024 : growthGap >= 12 ? 0.016 : growthGap >= 8 ? 0.007 : 0;
  const personalityRate = getPersonalitySalaryPremium(player.personality);
  const moraleRate = player.morale < 45 ? 0.012 : 0;
  const marketSalaryMinor = player.marketValueMinor * (baseRate + potentialRate + personalityRate + moraleRate);
  const renewalFloorMinor = currentSalaryMinor > 0 ? currentSalaryMinor * 1.08 : 0;

  return roundMoney(Math.max(60_000, marketSalaryMinor, renewalFloorMinor));
}

export function estimateClubAskingPriceMinor(
  player: NegotiationPlayerProfile,
  sellerClub: { budgetMinor: number; reputation: number; squadStrength: number },
) {
  const growthGap = Math.max(0, player.potential - player.overall);
  const talentPremium = growthGap >= 14 ? 0.12 : growthGap >= 9 ? 0.07 : 0.03;
  const agePremium = player.age <= 21 ? 0.07 : player.age <= 24 ? 0.04 : 0;
  const squadPremium = player.overall >= sellerClub.squadStrength ? 0.04 : 0;
  const reputationPremium = sellerClub.reputation >= 40 ? 0.03 : 0;

  return roundMoney(player.marketValueMinor * (1.0 + talentPremium + agePremium + squadPremium + reputationPremium));
}

function estimateExpectedSigningBonusMinor(player: NegotiationPlayerProfile) {
  const personalityMultiplier = player.personality === 'STAR' ? 0.14 : player.personality === 'AMBITIOUS' ? 0.11 : 0.075;
  return roundMoney(Math.max(35_000, player.marketValueMinor * personalityMultiplier));
}

function estimatePlayerResponseDelayHours(round: number, acceptanceScore: number, personality: NegotiationPersonality) {
  const baseHours = acceptanceScore >= 82 ? 2 : acceptanceScore >= 62 ? 4 : 6;
  const personalityHours = personality === 'STAR' || personality === 'AMBITIOUS' ? 2 : personality === 'REBEL' ? 3 : 0;
  const roundDiscount = Math.max(0, round - 1);
  return Math.max(2, Math.min(12, baseHours + personalityHours - roundDiscount));
}

function resolveExpectedRole(player: NegotiationPlayerProfile): NegotiationRole {
  if (player.personality === 'STAR' || player.overall >= 70) return 'KEY_PLAYER';
  if (player.personality === 'AMBITIOUS' || player.potential - player.overall >= 12 || player.overall >= 60) return 'IMPORTANT';
  if (player.age <= 20 && player.potential >= 68) return 'PROSPECT';
  return 'ROTATION';
}

function buildPlayerCounterOffer(
  offer: ContractOfferTerms,
  player: NegotiationPlayerProfile,
  expectedSalaryMinor: number,
  expectedBonusMinor: number,
  expectedRole: NegotiationRole,
): ContractOfferTerms {
  return {
    releaseClauseMinor: Math.max(
      offer.releaseClauseMinor ?? 0,
      roundMoney(player.marketValueMinor * (player.personality === 'STAR' ? 2.2 : 1.75)),
    ),
    role: roleRank(offer.role) < roleRank(expectedRole) ? expectedRole : offer.role,
    salaryMinor: roundMoney(Math.max(offer.salaryMinor * 1.12, expectedSalaryMinor)),
    signingBonusMinor: roundMoney(Math.max(offer.signingBonusMinor * 1.2, expectedBonusMinor)),
    years: clamp(Math.max(offer.years, player.age <= 23 ? 3 : 2), 1, 5),
  };
}

function estimateExchangeValueForSeller(
  exchangePlayer: ClubTransferOfferTerms['exchangePlayer'],
  sellerClub: { squadStrength: number },
) {
  if (!exchangePlayer) return 0;

  const levelFit = exchangePlayer.overall >= sellerClub.squadStrength ? 1 : 0.84;
  const potentialFit = exchangePlayer.potential - exchangePlayer.overall >= 8 ? 1.04 : 0.96;
  const ageFit = exchangePlayer.age <= 30 ? 1 : 0.82;
  return Math.round(exchangePlayer.marketValueMinor * levelFit * potentialFit * ageFit);
}

function scoreReleaseClause(releaseClauseMinor: number | null, player: NegotiationPlayerProfile) {
  if (releaseClauseMinor === null) return 8;
  const expectedClause = player.marketValueMinor * (player.personality === 'STAR' ? 2.2 : 1.6);
  return ratioScore(releaseClauseMinor, expectedClause, 10);
}

function scoreRole(role: NegotiationRole, expectedRole: NegotiationRole) {
  const diff = roleRank(role) - roleRank(expectedRole);
  if (diff >= 0) return 16;
  if (diff === -1) return 8;
  return 0;
}

function scoreYears(years: number, player: NegotiationPlayerProfile) {
  if (years < 1 || years > 5) return 0;
  if (player.age <= 23 && years >= 3) return 12;
  if (player.age >= 32 && years <= 2) return 12;
  if (years >= 2 && years <= 4) return 10;
  return 7;
}

function ratioScore(value: number, expected: number, maxScore: number) {
  return Math.min(maxScore, Math.round((Math.max(0, value) / Math.max(1, expected)) * maxScore));
}

function roleRank(role: NegotiationRole) {
  const ranks: Record<NegotiationRole, number> = {
    BACKUP: 0,
    PROSPECT: 1,
    ROTATION: 2,
    IMPORTANT: 3,
    KEY_PLAYER: 4,
  };
  return ranks[role];
}

function getPersonalitySalaryPremium(personality: NegotiationPersonality) {
  if (personality === 'STAR') return 0.026;
  if (personality === 'AMBITIOUS') return 0.016;
  if (personality === 'REBEL') return 0.012;
  if (personality === 'PROMISING') return 0.008;
  return 0;
}

function getPersonalityStrictness(personality: NegotiationPersonality) {
  if (personality === 'STAR') return 5;
  if (personality === 'REBEL') return 4;
  if (personality === 'AMBITIOUS') return 3;
  if (personality === 'SENSITIVE') return 2;
  return 1;
}

function buildPlayerMessage(decision: NegotiationDecision, player: NegotiationPlayerProfile) {
  if (decision === 'ACCEPT') return 'Le joueur accepte les conditions proposées.';
  if (decision === 'WALK_AWAY') return 'Le joueur met fin aux discussions et ne veut plus négocier pour le moment.';
  if (decision === 'REJECT') return 'Le joueur refuse cette base de discussion.';
  if (player.personality === 'AMBITIOUS' || player.personality === 'STAR') {
    return 'Le joueur veut un rôle et un contrat alignés avec son potentiel.';
  }
  return 'Le joueur reste ouvert, mais souhaite de meilleures conditions.';
}

function estimateClubResponseDelayHours(round: number, acceptanceScore: number) {
  const base = acceptanceScore >= 90 ? 2 : acceptanceScore >= 75 ? 4 : 6;
  return clamp(base + Math.max(0, round - 1), 2, 12);
}

function roundMoney(value: number) {
  return Math.round(value / 5_000) * 5_000;
}

function clampScore(value: number) {
  return clamp(value, 0, 100);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
