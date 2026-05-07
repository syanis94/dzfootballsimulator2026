import { AppError } from '../../http/app-error.js';
import {
  calculateFinanceOverview,
  calculateTicketIncome,
  defaultMatchBonuses,
  defaultTicketSettings,
  getSponsorPerformanceWinBonusMinor,
  listSponsorOffers,
  type MatchFinanceClubSettings,
  type MatchBonusSettings,
  type SponsorOffer,
  type TicketSettings,
} from '../finances/finance-engine.js';
import type {
  ManagerInboxCategory,
  ManagerInboxContext,
  ManagerInboxDraft,
  ManagerInboxFinanceContext,
  ManagerInboxMessage,
  ManagerInboxPlayerContext,
  ManagerInboxPriority,
  ManagerInboxRepository,
  ManagerInboxResponseAction,
  ManagerInboxResponseEffect,
  ManagerInboxResponseInput,
  ManagerPlayerPromise,
  ManagerPlayerPromiseStatus,
  ManagerInboxView,
} from './manager-inbox.types.js';

const dayMs = 24 * 60 * 60 * 1000;
const contractAlertDays = 120;
const sponsorAlertDays = 21;

export class ManagerInboxService {
  constructor(private readonly repository: ManagerInboxRepository) {}

  async getMyManagerInbox(userId: string, now = new Date()): Promise<ManagerInboxView> {
    const context = await this.repository.findContextByOwnerId(userId);
    if (!context) {
      throw new AppError('Aucun club trouvé pour charger la messagerie manager.', 404, 'CLUB_NOT_FOUND');
    }

    const pendingPromises = await this.repository.listPendingPlayerPromises(context.club.id);
    const promiseEvaluations = buildPromiseOutcomeMessages(context, pendingPromises, now);

    for (const evaluation of promiseEvaluations) {
      if (evaluation.moraleDelta !== 0) {
        await this.repository.adjustPlayerMorale(context.club.id, evaluation.playerId, evaluation.moraleDelta, now);
        await this.repository.updatePlayerPromiseStatus(context.club.id, evaluation.promiseId, evaluation.status, now);
      }
    }

    const generatedMessages = [
      ...buildGeneratedManagerMessages(context, now),
      ...promiseEvaluations.map((evaluation) => evaluation.draft),
    ];
    await this.repository.syncGeneratedMessages(context.club.id, generatedMessages, now);
    const storedMessages = await this.repository.listActiveMessages(context.club.id);

    return buildManagerInboxView(storedMessages);
  }

  async markMyManagerInboxRead(userId: string, messageIds: string[] = [], now = new Date()): Promise<ManagerInboxView> {
    const context = await this.repository.findContextByOwnerId(userId);
    if (!context) {
      throw new AppError('Aucun club trouvé pour charger la messagerie manager.', 404, 'CLUB_NOT_FOUND');
    }

    await this.repository.markMessagesRead(context.club.id, messageIds, now);
    const storedMessages = await this.repository.listActiveMessages(context.club.id);

    return buildManagerInboxView(storedMessages);
  }

  async respondToMyManagerInboxMessage(
    userId: string,
    input: ManagerInboxResponseInput,
    now = new Date(),
  ): Promise<ManagerInboxView> {
    const context = await this.repository.findContextByOwnerId(userId);
    if (!context) {
      throw new AppError('Aucun club trouvé pour répondre à la messagerie manager.', 404, 'CLUB_NOT_FOUND');
    }

    const message = await this.repository.findMessageById(context.club.id, input.messageId);
    if (!message || message.resolvedAt) {
      throw new AppError('Ce mail manager est introuvable ou déjà traité.', 404, 'MANAGER_INBOX_MESSAGE_NOT_FOUND');
    }

    const responseEffect = await this.applyResponseEffects(context, message, input, now);
    await this.repository.resolveMessageWithResponse(context.club.id, input.messageId, {
      action: input.action,
      respondedAt: now,
    });
    const storedMessages = await this.repository.listActiveMessages(context.club.id);

    return buildManagerInboxView(storedMessages, responseEffect);
  }

  private async applyResponseEffects(
    context: ManagerInboxContext,
    message: ManagerInboxMessage,
    input: ManagerInboxResponseInput,
    now: Date,
  ): Promise<ManagerInboxResponseEffect | null> {
    const playerId = getMessagePlayerId(message);
    const player = playerId ? context.players.find((item) => item.id === playerId) : null;

    switch (input.action) {
      case 'PROMISE_STARTING': {
        if (message.category !== 'PLAYER_STARTING' || !player) {
          throw new AppError('Cette réponse est réservée aux demandes de titularisation.', 400, 'INVALID_INBOX_RESPONSE');
        }

        await this.repository.createPlayerPromise({
          baselineMatchesPlayed: player.matchesPlayedThisDivisionCycle,
          clubId: context.club.id,
          dueMatchday: context.nextMatch?.matchday ?? context.playedMatchCount + 1,
          playerId: player.id,
          promisedAt: now,
          sourceMessageId: message.id,
        });

        const effect = computePersonalityEffect(3, player.personality, 'PROMISE_STARTING');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'DELAY_STARTING': {
        if (message.category !== 'PLAYER_STARTING' || !player) {
          throw new AppError('Cette réponse est réservée aux demandes de titularisation.', 400, 'INVALID_INBOX_RESPONSE');
        }
        const effect = computePersonalityEffect(-2, player.personality, 'DELAY_STARTING');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'DEMAND_TRAINING': {
        if (message.category !== 'PLAYER_STARTING' || !player) {
          throw new AppError('Cette réponse est réservée aux demandes de titularisation.', 400, 'INVALID_INBOX_RESPONSE');
        }
        const effect = computePersonalityEffect(-3, player.personality, 'DEMAND_TRAINING');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'REASSURE_PLAYER': {
        if (!player) {
          return null;
        }
        const effect = computePersonalityEffect(5, player.personality, 'REASSURE_PLAYER');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'ENCOURAGE_PLAYER': {
        if (!player) {
          return null;
        }
        const effect = computePersonalityEffect(6, player.personality, 'ENCOURAGE_PLAYER');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'WARN_PLAYER': {
        if (!player) {
          return null;
        }
        const effect = computePersonalityEffect(-4, player.personality, 'WARN_PLAYER');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'REJECT_RAISE': {
        if (!player) {
          return null;
        }
        const effect = computePersonalityEffect(-5, player.personality, 'REJECT_RAISE');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'ACCEPT_RAISE': {
        if (!player) {
          return null;
        }
        const effect = computePersonalityEffect(7, player.personality, 'ACCEPT_RAISE');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'DISMISS_CONCERN': {
        if (!player) {
          return null;
        }
        const effect = computePersonalityEffect(-3, player.personality, 'DISMISS_CONCERN');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'FINE_PLAYER': {
        if (!player) {
          return null;
        }
        const effect = computePersonalityEffect(-6, player.personality, 'FINE_PLAYER');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'OPEN_NEGOTIATION': {
        if (!player) {
          return null;
        }
        const effect = computePersonalityEffect(2, player.personality, 'OPEN_NEGOTIATION');
        await this.repository.adjustPlayerMorale(context.club.id, player.id, effect.adjustedDelta, now);
        return {
          moraleDelta: effect.adjustedDelta,
          personalityReaction: effect.reactionText,
          playerName: player.displayName,
          teamEffect: effect.teamEffect,
        };
      }
      case 'ARCHIVE':
        return null;
    }
  }
}

export function buildGeneratedManagerMessages(context: ManagerInboxContext, now: Date): ManagerInboxDraft[] {
  const drafts: ManagerInboxDraft[] = [];
  const hasStartedClubStory = context.playedMatchCount > 0;

  drafts.push(...buildFinanceMessages(context, now));

  if (!hasStartedClubStory) {
    return drafts;
  }

  for (const player of context.players) {
    drafts.push(...buildPlayerMessages(player, context.teamOverall, context.playedMatchCount, now));
  }

  if (context.nextMatch) {
    const opponentName = getOpponentName(context.nextMatch, context.club.id, context.club.name);
    drafts.push({
      actionLabel: 'Préparer conférence',
      body: `La presse attend votre position avant ${opponentName}. Préparez le discours sur la forme du groupe, l'objectif du match et les choix forts.`,
      category: 'PRESS',
      createdAt: context.nextMatch.scheduledAt ?? now,
      fingerprint: `press:${context.nextMatch.id}`,
      metadata: {
        fixtureId: context.nextMatch.id,
        matchday: context.nextMatch.matchday,
        opponentName,
      },
      priority: 'MEDIUM',
      source: 'Presse',
      summary: `Questions prévues avant ${opponentName}.`,
      title: `Conférence de presse avant ${opponentName}`,
    });

    const managerName = getOpponentManagerName(context.nextMatch, context.club.id, context.club.name);
    if (managerName) {
      drafts.push({
        actionLabel: 'Répondre',
        body: `${managerName} veut ouvrir un échange entre managers: invitation d'ami, demande de match amical ou discussion autour du calendrier.`,
        category: 'SOCIAL',
        createdAt: now,
        fingerprint: `manager:${context.nextMatch.id}`,
        metadata: {
          fixtureId: context.nextMatch.id,
          managerName,
        },
        priority: 'LOW',
        source: 'Manager',
        summary: 'Invitation manager, ami ou match amical à traiter.',
        title: `${managerName} propose un échange manager`,
      });
    }
  }

  for (const article of context.news.filter((item) => item.createdAt >= context.club.createdAt)) {
    drafts.push({
      actionLabel: 'Lire',
      body: article.body,
      category: article.type === 'TRANSFER_REQUEST' ? 'PLAYER_MORALE' : 'NEWS',
      createdAt: article.createdAt,
      fingerprint: `news:${article.id}`,
      metadata: {
        articleId: article.id,
        type: article.type,
      },
      priority: article.type === 'TRANSFER_REQUEST' ? 'HIGH' : 'LOW',
      source: article.source,
      summary: article.summary,
      title: article.title,
    });
  }

  return drafts;
}

function buildFinanceMessages(context: ManagerInboxContext, now: Date): ManagerInboxDraft[] {
  const finance = context.club.finance;
  if (!finance) {
    return [];
  }

  const drafts: ManagerInboxDraft[] = [];
  const sponsor = getCurrentSponsor(finance);
  const hasActiveSponsor = Boolean(sponsor && finance.sponsorExpiresAt && finance.sponsorExpiresAt.getTime() > now.getTime());
  const daysToSponsorExpiry = hasActiveSponsor && finance.sponsorExpiresAt
    ? Math.ceil((finance.sponsorExpiresAt.getTime() - now.getTime()) / dayMs)
    : null;

  if (!hasActiveSponsor) {
    drafts.push({
      actionLabel: 'Ouvrir finance',
      body: `Bienvenue au bureau financier de ${context.club.name}. Avant de laisser filer la saison, choisissez un sponsor: il doit couvrir une partie des salaires et de l'entretien pendant que la billetterie monte progressivement. Conseil: signez un contrat stable si vous voulez sécuriser le départ, ou un sponsor performance si vous pensez gagner souvent.`,
      category: 'NEWS',
      createdAt: context.club.createdAt,
      fingerprint: 'finance:sponsor-needed',
      generatedBy: 'SYSTEM',
      metadata: {
        budgetMinor: finance.budgetMinor,
        sponsorTier: finance.sponsorTier,
      },
      priority: 'HIGH',
      source: 'Conseiller financier',
      summary: 'Aucun sponsor saison actif. Le budget doit être sécurisé avant les premiers choix.',
      title: 'Sponsor à choisir avant de lancer la saison',
    });
  } else if (daysToSponsorExpiry !== null && daysToSponsorExpiry <= sponsorAlertDays) {
    drafts.push({
      actionLabel: 'Préparer sponsor',
      body: `Le contrat ${sponsor?.name ?? finance.sponsorTier} arrive à expiration dans ${daysToSponsorExpiry} jour(s). Préparez le prochain choix sponsor pour éviter une chute de revenus au moment où les salaires et la maintenance continuent de tomber.`,
      category: 'NEWS',
      createdAt: now,
      fingerprint: 'finance:sponsor-expiring',
      generatedBy: 'SYSTEM',
      metadata: {
        daysToSponsorExpiry,
        sponsorExpiresAt: finance.sponsorExpiresAt?.toISOString() ?? null,
        sponsorTier: finance.sponsorTier,
      },
      priority: daysToSponsorExpiry <= 7 ? 'HIGH' : 'MEDIUM',
      source: 'Conseiller financier',
      summary: `Sponsor à renouveler dans ${daysToSponsorExpiry} jour(s).`,
      title: 'Sponsor bientôt expiré',
    });
  }

  if (context.playedMatchCount === 0) {
    const tickets = resolveTicketSettings(finance);
    const bonuses = resolveMatchBonuses(finance);
    drafts.push({
      actionLabel: 'Régler finance',
      body: `Avant le premier match, fixez la billetterie et les primes. Tarif conseillé championnat: ${formatMoney(tickets.championshipTicketPriceMinor)}. Prime conseillée victoire: ${formatMoney(bonuses.winBonusMinor)}; nul: ${formatMoney(bonuses.drawBonusMinor)}. Gardez une réserve: les revenus du stade aident, mais ne doivent pas donner l'impression que tout le marché transfert est gratuit.`,
      category: 'NEWS',
      createdAt: context.club.createdAt,
      fingerprint: 'finance:setup',
      generatedBy: 'SYSTEM',
      metadata: {
        championshipTicketPriceMinor: tickets.championshipTicketPriceMinor,
        drawBonusMinor: bonuses.drawBonusMinor,
        winBonusMinor: bonuses.winBonusMinor,
      },
      priority: 'MEDIUM',
      source: 'Conseiller financier',
      summary: 'Réglez billets et primes pour rendre les finances lisibles dès le départ.',
      title: 'Billetterie et primes à définir',
    });
  }

  const overview = calculateInboxFinanceOverview(finance);
  if (context.playedMatchCount > 0 && overview.projectedNetAfterSeasonSalaryMinor < 0) {
    drafts.push({
      actionLabel: 'Corriger budget',
      body: `La projection saison est négative: ${formatSignedMoney(overview.projectedNetAfterSeasonSalaryMinor)}. Les revenus prévus ne couvrent pas encore les salaires et l'entretien. Les leviers les plus propres: tarif championnat prudent, primes de match raisonnables, sponsor adapté, et recrutement limité tant que la réserve n'est pas reconstituée.`,
      category: 'NEWS',
      createdAt: now,
      fingerprint: 'finance:projection-negative',
      generatedBy: 'SYSTEM',
      metadata: {
        projectedNetAfterSeasonSalaryMinor: overview.projectedNetAfterSeasonSalaryMinor,
        projectedRevenueMinor: overview.projectedRevenueMinor,
        seasonSalaryDueMinor: overview.seasonSalaryDueMinor,
      },
      priority: 'HIGH',
      source: 'Conseiller financier',
      summary: `Prévision saison ${formatSignedMoney(overview.projectedNetAfterSeasonSalaryMinor)}.`,
      title: 'Alerte finance: prévision négative',
    });
  }

  return drafts;
}

function getCurrentSponsor(finance: ManagerInboxFinanceContext): SponsorOffer | null {
  return listSponsorOffers({
    divisionLevel: finance.divisionLevel,
    reputation: finance.reputation,
  }).find((offer) => offer.id === finance.sponsorTier) ?? null;
}

function calculateInboxFinanceOverview(finance: ManagerInboxFinanceContext) {
  const ticketSettings = resolveTicketSettings(finance);
  const matchBonuses = resolveMatchBonuses(finance);
  const currentSponsor = getCurrentSponsor(finance);
  const matchSettings: MatchFinanceClubSettings = {
    ...ticketSettings,
    ...matchBonuses,
    avgAttendanceRate: finance.stadiumAvgAttendanceRate,
    capacity: finance.stadiumCapacity,
    concessionRate: finance.stadiumConcessionRate,
    sponsorPerformanceWinBonusMinor: getSponsorPerformanceWinBonusMinor({
      divisionLevel: finance.divisionLevel,
      sponsorTier: finance.sponsorTier,
    }),
    sponsorTier: finance.sponsorTier,
  };
  const projectedStadiumIncomeMinor = calculateTicketIncome(matchSettings, 'CHAMPIONSHIP') * 2;
  const projectedSponsorIncomeMinor = currentSponsor?.contractType === 'WIN_BONUS'
    ? currentSponsor.seasonIncomeMinor
    : finance.sponsorMonthlyIncomeMinor;

  return calculateFinanceOverview({
    budgetMinor: finance.budgetMinor,
    ledger: [],
    maintenanceMinor: finance.stadiumMaintenanceCostMinor,
    projectedBaseRevenueMinor: finance.monthlyRevenueBase,
    projectedSponsorIncomeMinor,
    projectedStadiumIncomeMinor,
    seasonSalaryDueMinor: finance.monthlySalaryBill,
  });
}

function resolveTicketSettings(finance: ManagerInboxFinanceContext): TicketSettings {
  const defaults = defaultTicketSettings({
    divisionLevel: finance.divisionLevel,
    stadiumTicketPriceMinor: finance.stadiumTicketPriceMinor,
  });

  return {
    algeriaCupTicketPriceMinor: finance.algeriaCupTicketPriceMinor || defaults.algeriaCupTicketPriceMinor,
    championshipTicketPriceMinor: finance.championshipTicketPriceMinor || defaults.championshipTicketPriceMinor,
    wilayaCupTicketPriceMinor: finance.wilayaCupTicketPriceMinor || defaults.wilayaCupTicketPriceMinor,
  };
}

function resolveMatchBonuses(finance: ManagerInboxFinanceContext): MatchBonusSettings {
  const defaults = defaultMatchBonuses({
    divisionLevel: finance.divisionLevel,
  });

  return {
    drawBonusMinor: finance.matchDrawBonusMinor ?? defaults.drawBonusMinor,
    winBonusMinor: finance.matchWinBonusMinor ?? defaults.winBonusMinor,
  };
}

function buildPlayerMessages(player: ManagerInboxPlayerContext, teamOverall: number, playedMatchCount: number, now: Date): ManagerInboxDraft[] {
  const drafts: ManagerInboxDraft[] = [];
  const playerName = player.displayName;
  const personality = player.personality;

  if (player.morale <= 35) {
    const moraleBody = getMoraleBodyByPersonality(playerName, personality);
    drafts.push({
      actionLabel: 'Calmer joueur',
      body: moraleBody,
      category: 'PLAYER_MORALE',
      createdAt: now,
      fingerprint: `player-morale:${player.id}`,
      metadata: {
        morale: player.morale,
        personality,
        playerId: player.id,
      },
      priority: 'HIGH',
      responseChoices: ['REASSURE_PLAYER', 'ENCOURAGE_PLAYER', 'WARN_PLAYER', 'DISMISS_CONCERN', 'ARCHIVE'],
      source: 'Vestiaire',
      summary: `Moral ${player.morale}%. Le joueur demande une réponse rapide.`,
      title: `${playerName} veut quitter le groupe`,
    });
  }

  if (isGoodForm(player.form)) {
    drafts.push({
      actionLabel: 'Ouvrir contrat',
      body: `${playerName} est en très bonne forme et son entourage veut renégocier son statut salarial avant que d'autres clubs ne se positionnent.`,
      category: 'PLAYER_RAISE',
      createdAt: now,
      fingerprint: `player-raise:${player.id}`,
      metadata: {
        form: player.form,
        personality,
        playerId: player.id,
      },
      priority: 'MEDIUM',
      responseChoices: ['ACCEPT_RAISE', 'REJECT_RAISE', 'OPEN_NEGOTIATION', 'ARCHIVE'],
      source: 'Agent joueur',
      summary: `Forme ${formatForm(player.form)}. Demande d'augmentation à étudier.`,
      title: `${playerName} demande une augmentation`,
    });
  }

  if (isStrongBenchPlayer(player, teamOverall, playedMatchCount)) {
    const startingBody = getStartingBodyByPersonality(playerName, personality);
    drafts.push({
      actionLabel: 'Voir effectif',
      body: startingBody,
      category: 'PLAYER_STARTING',
      createdAt: now,
      fingerprint: `player-starting:${player.id}`,
      metadata: {
        matchesPlayedThisDivisionCycle: player.matchesPlayedThisDivisionCycle,
        overall: player.overall,
        personality,
        playerId: player.id,
      },
      priority: 'MEDIUM',
      responseChoices: ['PROMISE_STARTING', 'DELAY_STARTING', 'DEMAND_TRAINING', 'ENCOURAGE_PLAYER', 'ARCHIVE'],
      source: 'Vestiaire',
      summary: `GEN ${player.overall}, ${player.matchesPlayedThisDivisionCycle} match(s) joué(s) sur le cycle.`,
      title: `${playerName} veut être titulaire`,
    });
  }

  const daysToExpiry = getContractDaysToExpiry(player, now);
  if (daysToExpiry !== null && daysToExpiry >= 0 && daysToExpiry <= contractAlertDays) {
    drafts.push({
      actionLabel: 'Renouveler',
      body: `Le contrat de ${playerName} arrive bientôt à expiration. Sans prolongation, le joueur peut entrer dans une zone de négociation défavorable au club.`,
      category: 'CONTRACT',
      createdAt: now,
      fingerprint: `player-contract:${player.id}`,
      metadata: {
        daysToExpiry,
        personality,
        playerId: player.id,
        salaryMinor: player.contract?.salaryMinor ?? 0,
      },
      priority: daysToExpiry <= 60 ? 'HIGH' : 'MEDIUM',
      responseChoices: ['OPEN_NEGOTIATION', 'ARCHIVE'],
      source: 'Administration',
      summary: `Fin de contrat dans ${daysToExpiry} jour(s). Salaire actuel ${formatMoney(player.contract?.salaryMinor ?? 0)}.`,
      title: `Contrat de ${playerName} arrive à expiration`,
    });
  }

  return drafts;
}

function getMoraleBodyByPersonality(playerName: string, personality: string): string {
  switch (personality) {
    case 'REBEL':
      return `${playerName} est furieux et ne se gêne pas pour le faire savoir au vestiaire. Il menace ouvertement de forcer un départ si rien ne change.`;
    case 'SENSITIVE':
      return `${playerName} semble abattu et se referme sur lui-même. L'ambiance autour de lui s'alourdit, il a besoin d'un geste fort.`;
    case 'STAR':
      return `${playerName} estime ne pas être traité à sa juste valeur. Son entourage commence à parler de mécontentement dans la presse.`;
    case 'LEADER':
      return `${playerName} prend la parole au vestiaire pour exprimer ses doutes. En tant que leader, ses mots résonnent dans tout le groupe.`;
    case 'AMBITIOUS':
      return `${playerName} veut progresser et sent que le projet sportif ne correspond plus à ses ambitions. Il demande des garanties.`;
    case 'PROMISING':
      return `${playerName} est jeune et fragile mentalement. Il doute de sa place et a besoin d'être rassuré sur son avenir au club.`;
    case 'PROFESSIONAL':
    default:
      return `${playerName} estime que sa situation sportive n'avance pas et envisage de quitter le groupe si aucune discussion n'est ouverte.`;
  }
}

function getStartingBodyByPersonality(playerName: string, personality: string): string {
  switch (personality) {
    case 'REBEL':
      return `${playerName} est agacé de rester sur le banc. Il conteste publiquement vos choix et met la pression devant les autres joueurs.`;
    case 'SENSITIVE':
      return `${playerName} vit mal son statut de remplaçant. Il s'isole du groupe et son moral baisse de jour en jour.`;
    case 'STAR':
      return `${playerName} estime que son talent mérite une place de titulaire. Il considère comme un manque de respect de ne pas jouer.`;
    case 'LEADER':
      return `${playerName} demande calmement une explication sur sa non-titularisation. Le vestiaire attend votre réponse.`;
    case 'AMBITIOUS':
      return `${playerName} veut prouver qu'il a le niveau. Il demande une chance de montrer ce qu'il vaut sur le terrain.`;
    case 'PROMISING':
      return `${playerName} rêve de sa première titularisation. Il travaille dur à l'entraînement et attend un signal de votre part.`;
    case 'PROFESSIONAL':
    default:
      return `${playerName} pense avoir le niveau pour commencer les matchs. Il demande une titularisation ou un plan clair sur sa place.`;
  }
}

export function buildManagerInboxView(
  messages: ManagerInboxMessage[],
  responseEffect: ManagerInboxResponseEffect | null = null,
): ManagerInboxView {
  const sortedMessages = messages.slice().sort(compareMessages);

  return {
    items: sortedMessages,
    playerCount: sortedMessages.filter((item) => isPlayerCategory(item.category)).length,
    responseEffect,
    socialCount: sortedMessages.filter((item) => item.category === 'FRIENDLY' || item.category === 'SOCIAL').length,
    unreadCount: sortedMessages.filter((item) => !item.readAt).length,
    urgentCount: sortedMessages.filter((item) => item.priority === 'HIGH' && !item.readAt).length,
  };
}

export function computePersonalityEffect(
  baseDelta: number,
  personality: string,
  action: ManagerInboxResponseAction,
): { adjustedDelta: number; reactionText: string; teamEffect?: string } {
  const isPositive = baseDelta >= 0;

  switch (personality) {
    case 'PROFESSIONAL': {
      const adjustedDelta = Math.round(baseDelta * 0.7);
      return {
        adjustedDelta,
        reactionText: getReactionText('PROFESSIONAL', action, isPositive),
      };
    }
    case 'LEADER': {
      const bonus = isPositive ? 2 : 0;
      const adjustedDelta = baseDelta + bonus;
      const teamEffect = !isPositive
        ? 'Le vestiaire murmure. Le capitaine n\'est pas content.'
        : undefined;
      return {
        adjustedDelta,
        reactionText: getReactionText('LEADER', action, isPositive),
        teamEffect,
      };
    }
    case 'AMBITIOUS': {
      const multiplier = isPositive ? 1.4 : 1.2;
      const adjustedDelta = Math.round(baseDelta * multiplier);
      return {
        adjustedDelta,
        reactionText: getReactionText('AMBITIOUS', action, isPositive),
      };
    }
    case 'SENSITIVE': {
      const adjustedDelta = Math.round(baseDelta * 1.5);
      return {
        adjustedDelta,
        reactionText: getReactionText('SENSITIVE', action, isPositive),
      };
    }
    case 'REBEL': {
      const oppositeChance = Math.random() < 0.25;
      if (oppositeChance) {
        const flippedDelta = -baseDelta;
        return {
          adjustedDelta: flippedDelta,
          reactionText: 'Contre toute attente, le joueur prend la critique comme un défi.',
        };
      }
      const multiplier = isPositive ? 1.0 : 1.2;
      const adjustedDelta = Math.round(baseDelta * multiplier);
      return {
        adjustedDelta,
        reactionText: getReactionText('REBEL', action, isPositive),
      };
    }
    case 'STAR': {
      if (isPositive && baseDelta > 0) {
        const adjustedDelta = Math.round(baseDelta * 1.5);
        return {
          adjustedDelta,
          reactionText: getReactionText('STAR', action, true),
        };
      }
      if (!isPositive) {
        const adjustedDelta = Math.round(baseDelta * 1.4);
        return {
          adjustedDelta,
          reactionText: getReactionText('STAR', action, false),
        };
      }
      // ARCHIVE or neutral (baseDelta === 0) => passive -3
      return {
        adjustedDelta: -3,
        reactionText: 'Le joueur se sent ignoré. Son ego en prend un coup.',
      };
    }
    case 'PROMISING': {
      if (isPositive) {
        const adjustedDelta = Math.round(baseDelta * 1.6);
        return {
          adjustedDelta,
          reactionText: getReactionText('PROMISING', action, true),
        };
      }
      const adjustedDelta = Math.round(baseDelta * 1.3);
      return {
        adjustedDelta,
        reactionText: getReactionText('PROMISING', action, false),
      };
    }
    default: {
      return {
        adjustedDelta: baseDelta,
        reactionText: isPositive ? 'Le joueur apprécie votre réponse.' : 'Le joueur est déçu.',
      };
    }
  }
}

function getReactionText(personality: string, action: ManagerInboxResponseAction, isPositive: boolean): string {
  const reactions: Record<string, Record<string, string>> = {
    PROFESSIONAL: {
      ACCEPT_RAISE: 'Hoche la tête. "Merci, c\'est juste."',
      ARCHIVE: 'Accepte sans commentaire.',
      DELAY_STARTING: '"D\'accord coach, je reste prêt." Il retourne s\'entraîner.',
      DEMAND_TRAINING: '"Compris, coach. Je vais travailler." Il accepte sans broncher.',
      DISMISS_CONCERN: 'Encaisse la réponse. "Compris, je me concentre sur le terrain."',
      ENCOURAGE_PLAYER: 'Merci coach, je continue sur cette lancée.',
      FINE_PLAYER: 'Accepte la sanction en silence. "Compris, coach."',
      OPEN_NEGOTIATION: '"Parlons-en calmement." Il s\'assoit et écoute.',
      PROMISE_STARTING: '"Merci coach, je serai prêt." Il retourne au travail sans émotion.',
      REASSURE_PLAYER: '"Merci coach." Il reprend l\'entraînement avec discipline.',
      REJECT_RAISE: 'Accepte la décision sans protester. "Je comprends la situation du club."',
      WARN_PLAYER: 'Écoute attentivement. "Je ferai mieux, coach."',
    },
    LEADER: {
      ACCEPT_RAISE: 'Sourit. "Merci, je vais continuer à montrer l\'exemple."',
      ARCHIVE: 'Prend note et informe les coéquipiers.',
      DELAY_STARTING: '"Je comprends, mais l\'équipe a besoin de ses meilleurs éléments."',
      DEMAND_TRAINING: '"Je vais leur montrer comment travailler." Il tire le groupe vers le haut.',
      DISMISS_CONCERN: 'Visage fermé. Il se tourne vers le groupe et partage sa frustration.',
      ENCOURAGE_PLAYER: 'Se redresse fièrement. "Je transmettrai ce message au groupe."',
      FINE_PLAYER: 'Encaisse avec dignité. "C\'est justifié. Je parlerai au groupe."',
      OPEN_NEGOTIATION: '"Trouvons un accord pour le bien du club."',
      PROMISE_STARTING: '"Je serai là pour le groupe. Vous pouvez compter sur moi."',
      REASSURE_PLAYER: 'Rassuré, il galvanise le vestiaire. "Le coach est avec nous."',
      REJECT_RAISE: 'Déçu mais digne. "Le groupe passe avant tout."',
      WARN_PLAYER: 'Accepte la remarque. "Je vais rectifier ça, pour le groupe."',
    },
    AMBITIOUS: {
      ACCEPT_RAISE: 'Les yeux brillent. "C\'est une reconnaissance de mon travail!"',
      ARCHIVE: 'Impatient, il attend une vraie réponse.',
      DELAY_STARTING: '"Je ne lâcherai pas. Je vais prouver que j\'ai ma place."',
      DEMAND_TRAINING: '"Dites-moi exactement ce que je dois améliorer, je le ferai."',
      DISMISS_CONCERN: '"Vous ne voyez pas mon potentiel?" Frustration visible.',
      ENCOURAGE_PLAYER: 'Galvanisé! "Je vais tout donner pour être le meilleur!"',
      FINE_PLAYER: '"C\'est injuste! Je donne tout pour ce club!" Colère motivée.',
      OPEN_NEGOTIATION: '"C\'est le moment de construire quelque chose de grand ensemble."',
      PROMISE_STARTING: '"Enfin! Je vais vous montrer ce que je vaux!" Motivation décuplée.',
      REASSURE_PLAYER: 'Remotivé. "Je savais que vous croyiez en moi."',
      REJECT_RAISE: '"Comment est-ce que je peux progresser si on ne me valorise pas?"',
      WARN_PLAYER: 'Serre les dents. "Je vais vous prouver que vous avez tort."',
    },
    SENSITIVE: {
      ACCEPT_RAISE: 'Les larmes aux yeux. "Merci, ça compte beaucoup pour moi."',
      ARCHIVE: 'Se sent ignoré et se replie sur lui-même.',
      DELAY_STARTING: 'Le joueur baisse les yeux, visiblement blessé par l\'attente.',
      DEMAND_TRAINING: 'Tête baissée, il quitte le bureau sans dire un mot.',
      DISMISS_CONCERN: 'Le joueur se mord la lèvre, au bord des larmes. Il se sent invisible.',
      ENCOURAGE_PLAYER: 'Visiblement ému. "Merci coach, ça me touche beaucoup."',
      FINE_PLAYER: 'Effondré. Le joueur quitte le bureau les larmes aux yeux.',
      OPEN_NEGOTIATION: 'Soulagé, il murmure un "merci" en quittant le bureau.',
      PROMISE_STARTING: 'Sourit timidement. "Merci coach, je ne vous décevrai pas."',
      REASSURE_PLAYER: 'Visiblement soulagé, il retient un sourire. "Merci coach."',
      REJECT_RAISE: 'Le joueur baisse les yeux, visiblement touché par vos mots.',
      WARN_PLAYER: 'Le joueur baisse les yeux, visiblement touché par vos mots.',
    },
    REBEL: {
      ACCEPT_RAISE: '"C\'est normal. J\'aurais dû l\'avoir avant."',
      ARCHIVE: 'Lève les yeux au ciel. "Comme d\'habitude, on m\'ignore."',
      DELAY_STARTING: '"Pfff... encore des excuses." Il claque la porte.',
      DEMAND_TRAINING: '"Vous pensez que je bosse pas assez? Regardez les autres d\'abord."',
      DISMISS_CONCERN: '"C\'est ça, ignorez-moi. On verra qui a raison." Ton menaçant.',
      ENCOURAGE_PLAYER: 'Ouais, c\'est bien beau les mots, montre-moi sur le terrain.',
      FINE_PLAYER: '"Vous avez aucun droit!" Il sort du bureau en claquant la porte.',
      OPEN_NEGOTIATION: '"Il était temps que vous m\'écoutiez." Ton provocateur.',
      PROMISE_STARTING: '"On verra si c\'est pas encore du vent." Méfiance affichée.',
      REASSURE_PLAYER: '"Les mots c\'est bien, les actes c\'est mieux." Sceptique.',
      REJECT_RAISE: '"C\'est une blague?! Je me défonce et voilà ma récompense?"',
      WARN_PLAYER: 'Le joueur secoue la tête, agacé. "Vous pouvez pas me parler comme ça."',
    },
    STAR: {
      ACCEPT_RAISE: '"C\'est la moindre des choses pour un joueur de mon niveau."',
      ARCHIVE: 'Se sent ignoré. Son ego en prend un coup.',
      DELAY_STARTING: '"Moi, sur le banc? Vous réalisez qui je suis?"',
      DEMAND_TRAINING: '"Moi? M\'entraîner plus? Vous ne voyez pas mon talent?"',
      DISMISS_CONCERN: '"Vous ne me respectez pas. Tout le stade me soutient, pas vous."',
      ENCOURAGE_PLAYER: 'Sourire satisfait. "Enfin quelqu\'un qui reconnaît ma valeur."',
      FINE_PLAYER: 'Furieux! "Vous n\'avez aucun droit de me traiter comme ça! Je suis le meilleur ici!"',
      OPEN_NEGOTIATION: '"Il est temps qu\'on parle de mon vrai statut dans ce club."',
      PROMISE_STARTING: '"C\'est logique. Le public vient pour me voir jouer."',
      REASSURE_PLAYER: '"Évidemment que je suis important. Mais j\'apprécie que vous le disiez."',
      REJECT_RAISE: '"Inacceptable! Un joueur de ma classe mérite mieux que ça!"',
      WARN_PLAYER: '"Vous n\'avez aucune idée de ce que j\'apporte ici." Furieux.',
    },
    PROMISING: {
      ACCEPT_RAISE: 'Sourire radieux. "Merci! Je vais travailler encore plus dur!"',
      ARCHIVE: 'Attend patiemment, plein d\'espoir.',
      DELAY_STARTING: '"D\'accord... je vais continuer à bosser." Déçu mais déterminé.',
      DEMAND_TRAINING: '"Je vais tout donner!" Il court vers le terrain d\'entraînement.',
      DISMISS_CONCERN: 'Tête baissée. "Je pensais que vous croyiez en mon potentiel..."',
      ENCOURAGE_PLAYER: 'Les yeux brillent. "Merci coach! Je ne vous décevrai jamais!"',
      FINE_PLAYER: 'Choqué et au bord des larmes. "Je suis désolé, je ferai mieux, promis..."',
      OPEN_NEGOTIATION: '"Merci de me donner cette chance, coach!"',
      PROMISE_STARTING: '"Vraiment?! Merci coach, je vais tout donner!" Surexcité.',
      REASSURE_PLAYER: '"Merci de croire en moi, coach." Un sourire plein d\'espoir.',
      REJECT_RAISE: '"Je comprends... je vais prouver que je mérite mieux." Déterminé.',
      WARN_PLAYER: 'Tête baissée, il murmure "Pardon coach" en quittant la pièce.',
    },
  };

  const personalityReactions = reactions[personality];
  if (personalityReactions && personalityReactions[action]) {
    return personalityReactions[action];
  }

  return isPositive ? 'Le joueur apprécie votre réponse.' : 'Le joueur est déçu par votre décision.';
}

function isGoodForm(form: number) {
  return form >= 80 || (form <= 10 && form >= 8);
}

function formatForm(form: number) {
  return form <= 10 ? `${form}/10` : `${form}/100`;
}

function isStrongBenchPlayer(player: ManagerInboxPlayerContext, teamOverall: number, playedMatchCount: number) {
  if (player.matchesPlayedThisDivisionCycle >= Math.max(3, Math.floor(playedMatchCount * 0.4))) {
    return false;
  }
  if (playedMatchCount < 3) {
    return false;
  }
  const hasGoodLevel = player.overall >= Math.max(0, teamOverall - 3);
  const isReallyBenched = player.matchesPlayedThisDivisionCycle <= Math.floor(playedMatchCount * 0.2);
  const hasDecentForm = isGoodStartingForm(player.form);
  const isUnhappy = player.morale <= 55;
  return hasGoodLevel && isReallyBenched && (hasDecentForm || isUnhappy);
}

function getContractDaysToExpiry(player: ManagerInboxPlayerContext, now: Date) {
  if (!player.contract) return null;

  return Math.ceil((player.contract.expiresAt.getTime() - now.getTime()) / dayMs);
}

function getOpponentName(
  match: NonNullable<ManagerInboxContext['nextMatch']>,
  clubId: string,
  clubName: string,
) {
  if (match.homeClubId === clubId || match.homeClubName === clubName) return match.awayClubName;
  if (match.awayClubId === clubId || match.awayClubName === clubName) return match.homeClubName;
  return match.awayClubName || match.homeClubName;
}

function getOpponentManagerName(
  match: NonNullable<ManagerInboxContext['nextMatch']>,
  clubId: string,
  clubName: string,
) {
  if (match.homeClubId === clubId || match.homeClubName === clubName) return match.awayManagerName;
  if (match.awayClubId === clubId || match.awayClubName === clubName) return match.homeManagerName;
  return match.awayManagerName ?? match.homeManagerName;
}

function compareMessages(left: ManagerInboxMessage, right: ManagerInboxMessage) {
  const priorityDiff = getPriorityRank(right.priority) - getPriorityRank(left.priority);
  if (priorityDiff !== 0) return priorityDiff;

  return right.createdAt.getTime() - left.createdAt.getTime();
}

function getPriorityRank(priority: ManagerInboxPriority) {
  if (priority === 'HIGH') return 3;
  if (priority === 'MEDIUM') return 2;
  return 1;
}

function isPlayerCategory(category: ManagerInboxCategory) {
  return (
    category === 'CONTRACT' ||
    category === 'DISCIPLINE' ||
    category === 'PLAYER_MORALE' ||
    category === 'PLAYER_RAISE' ||
    category === 'PLAYER_STARTING' ||
    category === 'TEAM_MORALE'
  );
}

function formatMoney(value: number) {
  return `${Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} DZD`;
}

function formatSignedMoney(value: number) {
  const prefix = value >= 0 ? '+' : '-';
  return `${prefix}${formatMoney(Math.abs(value))}`;
}

function isGoodStartingForm(form: number) {
  return form >= 70 || (form <= 10 && form >= 7);
}

type PromiseEvaluation = {
  draft: ManagerInboxDraft;
  moraleDelta: number;
  playerId: string;
  promiseId: string;
  status: ManagerPlayerPromiseStatus;
};

function buildPromiseOutcomeMessages(
  context: ManagerInboxContext,
  promises: ManagerPlayerPromise[],
  now: Date,
): PromiseEvaluation[] {
  const evaluations: PromiseEvaluation[] = [];

  for (const promise of promises) {
    const player = context.players.find((item) => item.id === promise.playerId);
    if (!player) {
      continue;
    }

    const isDue = promise.dueMatchday !== null && context.playedMatchCount >= promise.dueMatchday;
    if (!isDue && promise.status === 'PENDING') {
      continue;
    }

    const kept =
      promise.status === 'KEPT_NOTIFIED' ||
      (promise.status === 'PENDING' && player.matchesPlayedThisDivisionCycle > promise.baselineMatchesPlayed);
    const status: ManagerPlayerPromiseStatus = kept ? 'KEPT_NOTIFIED' : 'BROKEN_NOTIFIED';
    const moraleDelta = promise.status === 'PENDING' ? (kept ? 6 : -12) : 0;
    const fingerprint = kept ? `promise-kept:${promise.id}` : `promise-broken:${promise.id}`;

    evaluations.push({
      draft: {
        actionLabel: kept ? 'Féliciter' : 'Répondre au joueur',
        body: kept
          ? `${player.displayName} a apprécié que vous teniez votre parole. Le vestiaire retient que les promesses du manager comptent.`
          : `${player.displayName} estime que vous lui avez promis une chance sans la lui donner. Il se sent trahi et attend une explication claire.`,
        category: 'PLAYER_MORALE',
        createdAt: now,
        fingerprint,
        generatedBy: 'PROMISE_OUTCOME',
        metadata: {
          outcome: kept ? 'KEPT' : 'BROKEN',
          playerId: player.id,
          promiseId: promise.id,
        },
        priority: kept ? 'LOW' : 'HIGH',
        source: 'Vestiaire',
        summary: kept ? 'Promesse tenue, moral en hausse.' : 'Promesse non tenue, moral en baisse.',
        title: kept ? `${player.displayName} remercie le manager` : `${player.displayName} dit que vous avez menti`,
      },
      moraleDelta,
      playerId: player.id,
      promiseId: promise.id,
      status,
    });
  }

  return evaluations;
}

function getMessagePlayerId(message: ManagerInboxMessage) {
  const metadata = getMetadataObject(message.metadata);
  const playerId = metadata?.playerId;

  return typeof playerId === 'string' ? playerId : null;
}

function getMetadataObject(metadata: ManagerInboxMessage['metadata']) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return null;
  }

  return metadata as Record<string, unknown>;
}
