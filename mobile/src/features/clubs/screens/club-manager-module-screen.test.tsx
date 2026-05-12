import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { PropsWithChildren } from 'react';
import * as ReactNative from 'react-native';

import { getMyClub } from '@/features/clubs/api/clubs-api';
import { getMySeason } from '@/features/competitions/api/competitions-api';
import { getMyClubFacilities } from '@/features/facilities/api/facilities-api';
import {
  chooseFinanceSponsor,
  getMyClubFinance,
  updateFinanceMatchBonuses,
  updateFinanceTicketSettings,
} from '@/features/finances/api/finances-api';
import { getMyDivisionNews } from '@/features/news/api/news-api';
import { getManagerInbox, markManagerInboxRead, respondToManagerInboxMessage } from '@/features/notifications/manager-inbox-api';
import { getMySquad } from '@/features/squad/api/squad-api';
import { getMyClubTrophies } from '@/features/trophies/api/trophies-api';
import {
  createTransferNegotiation,
  getTransferMarket,
  listTransferNegotiations,
  respondTransferNegotiationAsSeller,
  sendTransferNegotiationOffer,
} from '@/features/transfers/api/transfers-api';

import {
  ClubManagerAchievementsScreen,
  ClubManagerContractsScreen,
  ClubManagerFinanceScreen,
  ClubManagerMailScreen,
  ClubManagerStatisticsScreen,
  ClubManagerTransfersScreen,
  ClubManagerTrophiesScreen,
} from './club-manager-module-screen';

jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    push: jest.fn(),
  },
  useLocalSearchParams: jest.fn(() => ({})),
}));

jest.mock('@/features/clubs/api/clubs-api', () => ({
  getMyClub: jest.fn(),
}));

jest.mock('@/features/competitions/api/competitions-api', () => ({
  getMySeason: jest.fn(),
}));

jest.mock('@/features/facilities/api/facilities-api', () => ({
  getMyClubFacilities: jest.fn(),
}));

jest.mock('@/features/finances/api/finances-api', () => ({
  chooseFinanceSponsor: jest.fn(),
  getMyClubFinance: jest.fn(),
  updateFinanceMatchBonuses: jest.fn(),
  updateFinanceTicketSettings: jest.fn(),
}));

jest.mock('@/features/news/api/news-api', () => ({
  getMyDivisionNews: jest.fn(),
}));

jest.mock('@/features/notifications/manager-inbox-api', () => {
  const actual = jest.requireActual('@/features/notifications/manager-inbox-api');
  return {
    ...actual,
    getManagerInbox: jest.fn(),
    markManagerInboxRead: jest.fn(),
    respondToManagerInboxMessage: jest.fn(),
  };
});

jest.mock('@/features/squad/api/squad-api', () => ({
  getMySquad: jest.fn(),
}));

jest.mock('@/features/trophies/api/trophies-api', () => ({
  getMyClubTrophies: jest.fn(),
}));

jest.mock('@/features/transfers/api/transfers-api', () => ({
  createTransferNegotiation: jest.fn(),
  getTransferMarket: jest.fn(),
  listTransferNegotiations: jest.fn(),
  respondTransferNegotiationAsSeller: jest.fn(),
  sendTransferNegotiationOffer: jest.fn(),
}));

function TestProviders({ children }: PropsWithChildren) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        gcTime: Infinity,
        retry: false,
      },
    },
  });

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('club manager module screens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 390,
      scale: 1,
      width: 844,
    });
    jest.spyOn(ReactNative.Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      const confirmButton = buttons?.find((button) => button.style !== 'cancel');
      confirmButton?.onPress?.();
    });

    jest.mocked(getMyClub).mockResolvedValue({
      club: {
        awayKitId: 'away-01',
        budgetMinor: 42_500_000,
        city: 'Bejaia',
        crestId: 'crest-01',
        divisionName: 'Ligue Wilaya Béjaïa - Groupe 1',
        economySummary: {
          budgetMinor: 42_500_000,
          maintenanceMinor: 1_250_000,
          monthlyIncomeMinor: 2_100_000,
          monthlyRevenueBase: 2_300_000,
          monthlySalaryBill: 1_350_000,
          netBalanceMinor: 8_400_000,
          payrollPressureCycles: 0,
          sponsorIncomeMinor: 900_000,
          sponsorTier: 'LOCAL',
          stadiumCapacity: 21_500,
          stadiumIncomeMinor: 1_800_000,
          stadiumTicketPriceMinor: 410,
          transferPressure: 18,
        },
        foundedAt: '2026-04-28T20:00:00.000Z',
        homeKitId: 'home-01',
        id: 'club-1',
        name: 'Bejaia FC',
        needsInterview: false,
        squadAverageOverall: 61,
        stadiumName: 'Stade de Bejaia',
        teamOverall: 63,
        ultrasName: 'Ultras Bejaia',
        wilaya: 'Bejaia',
      },
    });
    jest.mocked(getMyClubFinance).mockResolvedValue({
      finance: {
        activeCupTicket: {
          key: 'wilayaCupTicketPriceMinor',
          label: 'Coupe Wilaya',
          priceMinor: 520,
        },
        accounting: {
          budgetMinor: 42_500_000,
          ledgerExpenseMinor: 420_000,
          ledgerNetMinor: 1_200_000,
          ledgerRevenueMinor: 1_620_000,
          maintenanceMinor: 1_250_000,
          projectedBaseRevenueMinor: 2_300_000,
          projectedExpenseBeforeSalaryMinor: 1_250_000,
          projectedNetAfterSeasonSalaryMinor: 7_050_000,
          projectedNetBeforeSalaryMinor: 8_400_000,
          projectedRevenueMinor: 9_650_000,
          projectedSponsorIncomeMinor: 900_000,
          projectedStadiumIncomeMinor: 1_800_000,
          seasonSalaryDueMinor: 1_350_000,
        },
        club: {
          id: 'club-1',
          name: 'Bejaia FC',
        },
        matchBonuses: {
          drawBonusMinor: 80_000,
          winBonusMinor: 180_000,
        },
        recentTransactions: [
          {
            amountMinor: 1_800_000,
            clubId: 'club-1',
            createdAt: '2026-05-01T10:00:00.000Z',
            id: 'txn-1',
            label: 'Recette billetterie',
            type: 'REVENUE',
          },
        ],
        sponsors: {
          availableOffers: [
            {
              contractType: 'SEASON',
              description: 'Contrat simple et sécurisé pour tenir les salaires.',
              guaranteedIncomeMinor: 4_900_000,
              id: 'MOBILIZ',
              name: 'Mobiliz',
              payoutLabel: 'Contrat saison',
              reputationRequired: 0,
              recurringIncomeMinor: 0,
              riskLabel: 'Stable',
              seasonIncomeMinor: 4_900_000,
              signingBonusMinor: 200_000,
              tier: 'SEASON',
              winBonusMinor: 0,
            },
            {
              contractType: 'WEEKLY',
              description: 'Versement régulier pour lisser les charges.',
              guaranteedIncomeMinor: 5_600_000,
              id: 'SONATRAK',
              name: 'Sonatrak',
              payoutLabel: 'Versement régulier',
              reputationRequired: 10,
              recurringIncomeMinor: 215_000,
              riskLabel: 'Régulier',
              seasonIncomeMinor: 5_600_000,
              signingBonusMinor: 170_000,
              tier: 'STABLE',
              winBonusMinor: 0,
            },
            {
              contractType: 'WIN_BONUS',
              description: 'Prime à chaque victoire officielle.',
              expectedWins: 6,
              guaranteedIncomeMinor: 0,
              id: 'CIVITAF',
              name: 'Civitaf',
              payoutLabel: 'Prime par victoire',
              reputationRequired: 18,
              recurringIncomeMinor: 0,
              riskLabel: 'Performance',
              seasonIncomeMinor: 6_000_000,
              signingBonusMinor: 90_000,
              tier: 'PERFORMANCE',
              winBonusMinor: 1_000_000,
            },
          ],
          contractExpiresAt: null,
          contractLocked: false,
          current: null,
        },
        ticketSettings: {
          algeriaCupTicketPriceMinor: 700,
          championshipTicketPriceMinor: 410,
          wilayaCupTicketPriceMinor: 520,
        },
        guidance: {
          matchBonusBounds: {
            draw: { maxMinor: 90_000, minMinor: 0, recommendedMinor: 80_000 },
            win: { maxMinor: 260_000, minMinor: 0, recommendedMinor: 180_000 },
          },
          rewards: {
            algeriaCupWinnerMinor: 3_000_000,
            championMinor: 5_000_000,
            promotionMinor: 0,
            runnerUpMinor: 3_200_000,
            thirdPlaceMinor: 2_000_000,
            wilayaCupWinnerMinor: 220_000,
          },
          ticketBounds: {
            algeriaCup: { maxMinor: 950, minMinor: 350, recommendedMinor: 700 },
            championship: { maxMinor: 700, minMinor: 250, recommendedMinor: 410 },
            wilayaCup: { maxMinor: 650, minMinor: 220, recommendedMinor: 520 },
          },
          transferPlan: {
            averageTargetPlayerValueMinor: 2_980_000,
            maxSuggestedSignings: 5,
            safeTransferBudgetMinor: 14_900_000,
            safetyReserveMinor: 3_240_000,
          },
        },
      },
    });
    jest.mocked(chooseFinanceSponsor).mockImplementation(() => getMyClubFinance());
    jest.mocked(updateFinanceTicketSettings).mockImplementation(() => getMyClubFinance());
    jest.mocked(updateFinanceMatchBonuses).mockImplementation(() => getMyClubFinance());
    jest.mocked(getMyClubTrophies).mockResolvedValue({
      trophies: {
        club: {
          id: 'club-1',
          name: 'Bejaia FC',
        },
        recent: [
          {
            detail: 'Champion Wilaya - Saison 1 2026',
            id: 'trophy-1',
            seasonName: 'Saison 1 2026',
            title: 'Champion Wilaya',
            type: 'CHAMPION_WILAYA',
            wonAt: '2026-06-01T12:00:00.000Z',
          },
        ],
        totals: {
          all: 1,
          championships: 1,
          cups: 0,
        },
        trophies: [
          {
            assetKey: 'champion-wilaya',
            category: 'CHAMPIONSHIP',
            count: 1,
            label: 'Champion Wilaya',
            order: 10,
            type: 'CHAMPION_WILAYA',
          },
          {
            assetKey: 'champion-regional',
            category: 'CHAMPIONSHIP',
            count: 0,
            label: 'Champion Régional',
            order: 30,
            type: 'CHAMPION_REGIONAL',
          },
          {
            assetKey: 'cup-centre',
            category: 'CUP',
            count: 0,
            label: 'Coupe Centre',
            order: 130,
            type: 'CUP_CENTRE',
          },
          {
            assetKey: 'cup-wilaya',
            category: 'CUP',
            count: 0,
            label: 'Coupe Wilaya',
            order: 110,
            type: 'CUP_WILAYA',
          },
        ],
      },
    });
    jest.mocked(getMySquad).mockResolvedValue({
      players: [
        playerFixture('p-1', 'Karim Bouali', 'ST', 67, 78, 21, 420_000, '2026-08-30T00:00:00.000Z', {
          morale: 28,
        }),
        playerFixture('p-2', 'Yanis Haddad', 'LW', 62, 82, 19, 320_000, '2027-06-30T00:00:00.000Z', {
          form: 9,
        }),
        playerFixture('p-3', 'Samir Amrane', 'CB', 59, 70, 29, 610_000, '2026-07-15T00:00:00.000Z', {
          matchesPlayedThisDivisionCycle: 0,
        }),
      ],
      teamOverall: 63,
    });
    jest.mocked(getTransferMarket).mockResolvedValue({
      transferMarket: {
        club: {
          id: 'club-1',
          name: 'Bejaia FC',
        },
        filters: {
          age: { max: 29, min: 22 },
          overall: { max: 64, min: 58 },
          positions: ['CB', 'CM', 'LW'],
          potential: { max: 75, min: 69 },
          priceMinor: { max: 2_400_000, min: 1_600_000 },
          sources: ['ALL', 'FREE_AGENT', 'LISTED_BY_CLUB'],
        },
        players: [
          {
            affordability: 'BUDGET_OK',
            attributes: transferAttributesFixture({ crossing: 64, finishing: 57, pace: 68, passing: 66 }),
            age: 24,
            arrivalLabel: 'Arrivée au prochain mercato',
            arrivalMode: 'NEXT_WINDOW',
            clubName: null,
            contractExpiresAt: '2027-06-30T00:00:00.000Z',
            displayName: 'Nadir Aouali',
            id: 'free-1',
            negotiationStatusLabel: 'Négociation possible',
            overall: 61,
            position: 'CM',
            preferredFoot: 'LEFT',
            potential: 72,
            releaseClauseMinor: 2_560_000,
            salaryMinor: 160_000,
            source: 'FREE_AGENT',
            sourceLabel: 'Joueur libre',
            valueMinor: 1_600_000,
          },
          {
            affordability: 'BUDGET_OK',
            attributes: transferAttributesFixture({ heading: 67, pace: 59, strength: 70, tackling: 68 }),
            age: 27,
            arrivalLabel: 'Arrivée au prochain mercato',
            arrivalMode: 'NEXT_WINDOW',
            clubName: 'NC Bordj',
            contractExpiresAt: '2027-06-30T00:00:00.000Z',
            displayName: 'Fares Bellil',
            id: 'listed-1',
            negotiationStatusLabel: 'Négociation possible',
            overall: 64,
            position: 'CB',
            preferredFoot: 'RIGHT',
            potential: 69,
            releaseClauseMinor: 3_800_000,
            salaryMinor: 210_000,
            source: 'LISTED_BY_CLUB',
            sourceLabel: 'Mis en vente',
            valueMinor: 2_400_000,
          },
          {
            affordability: 'BUDGET_OK',
            attributes: transferAttributesFixture({ dribbling: 65, finishing: 61, pace: 71, technique: 64 }),
            age: 22,
            arrivalLabel: 'Arrivée au prochain mercato',
            arrivalMode: 'NEXT_WINDOW',
            clubName: null,
            contractExpiresAt: null,
            displayName: 'Islam Cherifi',
            id: 'released-1',
            negotiationStatusLabel: 'Négociation possible',
            overall: 58,
            position: 'LW',
            preferredFoot: 'BOTH',
            potential: 75,
            releaseClauseMinor: null,
            salaryMinor: 148_000,
            source: 'FREE_AGENT',
            sourceLabel: 'Joueur libre',
            valueMinor: 1_820_000,
          },
        ],
        summary: {
          availablePlayers: 3,
          averageTargetPlayerValueMinor: 2_800_000,
          freeAgents: 2,
          listedByClub: 1,
          maxSuggestedSignings: 3,
          retiredFiltered: 1,
          safeTransferBudgetMinor: 8_400_000,
          transferPressure: 14,
        },
        window: {
          arrivalLabel: 'Arrivée au prochain mercato',
          arrivalMode: 'NEXT_WINDOW',
          closesAt: null,
          code: 'CLOSED',
          currentWindowLabel: null,
          daysRemaining: null,
          isOpen: false,
          negotiationsAllowed: true,
          nextWindowClosesAt: '2026-05-22T00:00:00.000Z',
          nextWindowLabel: 'Mercato hivernal',
          nextWindowOpensAt: '2026-05-19T00:00:00.000Z',
        },
      },
    });
    jest.mocked(listTransferNegotiations).mockResolvedValue({
      negotiations: [],
    });
    jest.mocked(createTransferNegotiation).mockResolvedValue({
      negotiation: transferNegotiationFixture({
        id: 'neg-created',
        playerId: 'free-1',
        playerName: 'Nadir Aouali',
        sellerClubId: null,
        sellerClubName: null,
        status: 'WAITING_PLAYER',
      }),
    });
    jest.mocked(sendTransferNegotiationOffer).mockResolvedValue({
      negotiation: transferNegotiationFixture({
        id: 'neg-counter',
        playerId: 'free-1',
        playerName: 'Nadir Aouali',
        sellerClubId: null,
        sellerClubName: null,
        status: 'PLAYER_COUNTERED',
      }),
    });
    jest.mocked(respondTransferNegotiationAsSeller).mockResolvedValue({
      negotiation: transferNegotiationFixture({
        id: 'incoming-neg',
        playerId: 'listed-1',
        playerName: 'Fares Bellil',
        sellerClubId: 'club-1',
        sellerClubName: 'Bejaia FC',
        status: 'CLUB_COUNTERED',
      }),
    });
    jest.mocked(getMySeason).mockResolvedValue({
      currentMatchday: 4,
      division: {
        clubCount: 16,
        code: 'W-BEJ-1',
        id: 'division-1',
        level: 'WILAYA',
        name: 'Ligue Wilaya Béjaïa - Groupe 1',
        regionName: null,
        sector: null,
        wilayaName: 'Béjaïa',
      },
      nextMatch: {
        awayClubId: 'club-2',
        awayClubName: 'US Akbou',
        awayManagerName: null,
        awayScore: null,
        awayStarters: [],
        awayTeamOverall: 58,
        competitionType: 'CHAMPIONSHIP',
        cupRound: null,
        cupRoundName: null,
        homeClubId: 'club-1',
        homeClubName: 'Bejaia FC',
        homeManagerName: null,
        homeScore: null,
        homeStarters: [],
        homeTeamOverall: 63,
        id: 'match-1',
        isCurrentUserMatch: true,
        matchday: 4,
        playedAt: null,
        scheduledAt: '2026-05-06T20:00:00.000Z',
        stats: null,
        status: 'SCHEDULED',
        substitutions: [],
        summaryEvents: [],
      },
      recentForm: ['V', 'N', 'D'],
      scheduledMatches: [
        {
          awayClubId: 'club-2',
          awayClubName: 'US Akbou',
          awayManagerName: null,
          awayScore: 1,
          awayStarters: [],
          awayTeamOverall: 58,
          competitionType: 'CHAMPIONSHIP',
          cupRound: null,
          cupRoundName: null,
          homeClubId: 'club-1',
          homeClubName: 'Bejaia FC',
          homeManagerName: null,
          homeScore: 2,
          homeStarters: [],
          homeTeamOverall: 63,
          id: 'match-played-league',
          isCurrentUserMatch: true,
          matchday: 1,
          playedAt: '2026-05-01T21:40:00.000Z',
          scheduledAt: '2026-05-01T20:00:00.000Z',
          stats: {
            away: { fouls: 10, injuries: 0, possession: 46, redCards: 0, shots: 8, shotsOnTarget: 3, xG: 0.8, yellowCards: 2 },
            home: { fouls: 8, injuries: 0, possession: 54, redCards: 0, shots: 13, shotsOnTarget: 6, xG: 1.9, yellowCards: 1 },
          },
          status: 'PLAYED',
          substitutions: [],
          summaryEvents: [
            { clubId: 'club-1', description: 'Karim Bouali ouvre le score.', minute: 12, type: 'GOAL' },
            { clubId: 'club-2', description: 'US Akbou égalise.', minute: 51, type: 'GOAL' },
            { clubId: 'club-1', description: 'Yanis Haddad donne la victoire.', minute: 78, type: 'GOAL' },
          ],
        },
        {
          awayClubId: 'club-1',
          awayClubName: 'Bejaia FC',
          awayManagerName: null,
          awayScore: 0,
          awayStarters: [],
          awayTeamOverall: 63,
          competitionType: 'WILAYA_CUP',
          cupRound: 1,
          cupRoundName: 'Tour 1',
          homeClubId: 'club-7',
          homeClubName: 'JS Bejaia',
          homeManagerName: null,
          homeScore: 1,
          homeStarters: [],
          homeTeamOverall: 65,
          id: 'match-played-cup',
          isCurrentUserMatch: true,
          matchday: 2,
          playedAt: '2026-05-03T21:40:00.000Z',
          scheduledAt: '2026-05-03T20:00:00.000Z',
          stats: {
            away: { fouls: 13, injuries: 1, possession: 49, redCards: 1, shots: 9, shotsOnTarget: 2, xG: 0.7, yellowCards: 3 },
            home: { fouls: 11, injuries: 0, possession: 51, redCards: 0, shots: 10, shotsOnTarget: 4, xG: 1.2, yellowCards: 2 },
          },
          status: 'PLAYED',
          substitutions: [],
          summaryEvents: [
            { clubId: 'club-7', description: 'JS Bejaia marque en coupe.', minute: 66, type: 'GOAL' },
          ],
        },
        {
          awayClubId: 'club-8',
          awayClubName: 'RC Seddouk',
          awayManagerName: null,
          awayScore: 1,
          awayStarters: [],
          awayTeamOverall: 55,
          competitionType: 'FRIENDLY',
          cupRound: null,
          cupRoundName: null,
          homeClubId: 'club-1',
          homeClubName: 'Bejaia FC',
          homeManagerName: null,
          homeScore: 1,
          homeStarters: [],
          homeTeamOverall: 63,
          id: 'match-played-friendly',
          isCurrentUserMatch: true,
          matchday: 3,
          playedAt: '2026-05-04T19:40:00.000Z',
          scheduledAt: '2026-05-04T18:00:00.000Z',
          stats: {
            away: { fouls: 7, injuries: 0, possession: 44, redCards: 0, shots: 7, shotsOnTarget: 2, xG: 0.6, yellowCards: 1 },
            home: { fouls: 6, injuries: 0, possession: 56, redCards: 0, shots: 11, shotsOnTarget: 5, xG: 1.4, yellowCards: 0 },
          },
          status: 'PLAYED',
          substitutions: [],
          summaryEvents: [
            { clubId: 'club-1', description: 'Bejaia FC marque en amical.', minute: 34, type: 'GOAL' },
            { clubId: 'club-8', description: 'RC Seddouk égalise.', minute: 72, type: 'GOAL' },
          ],
        },
      ],
      season: {
        code: '2026',
        id: 'season-1',
        name: 'Saison 2026',
      },
      standings: [
        {
          clubId: 'club-9',
          clubName: 'Leader FC',
          drawn: 0,
          goalDifference: 7,
          goalsAgainst: 2,
          goalsFor: 9,
          isCurrentUserClub: false,
          isPromotionZone: true,
          isRelegationZone: false,
          lost: 0,
          played: 4,
          points: 12,
          position: 1,
          won: 4,
        },
        {
          clubId: 'club-1',
          clubName: 'Bejaia FC',
          drawn: 1,
          goalDifference: 3,
          goalsAgainst: 4,
          goalsFor: 7,
          isCurrentUserClub: true,
          isPromotionZone: true,
          isRelegationZone: false,
          lost: 1,
          played: 4,
          points: 7,
          position: 3,
          won: 2,
        },
      ],
    });
    jest.mocked(getMyClubFacilities).mockResolvedValue({
      facilities: {
        boostBalances: [
          { balance: 10, dailyAmount: 1, label: 'Boost attribut', maxPending: 10, pending: 3, type: 'ATTRIBUTE' },
        ],
        budgetMinor: 42_500_000,
        club: { id: 'club-1', name: 'Bejaia FC' },
        facilities: [
          {
            canUpgrade: true,
            category: 'STADIUM',
            description: 'Stade principal',
            effectLabel: 'Capacité 21 500',
            label: 'Stade',
            level: 4,
            maxLevel: 20,
            nextEffectLabel: 'Capacité +1 500',
            sortOrder: 1,
            type: 'STADIUM',
            upgradeCostMinor: 2_400_000,
          },
        ],
        maintenanceMinor: 1_250_000,
      },
    });
    jest.mocked(getMyDivisionNews).mockResolvedValue({
      articles: [
        {
          body: 'La ligue confirme la prochaine réunion de coordination.',
          clubId: 'club-1',
          createdAt: '2026-05-01T12:00:00.000Z',
          divisionId: 'division-1',
          id: 'news-1',
          managerName: 'Manager',
          payload: null,
          source: 'Ligue',
          summary: 'Réunion de la ligue à préparer avant le prochain match.',
          title: 'Réunion de la ligue',
          type: 'MANAGER_TAKEOVER',
        },
      ],
    });
    jest.mocked(getManagerInbox).mockResolvedValue({
      inbox: {
        items: [
          inboxItemFixture('message-1', 'player-morale:p-1', 'Karim Bouali veut quitter le groupe', 'PLAYER_MORALE', 'HIGH', 'Vestiaire'),
          inboxItemFixture('message-2', 'player-raise:p-2', 'Yanis Haddad demande une augmentation', 'PLAYER_RAISE', 'MEDIUM', 'Agent joueur'),
          inboxItemFixture('message-3', 'player-contract:p-3', 'Contrat de Samir Amrane arrive à expiration', 'CONTRACT', 'HIGH', 'Administration'),
          inboxItemFixture('message-4', 'news:news-1', 'Réunion de la ligue', 'NEWS', 'LOW', 'Ligue'),
          inboxItemFixture('message-5', 'player-starting:p-3', 'Samir Amrane veut être titulaire', 'PLAYER_STARTING', 'MEDIUM', 'Vestiaire'),
        ],
        playerCount: 4,
        socialCount: 0,
        unreadCount: 5,
        urgentCount: 2,
      },
    });
    jest.mocked(markManagerInboxRead).mockResolvedValue({
      inbox: {
        items: [
          inboxItemFixture('message-1', 'player-morale:p-1', 'Karim Bouali veut quitter le groupe', 'PLAYER_MORALE', 'HIGH', 'Vestiaire', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-2', 'player-raise:p-2', 'Yanis Haddad demande une augmentation', 'PLAYER_RAISE', 'MEDIUM', 'Agent joueur', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-3', 'player-contract:p-3', 'Contrat de Samir Amrane arrive à expiration', 'CONTRACT', 'HIGH', 'Administration', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-4', 'news:news-1', 'Réunion de la ligue', 'NEWS', 'LOW', 'Ligue', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-5', 'player-starting:p-3', 'Samir Amrane veut être titulaire', 'PLAYER_STARTING', 'MEDIUM', 'Vestiaire', '2026-05-04T12:00:00.000Z'),
        ],
        playerCount: 4,
        socialCount: 0,
        unreadCount: 0,
        urgentCount: 0,
      },
    });
    jest.mocked(respondToManagerInboxMessage).mockResolvedValue({
      inbox: {
        items: [
          inboxItemFixture('message-1', 'player-morale:p-1', 'Karim Bouali veut quitter le groupe', 'PLAYER_MORALE', 'HIGH', 'Vestiaire', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-2', 'player-raise:p-2', 'Yanis Haddad demande une augmentation', 'PLAYER_RAISE', 'MEDIUM', 'Agent joueur', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-3', 'player-contract:p-3', 'Contrat de Samir Amrane arrive à expiration', 'CONTRACT', 'HIGH', 'Administration', '2026-05-04T12:00:00.000Z'),
          inboxItemFixture('message-4', 'news:news-1', 'Réunion de la ligue', 'NEWS', 'LOW', 'Ligue', '2026-05-04T12:00:00.000Z'),
        ],
        playerCount: 3,
        socialCount: 0,
        unreadCount: 0,
        urgentCount: 0,
      },
    });
  });

  it('renders a detailed mail office', async () => {
    render(<ClubManagerMailScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Messagerie')).length).toBeGreaterThan(0);
    expect(screen.queryByText('Dossiers joueurs')).toBeNull();
    expect(screen.queryByText('Actions rapides')).toBeNull();
    expect(await screen.findByText('Réunion de la ligue')).toBeTruthy();
    expect(await screen.findByText('Karim Bouali veut quitter le groupe')).toBeTruthy();
    expect(screen.getByText('Yanis Haddad demande une augmentation')).toBeTruthy();
    expect(screen.getByText('Contrat de Samir Amrane arrive à expiration')).toBeTruthy();
    expect(screen.getByText('Samir Amrane veut être titulaire')).toBeTruthy();
    await waitFor(() => {
      expect(jest.mocked(markManagerInboxRead).mock.calls[0]?.[0]).toEqual({
        messageIds: ['message-1', 'message-2', 'message-3', 'message-4', 'message-5'],
      });
    });
  });

  it('opens an email and lets the manager answer from the mail office', async () => {
    render(<ClubManagerMailScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir mail Samir Amrane veut être titulaire' }));

    expect(await screen.findByTestId('manager-inbox-message-modal')).toBeTruthy();
    expect(screen.getByText('Samir Amrane veut être titulaire - contenu')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Promis!' }));

    await waitFor(() => {
      expect(respondToManagerInboxMessage).toHaveBeenCalledWith({
        action: 'PROMISE_STARTING',
        messageId: 'message-5',
      });
    });
  });

  it('opens a transfer negotiation email without duplicate action key warnings', async () => {
    jest.mocked(getManagerInbox).mockResolvedValue({
      inbox: {
        items: [
          inboxItemFixture('message-transfer', 'transfer-negotiation:neg-1:buyer:WAITING_PLAYER', 'Accord vendeur pour Fares Bellil', 'CONTRACT', 'HIGH', 'Marché des transferts', '2026-05-04T12:00:00.000Z'),
        ],
        playerCount: 0,
        socialCount: 0,
        unreadCount: 0,
        urgentCount: 0,
      },
    });
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const invalidateSpy = jest.spyOn(QueryClient.prototype, 'invalidateQueries');

    try {
      render(<ClubManagerMailScreen />, { wrapper: TestProviders });

      fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir mail Accord vendeur pour Fares Bellil' }));

      expect(await screen.findByTestId('manager-inbox-message-modal')).toBeTruthy();
      await waitFor(() => {
        const logs = [...consoleErrorSpy.mock.calls, ...consoleWarnSpy.mock.calls]
          .map((args) => args.map(String).join(' '))
          .join('\n');
        expect(logs).not.toMatch(/same key.*ARCHIVE|ARCHIVE.*same key/i);
      });
      fireEvent.press(screen.getByRole('button', { name: 'Ouvrir négo' }));

      await waitFor(() => {
        expect(router.push).toHaveBeenCalledWith('/club/manager-office/transfers');
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['transfer-negotiations'] });
        expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['transfer-market'] });
      });
    } finally {
      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
      invalidateSpy.mockRestore();
    }
  });

  it('renders repeated contract inbox titles without duplicate row key warnings', async () => {
    const repeatedItems = [
      inboxItemFixture('message-transfer-1', 'transfer-negotiation:neg-1:buyer:WAITING_CLUB', 'Négociation lancée', 'CONTRACT', 'HIGH', 'Contrats', '2026-05-04T12:00:00.000Z'),
      inboxItemFixture('message-transfer-2', 'transfer-negotiation:neg-2:buyer:WAITING_CLUB', 'Négociation lancée', 'CONTRACT', 'MEDIUM', 'Contrats', '2026-05-04T12:00:00.000Z'),
    ];
    jest.mocked(getManagerInbox).mockResolvedValue({
      inbox: {
        items: repeatedItems,
        playerCount: 0,
        socialCount: 0,
        unreadCount: 0,
        urgentCount: 0,
      },
    });
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    try {
      render(<ClubManagerMailScreen />, { wrapper: TestProviders });

      expect((await screen.findAllByRole('button', { name: 'Ouvrir mail Négociation lancée' })).length).toBe(2);

      await waitFor(() => {
        const logs = [...consoleErrorSpy.mock.calls, ...consoleWarnSpy.mock.calls]
          .map((args) => args.map(String).join(' '))
          .join('\n');
        expect(logs).not.toMatch(/same key.*Négociation lancée|Négociation lancée.*same key/i);
      });
    } finally {
      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    }
  });

  it('opens a finance adviser email and sends the manager to the finance office', async () => {
    jest.mocked(getManagerInbox).mockResolvedValue({
      inbox: {
        items: [
          inboxItemFixture('message-finance', 'finance:sponsor-needed', 'Sponsor à choisir avant de lancer la saison', 'NEWS', 'HIGH', 'Conseiller financier', '2026-05-04T12:00:00.000Z'),
        ],
        playerCount: 0,
        socialCount: 0,
        unreadCount: 0,
        urgentCount: 0,
      },
    });

    render(<ClubManagerMailScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir mail Sponsor à choisir avant de lancer la saison' }));
    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir finance' }));

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/club/manager-office/finance');
    });
  });

  it('renders a detailed finance office', async () => {
    render(<ClubManagerFinanceScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Finance')).length).toBeGreaterThan(0);
    expect(screen.getByTestId('finance-dashboard')).toBeTruthy();
    expect(await screen.findByText('Mobiliz')).toBeTruthy();
    expect(screen.getAllByText('Budget actuel').length).toBeGreaterThan(0);
    expect((await screen.findAllByText('42,5 M DZD')).length).toBeGreaterThan(0);
    expect(screen.getByText('Choisir un sponsor')).toBeTruthy();
    expect(screen.getByText('Lecture rapide')).toBeTruthy();
    expect(screen.getByText('Sonatrak')).toBeTruthy();
    expect(screen.getByText('Civitaf')).toBeTruthy();
    expect(screen.getByTestId('sponsor-logo-mobiliz')).toBeTruthy();
    expect(screen.getByTestId('sponsor-logo-sonatrak')).toBeTruthy();
    expect(screen.getByTestId('sponsor-logo-civitaf')).toBeTruthy();
    expect(screen.getByText('Tarifs billetterie')).toBeTruthy();
    expect(screen.getByText('Primes de match')).toBeTruthy();
    expect(screen.getByText('Charges et installations')).toBeTruthy();
    expect(screen.getByText('Primes titres et coupes')).toBeTruthy();
    expect(screen.queryByText('Coupe Algérie')).toBeNull();
  });

  it('lets the manager sign a sponsor and adjust finance controls', async () => {
    render(<ClubManagerFinanceScreen />, { wrapper: TestProviders });

    fireEvent.press(await screen.findByRole('button', { name: 'Signer Mobiliz' }));
    fireEvent.press(screen.getByRole('button', { name: 'Augmenter prix billet championnat finance' }));
    fireEvent.press(screen.getByRole('button', { name: 'Enregistrer tarifs' }));
    fireEvent.press(screen.getByRole('button', { name: 'Diminuer prime victoire finance' }));
    fireEvent.press(screen.getByRole('button', { name: 'Enregistrer primes' }));

    await waitFor(() => {
      expect(ReactNative.Alert.alert).toHaveBeenCalledWith(
        'Signer Mobiliz',
        expect.stringContaining('Budget après signature'),
        expect.any(Array),
      );
      expect(ReactNative.Alert.alert).toHaveBeenCalledWith(
        'Enregistrer tarifs',
        expect.stringContaining('Recette domicile estimée'),
        expect.any(Array),
      );
      expect(ReactNative.Alert.alert).toHaveBeenCalledWith(
        'Enregistrer primes',
        expect.stringContaining('Coût si victoire'),
        expect.any(Array),
      );
      expect(jest.mocked(chooseFinanceSponsor).mock.calls[0]?.[0]).toBe('MOBILIZ');
      expect(jest.mocked(updateFinanceTicketSettings).mock.calls[0]?.[0]).toEqual(
        expect.objectContaining({
          championshipTicketPriceMinor: 420,
        }),
      );
      expect(jest.mocked(updateFinanceMatchBonuses).mock.calls[0]?.[0]).toEqual(
        expect.objectContaining({
          winBonusMinor: 179_000,
        }),
      );
    });
  });

  it('locks sponsor changes while a season sponsor contract is active', async () => {
    const baseResponse = await jest.mocked(getMyClubFinance)();
    const activeSponsor = baseResponse.finance.sponsors.availableOffers[0]!;
    jest.mocked(getMyClubFinance).mockClear();
    jest.mocked(getMyClubFinance).mockResolvedValue({
      finance: {
        ...baseResponse.finance,
        sponsors: {
          ...baseResponse.finance.sponsors,
          contractExpiresAt: '2027-05-05T00:00:00.000Z',
          contractLocked: true,
          current: activeSponsor,
        },
      },
    });

    render(<ClubManagerFinanceScreen />, { wrapper: TestProviders });

    expect(await screen.findByRole('button', { name: 'Mobiliz actif' })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Signer Sonatrak' }));

    expect(chooseFinanceSponsor).not.toHaveBeenCalled();
  });

  it('renders a detailed transfer market with negotiation allowed while closed', async () => {
    render(<ClubManagerTransfersScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Transfert et recrutement')).length).toBeGreaterThan(0);
    expect(await screen.findByTestId('transfer-market-dashboard')).toBeTruthy();
    expect(screen.getByText('Marché des joueurs')).toBeTruthy();
    expect(screen.getByText('Mercato fermé')).toBeTruthy();
    expect(screen.getByText('Budget net')).toBeTruthy();
    expect((await screen.findAllByText('42,5 M DZD')).length).toBeGreaterThan(0);
    expect(screen.getByText('Dossiers')).toBeTruthy();
    expect(screen.getByText('0 actifs')).toBeTruthy();
    expect(await screen.findByText('Nadir Aouali')).toBeTruthy();
    expect(screen.getByText('Mercato hivernal le 19/05')).toBeTruthy();
    expect(screen.getAllByText('Négociation possible').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Arrivée au prochain mercato/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Joueur libre').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Mis en vente').length).toBeGreaterThan(0);
    expect(screen.getByText('Salaire approx.')).toBeTruthy();
    expect(screen.getByText('160 000 DZD')).toBeTruthy();
    expect(screen.queryByText('Contrat résilié')).toBeNull();
    expect(screen.getByText('Fares Bellil')).toBeTruthy();
    expect(screen.getByText('Page 1 / 1')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Négocier Nadir Aouali' })).toBeNull();
    expect(screen.getByPlaceholderText('GEN min')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Changer situation joueur transfert' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Changer poste transfert' })).toBeTruthy();
    fireEvent.changeText(screen.getByPlaceholderText('Prix max (M)'), '100');

    await waitFor(() => {
      expect(screen.getByText('Fares Bellil')).toBeTruthy();
    });

    fireEvent.changeText(screen.getByPlaceholderText('Prix max (M)'), '2');

    await waitFor(() => {
      expect(screen.getByText('Nadir Aouali')).toBeTruthy();
      expect(screen.queryByText('Fares Bellil')).toBeNull();
    });

    fireEvent.changeText(screen.getByPlaceholderText('Prix max (M)'), '');
    fireEvent.changeText(screen.getByPlaceholderText('Âge'), '22');

    await waitFor(() => {
      expect(screen.getByText('Islam Cherifi')).toBeTruthy();
      expect(screen.queryByText('Nadir Aouali')).toBeNull();
    });

    fireEvent.press(screen.getByRole('button', { name: 'Réinitialiser les filtres transfert' }));
    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir fiche Nadir Aouali' }));

    expect(await screen.findByTestId('transfer-player-profile-modal')).toBeTruthy();
    expect(await screen.findByTestId('transfer-player-sheet')).toBeTruthy();
    expect(screen.getByTestId('transfer-player-hero-card')).toBeTruthy();
    expect(screen.getByTestId('transfer-player-summary-grid')).toBeTruthy();
    expect(screen.getByTestId('transfer-player-contract-grid')).toBeTruthy();
    expect(screen.getByTestId('transfer-player-profile-grid')).toBeTruthy();
    expect(screen.getByTestId('transfer-player-attributes-grid')).toBeTruthy();
    expect(screen.getByTestId('transfer-player-action-bar')).toBeTruthy();
    expect(screen.getByText('Vue recrutement')).toBeTruthy();
    expect(screen.getAllByText('Potentiel').length).toBeGreaterThan(0);
    expect(screen.queryByText('Fiche rapide')).toBeNull();
    expect(screen.queryByTestId('transfer-scout-column')).toBeNull();
    expect(screen.queryByTestId('transfer-inline-player-sheet')).toBeNull();
    expect(screen.getByText('ATTRIBUTS CLÉS')).toBeTruthy();
    expect(screen.getAllByText('Situation').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Prix').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Technique').length).toBeGreaterThan(0);
    expect(screen.getByText('Mental')).toBeTruthy();
    expect(screen.getByText('Gauche')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Négocier Nadir Aouali' })).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Négocier Nadir Aouali' }));

    expect(await screen.findByTestId('transfer-negotiation-modal')).toBeTruthy();
    expect(screen.getByText('Négociation joueur')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Envoyer offre au joueur de Nadir Aouali' }));

    await waitFor(() => {
      expect(createTransferNegotiation).toHaveBeenCalled();
      expect(jest.mocked(createTransferNegotiation).mock.calls[0][0]).toEqual({
        playerId: 'free-1',
        terms: expect.objectContaining({
          role: 'IMPORTANT',
          salaryMinor: 160_000,
          transferFeeMinor: 0,
          years: 3,
        }),
      });
    });
    expect((await screen.findAllByText('Attente joueur')).length).toBeGreaterThan(0);
    expect(screen.getByText(/Proposition transmise au joueur/i)).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Fermer négociation transfert' }));
  });

  it('renders a clean transfer player profile sheet with aligned scouting sections', async () => {
    render(<ClubManagerTransfersScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Nadir Aouali')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir fiche Nadir Aouali' }));

    expect(await screen.findByTestId('transfer-player-profile-modal')).toBeTruthy();
    const modalStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('transfer-player-profile-modal').props.style);
    const heroStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('transfer-player-hero-card').props.style);
    const actionStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('transfer-player-action-bar').props.style);

    expect(modalStyle.maxWidth).toBeGreaterThanOrEqual(680);
    expect(heroStyle.flexDirection).toBe('row');
    expect(actionStyle.borderTopWidth).toBe(1);
    expect(screen.getByText('Résumé marché')).toBeTruthy();
    expect(screen.getByText('Contrat')).toBeTruthy();
    expect(screen.getByText('Profil')).toBeTruthy();
    expect(screen.queryByTestId('transfer-player-old-jersey')).toBeNull();
  });

  it('organizes transfers into filters and a full-width player list', async () => {
    render(<ClubManagerTransfersScreen />, { wrapper: TestProviders });

    expect(await screen.findByTestId('transfer-market-dashboard')).toBeTruthy();
    expect(await screen.findByText('Nadir Aouali')).toBeTruthy();
    expect(screen.getByText('Transfert')).toBeTruthy();
    expect(screen.getByText('Prochain mercato')).toBeTruthy();
    expect(screen.getByText('19/05')).toBeTruthy();

    const negotiationsButton = screen.getByRole('button', { name: 'Aller vers négociations transfert' });
    fireEvent.press(negotiationsButton);

    expect(router.push).toHaveBeenCalledWith('/club/manager-office/contracts');

    const workspace = screen.getByTestId('transfer-workspace');
    const filtersColumn = screen.getByTestId('transfer-filters-column');
    const playersColumn = screen.getByTestId('transfer-players-column');

    expect(workspace).toBeTruthy();
    expect(ReactNative.StyleSheet.flatten(filtersColumn.props.style).flex).toBe(0.85);
    expect(ReactNative.StyleSheet.flatten(playersColumn.props.style).flex).toBe(3.15);
    expect(screen.getByText('Filtres')).toBeTruthy();
    expect(screen.getByText('Liste des joueurs')).toBeTruthy();
    expect(screen.queryByText('Fiche rapide')).toBeNull();
    expect(screen.queryByTestId('transfer-scout-column')).toBeNull();
    expect(screen.getByText('Joueur')).toBeTruthy();
    expect(screen.getByText('Situation')).toBeTruthy();
    expect(screen.getAllByText('Poste').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Âge').length).toBeGreaterThan(0);
    expect(screen.getByText('GEN')).toBeTruthy();
    expect(screen.getByText('POT')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir fiche Nadir Aouali' }));

    expect(await screen.findByTestId('transfer-player-sheet')).toBeTruthy();
    expect(screen.getAllByText('Nadir Aouali').length).toBeGreaterThan(0);
    expect(screen.getByText('ATTRIBUTS CLÉS')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Négocier Nadir Aouali' })).toBeTruthy();
  });

  it('keeps transfer cards at screen height and scrolls each card independently', async () => {
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 360,
      scale: 1,
      width: 760,
    });

    render(<ClubManagerTransfersScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Nadir Aouali')).toBeTruthy();

    const dashboardStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('transfer-market-dashboard').props.style);
    const workspaceStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('transfer-workspace').props.style);
    const filtersStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('transfer-filters-column').props.style);
    const playersStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('transfer-players-column').props.style);
    const filtersScroll = screen.getByTestId('transfer-filters-scroll');
    const playersScroll = screen.getByTestId('transfer-players-scroll');
    const playersScrollStyle = ReactNative.StyleSheet.flatten(playersScroll.props.style);
    const playersScrollContentStyle = ReactNative.StyleSheet.flatten(playersScroll.props.contentContainerStyle);
    const filtersScrollContentStyle = ReactNative.StyleSheet.flatten(filtersScroll.props.contentContainerStyle);
    const firstPlayerRowStyle = ReactNative.StyleSheet.flatten(screen.getByRole('button', { name: 'Ouvrir fiche Nadir Aouali' }).props.style);
    const firstPlayerStatusStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('transfer-player-status-free-1').props.style);

    expect(screen.getByTestId('transfer-market-dashboard').props.contentContainerStyle).toBeUndefined();
    expect(dashboardStyle.flex).toBe(1);
    expect(dashboardStyle.minHeight).toBe(0);
    expect(workspaceStyle.flex).toBe(1);
    expect(workspaceStyle.minHeight).toBe(0);
    expect(filtersStyle.minHeight).toBe(0);
    expect(playersStyle.minHeight).toBe(0);
    expect(screen.queryByTestId('transfer-scout-column')).toBeNull();
    expect(filtersScroll.props.nestedScrollEnabled).toBe(true);
    expect(playersScroll.props.nestedScrollEnabled).toBe(true);
    expect(playersScrollStyle.flex).toBe(1);
    expect(playersScrollStyle.minHeight).toBe(0);
    expect(filtersScrollContentStyle.paddingBottom).toBeGreaterThanOrEqual(24);
    expect(playersScrollContentStyle.paddingBottom).toBeGreaterThanOrEqual(24);
    expect(firstPlayerRowStyle.minHeight).toBeLessThanOrEqual(40);
    expect(firstPlayerStatusStyle.width).toBeGreaterThanOrEqual(76);
  });

  it('lets managers find a transfer target from the simple search before opening advanced filters', async () => {
    render(<ClubManagerTransfersScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Marché des joueurs')).toBeTruthy();
    expect(await screen.findByText('Nadir Aouali')).toBeTruthy();
    expect(screen.getByText('Recherche rapide')).toBeTruthy();
    expect(screen.getByPlaceholderText('GEN min')).toBeTruthy();

    fireEvent.changeText(screen.getByPlaceholderText('Nom ou club'), 'bordj');

    await waitFor(() => {
      expect(screen.getByText('Fares Bellil')).toBeTruthy();
      expect(screen.queryByText('Nadir Aouali')).toBeNull();
      expect(screen.queryByText('Islam Cherifi')).toBeNull();
    });
  });

  it('keeps the transfer market focused when there are no active or archived negotiations', async () => {
    render(<ClubManagerTransfersScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Nadir Aouali')).toBeTruthy();
    expect(screen.queryByTestId('transfer-active-negotiations-panel')).toBeNull();
    expect(screen.queryByTestId('transfer-history-panel')).toBeNull();
  });

  it('shows incoming human-manager transfer offers in negotiations and lets the seller counter', async () => {
    jest.mocked(listTransferNegotiations).mockResolvedValue({
      negotiations: [
        transferNegotiationFixture({
          buyerClubId: 'club-2',
          buyerClubName: 'JS Bordj',
          id: 'incoming-neg',
          playerId: 'listed-1',
          playerName: 'Fares Bellil',
          sellerClubId: 'club-1',
          sellerClubName: 'Bejaia FC',
          status: 'WAITING_CLUB',
        }),
      ],
    });

    render(<ClubManagerContractsScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Négociations en cours')).toBeTruthy();
    expect(await screen.findByText('Offre reçue')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir négociation Fares Bellil' }));

    expect(await screen.findByTestId('transfer-negotiation-modal')).toBeTruthy();
    expect(screen.getByText('Réponse club vendeur')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Confirmer la contre-proposition Fares Bellil' })).toBeTruthy();
    fireEvent.changeText(screen.getByPlaceholderText('Prix transfert'), '3');
    fireEvent.press(screen.getByRole('button', { name: 'Confirmer la contre-proposition Fares Bellil' }));

    await waitFor(() => {
      expect(respondTransferNegotiationAsSeller).toHaveBeenCalled();
      expect(jest.mocked(respondTransferNegotiationAsSeller).mock.calls[0][0]).toEqual({
        decision: 'COUNTER',
        negotiationId: 'incoming-neg',
        terms: expect.objectContaining({
          transferFeeMinor: 3_000_000,
        }),
      });
    });
  });

  it('locks seller actions after a club counter until the buyer replies', async () => {
    jest.mocked(listTransferNegotiations).mockResolvedValue({
      negotiations: [
        transferNegotiationFixture({
          buyerClubId: 'club-2',
          buyerClubName: 'JS Bordj',
          id: 'incoming-countered-neg',
          playerId: 'listed-1',
          playerName: 'Fares Bellil',
          sellerClubId: 'club-1',
          sellerClubName: 'Bejaia FC',
          status: 'CLUB_COUNTERED',
          transferFeeMinor: 3_000_000,
        }),
      ],
    });

    render(<ClubManagerContractsScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Négociations en cours')).toBeTruthy();
    expect(await screen.findByText('Offre reçue')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir négociation Fares Bellil' }));

    expect(await screen.findByTestId('transfer-negotiation-modal')).toBeTruthy();
    expect(screen.getByText('Attente réponse acheteur')).toBeTruthy();
    expect(screen.getByText(/Votre contre-proposition est envoyée/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirmer la contre-proposition Fares Bellil' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Accepter Fares Bellil' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Refuser Fares Bellil' })).toBeNull();
  });

  it('keeps the player negotiation with the buyer after the seller club accepts', async () => {
    jest.mocked(listTransferNegotiations).mockResolvedValue({
      negotiations: [
        transferNegotiationFixture({
          buyerClubId: 'club-2',
          buyerClubName: 'JS Bordj',
          id: 'incoming-accepted-club-neg',
          playerId: 'listed-1',
          playerName: 'Fares Bellil',
          sellerClubId: 'club-1',
          sellerClubName: 'Bejaia FC',
          status: 'WAITING_CLUB',
        }),
      ],
    });
    jest.mocked(respondTransferNegotiationAsSeller).mockResolvedValueOnce({
      negotiation: transferNegotiationFixture({
        buyerClubId: 'club-2',
        buyerClubName: 'JS Bordj',
        id: 'incoming-accepted-club-neg',
        playerId: 'listed-1',
        playerName: 'Fares Bellil',
        sellerClubId: 'club-1',
        sellerClubName: 'Bejaia FC',
        status: 'PLAYER_COUNTERED',
      }),
    });

    render(<ClubManagerContractsScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Négociations en cours')).toBeTruthy();
    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir négociation Fares Bellil' }));
    expect(await screen.findByText('Réponse club vendeur')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Accepter Fares Bellil' }));

    await waitFor(() => {
      expect(respondTransferNegotiationAsSeller).toHaveBeenCalled();
      expect(jest.mocked(respondTransferNegotiationAsSeller).mock.calls[0][0]).toEqual(expect.objectContaining({
        decision: 'ACCEPT',
        negotiationId: 'incoming-accepted-club-neg',
      }));
    });
    await waitFor(() => {
      expect(screen.queryByTestId('transfer-negotiation-modal')).toBeNull();
      expect(screen.queryByText('Négociation joueur')).toBeNull();
    });
    expect(await screen.findByText('Joueur vendu')).toBeTruthy();
    expect(await screen.findByText('Accord club donné')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir négociation Fares Bellil' }));

    expect(screen.queryByTestId('transfer-negotiation-modal')).toBeNull();
  });

  it('shows sold players in the seller history with the player contract status', async () => {
    jest.mocked(listTransferNegotiations).mockResolvedValue({
      negotiations: [
        transferNegotiationFixture({
          buyerClubId: 'club-2',
          buyerClubName: 'JS Amizour',
          id: 'sold-player-waiting',
          playerId: 'listed-1',
          playerName: 'Meziane Nabila',
          sellerClubId: 'club-1',
          sellerClubName: 'Bejaia FC',
          status: 'WAITING_PLAYER',
        }),
        transferNegotiationFixture({
          buyerClubId: 'club-3',
          buyerClubName: 'US Akbou',
          id: 'sold-player-accepted',
          playerId: 'listed-2',
          playerName: 'Karim Abdou',
          sellerClubId: 'club-1',
          sellerClubName: 'Bejaia FC',
          status: 'ACCEPTED',
        }),
      ],
    });

    render(<ClubManagerContractsScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Historique')).toBeTruthy();
    expect(await screen.findByText('Meziane Nabila')).toBeTruthy();
    expect(await screen.findByText('Karim Abdou')).toBeTruthy();
    expect(screen.getAllByText('Joueur vendu').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('En attente du joueur')).toBeTruthy();
    expect(screen.getByText("Joueur a accepté l'offre")).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir négociation Meziane Nabila' }));

    expect(screen.queryByTestId('transfer-negotiation-modal')).toBeNull();
  });

  it('lets the buyer send the first player contract offer after the seller club accepts', async () => {
    jest.mocked(listTransferNegotiations).mockResolvedValue({
      negotiations: [
        transferNegotiationFixture({
          id: 'buyer-player-stage-neg',
          playerId: 'listed-1',
          playerName: 'Fares Bellil',
          sellerClubId: 'seller-club-1',
          sellerClubName: 'NC Bordj',
          status: 'PLAYER_COUNTERED',
          transferFeeMinor: 2_700_000,
        }),
      ],
    });

    render(<ClubManagerContractsScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Négociations en cours')).toBeTruthy();
    expect(await screen.findByText('Offre joueur à envoyer')).toBeTruthy();
    fireEvent.press(await screen.findByRole('button', { name: 'Ouvrir négociation Fares Bellil' }));

    expect(await screen.findByTestId('transfer-negotiation-modal')).toBeTruthy();
    expect(screen.getByText('Négociation joueur')).toBeTruthy();
    expect(screen.getByText(/Accord club obtenu/i)).toBeTruthy();
    expect(screen.getByPlaceholderText('Salaire')).toBeTruthy();
    fireEvent.changeText(screen.getByPlaceholderText('Salaire'), '260000');
    fireEvent.press(screen.getByRole('button', { name: 'Envoyer offre au joueur de Fares Bellil' }));

    await waitFor(() => {
      expect(sendTransferNegotiationOffer).toHaveBeenCalled();
      expect(jest.mocked(sendTransferNegotiationOffer).mock.calls[0][0]).toEqual({
        negotiationId: 'buyer-player-stage-neg',
        terms: expect.objectContaining({
          salaryMinor: 260_000,
        }),
      });
    });
  });

  it('starts a listed player negotiation with the selling club before the player', async () => {
    jest.mocked(createTransferNegotiation).mockResolvedValueOnce({
      negotiation: transferNegotiationFixture({
        id: 'listed-neg-created',
        playerId: 'listed-1',
        playerName: 'Fares Bellil',
        sellerClubId: 'seller-club-1',
        sellerClubName: 'NC Bordj',
        status: 'WAITING_CLUB',
      }),
    });

    render(<ClubManagerTransfersScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Fares Bellil')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir fiche Fares Bellil' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Négocier Fares Bellil' }));

    expect(await screen.findByTestId('transfer-negotiation-modal')).toBeTruthy();
    const modalStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('transfer-negotiation-modal').props.style);
    expect(modalStyle.maxWidth).toBeGreaterThanOrEqual(700);
    expect(screen.getByText('Négociation club vendeur')).toBeTruthy();
    expect(screen.getByTestId('transfer-negotiation-club-shell')).toBeTruthy();
    expect(screen.getByTestId('transfer-negotiation-deal-card')).toBeTruthy();
    expect(screen.getByTestId('transfer-negotiation-club-parties')).toBeTruthy();
    expect(screen.getByTestId('transfer-negotiation-offer-grid')).toBeTruthy();
    expect(screen.getByTestId('transfer-negotiation-action-dock')).toBeTruthy();
    expect(screen.getByText('Accord club')).toBeTruthy();
    expect(screen.getByText('Joueur concerné')).toBeTruthy();
    expect(screen.getAllByText('Indemnité proposée').length).toBeGreaterThan(0);
    expect(screen.getByText('Acheteur')).toBeTruthy();
    expect(screen.getByText('Vendeur')).toBeTruthy();
    expect(screen.getByText('NC Bordj')).toBeTruthy();
    expect(screen.getByText(/D'abord l'accord du club vendeur/i)).toBeTruthy();
    expect(screen.queryByPlaceholderText('Salaire')).toBeNull();

    fireEvent.changeText(screen.getByPlaceholderText('Prix transfert'), '2,5');
    expect(screen.getByPlaceholderText('Prix transfert').props.value).toBe('2.5');
    fireEvent.press(screen.getByRole('button', { name: 'Envoyer offre au club de Fares Bellil' }));

    await waitFor(() => {
      expect(createTransferNegotiation).toHaveBeenCalled();
      expect(jest.mocked(createTransferNegotiation).mock.calls[0][0]).toEqual({
        playerId: 'listed-1',
        terms: expect.objectContaining({
          transferFeeMinor: 2_500_000,
        }),
      });
    });
    expect((await screen.findAllByText('Attente club')).length).toBeGreaterThan(0);
    expect(screen.getByText('Offre envoyée par le manager.')).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Fermer négociation transfert' }));

    expect(await screen.findByText(/1 dossier\(s\) en cours/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Aller vers négociations transfert' })).toBeTruthy();
    expect((await screen.findAllByText('Déjà en négociation')).length).toBeGreaterThan(0);
  });

  it('does not create a duplicate transfer negotiation for an already active or accepted player', async () => {
    jest.mocked(listTransferNegotiations).mockResolvedValue({
      negotiations: [
        transferNegotiationFixture({
          id: 'active-listed',
          playerId: 'listed-1',
          playerName: 'Fares Bellil',
          sellerClubId: 'seller-club-1',
          sellerClubName: 'NC Bordj',
          status: 'WAITING_CLUB',
        }),
        transferNegotiationFixture({
          id: 'accepted-free',
          playerId: 'free-1',
          playerName: 'Nadir Aouali',
          sellerClubId: null,
          sellerClubName: null,
          status: 'ACCEPTED',
        }),
      ],
    });

    render(<ClubManagerTransfersScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Fares Bellil')).length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Ouvrir fiche Nadir Aouali' })).toBeNull();
    });
    expect((await screen.findAllByText('Déjà en négociation')).length).toBeGreaterThan(0);

    fireEvent.press(screen.getByRole('button', { name: 'Ouvrir fiche Fares Bellil' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Négocier Fares Bellil' }));

    expect(await screen.findByTestId('transfer-negotiation-modal')).toBeTruthy();
    expect(screen.getByText('Offre envoyée par le manager.')).toBeTruthy();
    expect(createTransferNegotiation).not.toHaveBeenCalled();
  });

  it('renders a detailed contract office', async () => {
    render(<ClubManagerContractsScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Négociations')).length).toBeGreaterThan(0);
    expect(await screen.findByTestId('contract-negotiation-dashboard')).toBeTruthy();
    expect(await screen.findByTestId('contract-negotiation-workspace')).toBeTruthy();
    expect(screen.getByTestId('contract-active-column')).toBeTruthy();
    expect(screen.getByTestId('contract-renewals-column')).toBeTruthy();
    expect(screen.getByTestId('contract-history-column')).toBeTruthy();
    expect(screen.getByText('Contrats à 1 saison')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Renouveler Samir Amrane' })).toBeTruthy();
    expect(screen.getByText('Joueur')).toBeTruthy();
    expect(screen.getAllByText('Poste').length).toBeGreaterThan(0);
    expect(screen.getByText('Fin')).toBeTruthy();
    expect(screen.getAllByText('Salaire').length).toBeGreaterThan(0);
    expect(screen.queryByText('Négociation contrat')).toBeNull();
    expect(screen.getAllByText('Masse salariale').length).toBeGreaterThan(0);
    expect((await screen.findAllByText('1,4 M DZD')).length).toBeGreaterThan(0);

    fireEvent.press(screen.getByRole('button', { name: 'Renouveler Samir Amrane' }));

    expect(await screen.findByTestId('transfer-negotiation-modal')).toBeTruthy();
    expect(screen.getByText('Négociation joueur')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Envoyer offre au joueur de Samir Amrane' }));

    await waitFor(() => {
      expect(createTransferNegotiation).toHaveBeenCalled();
      expect(jest.mocked(createTransferNegotiation).mock.calls[0][0]).toEqual({
        playerId: 'p-3',
        terms: expect.objectContaining({
          transferFeeMinor: 0,
          years: 3,
        }),
      });
    });
  });

  it('keeps negotiation sections compact and scrollable like the transfer office', async () => {
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({
      fontScale: 1,
      height: 360,
      scale: 1,
      width: 760,
    });

    render(<ClubManagerContractsScreen />, { wrapper: TestProviders });

    expect(await screen.findByTestId('contract-negotiation-dashboard')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Renouveler Samir Amrane' })).toBeTruthy();

    const dashboardStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('contract-negotiation-dashboard').props.style);
    const workspaceStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('contract-negotiation-workspace').props.style);
    const activeColumnStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('contract-active-column').props.style);
    const renewalsColumnStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('contract-renewals-column').props.style);
    const historyColumnStyle = ReactNative.StyleSheet.flatten(screen.getByTestId('contract-history-column').props.style);
    const activeScroll = screen.getByTestId('contract-active-scroll');
    const renewalsScroll = screen.getByTestId('contract-renewals-scroll');
    const historyScroll = screen.getByTestId('contract-history-scroll');
    const renewalRowStyle = ReactNative.StyleSheet.flatten(screen.getByRole('button', { name: 'Renouveler Samir Amrane' }).props.style);

    expect(screen.getByTestId('contract-negotiation-dashboard').props.contentContainerStyle).toBeUndefined();
    expect(dashboardStyle.flex).toBe(1);
    expect(dashboardStyle.minHeight).toBe(0);
    expect(workspaceStyle.flex).toBe(1);
    expect(workspaceStyle.minHeight).toBe(0);
    expect(activeColumnStyle.minHeight).toBe(0);
    expect(renewalsColumnStyle.minHeight).toBe(0);
    expect(historyColumnStyle.minHeight).toBe(0);
    expect(activeColumnStyle.flex).toBe(1.15);
    expect(renewalsColumnStyle.flex).toBe(1.35);
    expect(historyColumnStyle.flex).toBe(1);
    expect(activeScroll.props.nestedScrollEnabled).toBe(true);
    expect(renewalsScroll.props.nestedScrollEnabled).toBe(true);
    expect(historyScroll.props.nestedScrollEnabled).toBe(true);
    expect(ReactNative.StyleSheet.flatten(renewalsScroll.props.contentContainerStyle).paddingBottom).toBeGreaterThanOrEqual(24);
    expect(renewalRowStyle.minHeight).toBeLessThanOrEqual(42);
  });

  it('updates the squad contract and closes the renewal modal after accepted renewal', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ playerId: 'p-3' });
    jest.mocked(createTransferNegotiation).mockResolvedValueOnce({
      negotiation: transferNegotiationFixture({
        id: 'renewal-accepted',
        kind: 'CONTRACT_RENEWAL',
        playerId: 'p-3',
        playerName: 'Samir Amrane',
        releaseClauseMinor: 9_000_000,
        salaryMinor: 900_000,
        sellerClubId: null,
        sellerClubName: null,
        status: 'ACCEPTED',
        years: 4,
      }),
    });

    render(<ClubManagerContractsScreen />, { wrapper: TestProviders });

    expect(await screen.findByTestId('transfer-negotiation-modal')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Envoyer offre au joueur de Samir Amrane' }));

    await waitFor(async () => {
      expect((await screen.findAllByText('Accord trouvé')).length).toBeGreaterThan(0);
    });

    fireEvent.press(screen.getByRole('button', { name: 'Fermer négociation transfert' }));

    await waitFor(() => {
      expect(screen.queryByTestId('transfer-negotiation-modal')).toBeNull();
    });
    expect(screen.queryByRole('button', { name: 'Renouveler Samir Amrane' })).toBeNull();
  });

  it('shows active negotiations first, one-season contracts below, then negotiation history', async () => {
    jest.mocked(getMySquad).mockResolvedValue({
      players: [
        playerFixture('p-2', 'Yanis Haddad', 'LW', 62, 82, 19, 320_000, '2027-06-30T00:00:00.000Z'),
        playerFixture('p-3', 'Samir Amrane', 'CB', 59, 70, 29, 610_000, '2026-07-15T00:00:00.000Z'),
        playerFixture('p-4', 'Long Contrat', 'ST', 60, 68, 25, 300_000, '2028-06-30T00:00:00.000Z'),
      ],
      teamOverall: 61,
    });
    jest.mocked(listTransferNegotiations).mockResolvedValue({
      negotiations: [
        transferNegotiationFixture({
          id: 'active-outgoing',
          playerId: 'listed-9',
          playerName: 'Hamza Kaci',
          sellerClubId: 'seller-club-2',
          sellerClubName: 'US Akbou',
          status: 'WAITING_CLUB',
        }),
        transferNegotiationFixture({
          id: 'active-incoming',
          playerId: 'p-3',
          playerName: 'Samir Amrane',
          sellerClubId: 'club-1',
          sellerClubName: 'Bejaia FC',
          status: 'CLUB_COUNTERED',
        }),
        transferNegotiationFixture({
          id: 'accepted-free',
          playerId: 'free-1',
          playerName: 'Nadir Aouali',
          sellerClubId: null,
          sellerClubName: null,
          status: 'ACCEPTED',
        }),
      ],
    });

    render(<ClubManagerContractsScreen />, { wrapper: TestProviders });

    expect(await screen.findByTestId('contract-negotiation-dashboard')).toBeTruthy();
    expect(await screen.findByText('Négociations en cours')).toBeTruthy();
    expect(await screen.findByText('Hamza Kaci')).toBeTruthy();
    expect((await screen.findAllByText('Offre envoyée')).length).toBeGreaterThan(0);
    expect(await screen.findByText('Offre reçue')).toBeTruthy();
    expect(await screen.findByText('Contrats à 1 saison')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Renouveler Yanis Haddad' })).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Renouveler Samir Amrane' })).toBeTruthy();
    expect(screen.queryByText('Long Contrat')).toBeNull();
    expect(screen.getByText('Historique')).toBeTruthy();
    expect(screen.getByText('Nadir Aouali')).toBeTruthy();
    expect(screen.getByText('Accord trouvé')).toBeTruthy();
  });

  it('renders a detailed trophies office', async () => {
    render(<ClubManagerTrophiesScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Trophées')).length).toBeGreaterThan(0);
    expect(screen.getByText('Palmarès championnat')).toBeTruthy();
    expect(screen.getByText('Palmarès coupes')).toBeTruthy();
    expect(screen.getAllByText('Champion Wilaya').length).toBeGreaterThan(0);
    expect(screen.getByText('Coupe Centre')).toBeTruthy();
    expect(await screen.findByText('Champion Wilaya - Saison 1 2026')).toBeTruthy();
    expect(screen.queryByText('Objectifs trophées')).toBeNull();
    expect(screen.queryByText('Différence')).toBeNull();
    expect(screen.queryByText('Champion Ligue 1')).toBeNull();
    expect(screen.queryByText('Champion Ligue 2')).toBeNull();
    expect(screen.queryByText('Coupe Nord')).toBeNull();
    expect(screen.queryByText('Coupe Est')).toBeNull();
    expect(screen.queryByText('Coupe Ouest')).toBeNull();
    expect(screen.queryByText('Coupe Sud')).toBeNull();
  });

  it('keeps fallback trophies limited to the club zone while trophies are loading', async () => {
    jest.mocked(getMyClubTrophies).mockReturnValue(new Promise(() => undefined) as never);

    render(<ClubManagerTrophiesScreen />, { wrapper: TestProviders });

    expect(await screen.findByText('Coupe Centre')).toBeTruthy();
    expect(screen.queryByText('Coupe Est')).toBeNull();
    expect(screen.queryByText('Coupe Ouest')).toBeNull();
    expect(screen.queryByText('Coupe Sud')).toBeNull();
  });

  it('renders a detailed achievements office', async () => {
    render(<ClubManagerAchievementsScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Réalisations')).length).toBeGreaterThan(0);
    expect(screen.getByTestId('achievements-dashboard')).toBeTruthy();
    expect(screen.getByText('Débloquées')).toBeTruthy();
    expect(screen.getAllByText('En cours').length).toBeGreaterThan(0);
    expect(screen.getByText('Matchs')).toBeTruthy();
    expect(screen.getByText('Buts')).toBeTruthy();
    expect(screen.getByText('Coups de pied arrêtés')).toBeTruthy();
    expect(screen.getByText('Titres')).toBeTruthy();
    expect(screen.getByText('Club')).toBeTruthy();
    expect(screen.getByText('Effectif')).toBeTruthy();
    expect(screen.getByText('Première victoire')).toBeTruthy();
    expect(screen.getByText('Premier but')).toBeTruthy();
    expect(screen.getByText('Premier penalty')).toBeTruthy();
    expect(screen.getByText('Premier coup franc')).toBeTruthy();
    expect(screen.getByText('10 coups francs')).toBeTruthy();
    expect(screen.getByText('Premier titre')).toBeTruthy();
    expect(screen.getByText('3 titres d’affilée')).toBeTruthy();
    expect(screen.getByText('Sponsor signé')).toBeTruthy();
    expect(screen.getByText('Génération dorée')).toBeTruthy();
    expect(screen.getAllByText('À suivre').length).toBeGreaterThan(0);
  });

  it('renders a detailed statistics office', async () => {
    render(<ClubManagerStatisticsScreen />, { wrapper: TestProviders });

    expect((await screen.findAllByText('Statistiques')).length).toBeGreaterThan(0);
    expect(screen.getByTestId('statistics-dashboard')).toBeTruthy();
    expect(screen.getByText('Matchs joués')).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText('6').length).toBeGreaterThan(0));
    expect(screen.getAllByText('Bilan').length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.getAllByText('2-2-2').length).toBeGreaterThan(0));
    expect(screen.getByText('Buts')).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText('8/6').length).toBeGreaterThan(0));
    expect(screen.getByText('Bilan général')).toBeTruthy();
    expect(screen.getByText('Par compétition')).toBeTruthy();
    expect(screen.getByText('Championnat')).toBeTruthy();
    expect(screen.getByText('Coupes')).toBeTruthy();
    expect(screen.getByText('Matchs amicaux')).toBeTruthy();
    expect(screen.getByText('Discipline')).toBeTruthy();
    expect(screen.getByText('Cartons jaunes')).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText('4').length).toBeGreaterThan(0));
    expect(screen.getByText('Cartons rouges')).toBeTruthy();
    expect(screen.getByText('Performance match')).toBeTruthy();
    expect(screen.getByText('Tirs')).toBeTruthy();
    await waitFor(() => expect(screen.getAllByText('33').length).toBeGreaterThan(0));
    expect(screen.getByText('Homme du match')).toBeTruthy();
    expect(screen.getByText('À brancher')).toBeTruthy();
    expect(screen.getByText('Derniers matchs')).toBeTruthy();
    expect(screen.getByText('Bejaia FC 1-1 RC Seddouk')).toBeTruthy();
    expect((await screen.findAllByText('3e')).length).toBeGreaterThan(0);
  });
});

function playerFixture(
  id: string,
  displayName: string,
  position: 'CB' | 'LW' | 'ST',
  overall: number,
  potential: number,
  age: number,
  salaryMinor: number,
  expiresAt: string,
  overrides: Partial<{
    form: number;
    matchesPlayedThisDivisionCycle: number;
    morale: number;
  }> = {},
) {
  return {
    adaptationScore: 70,
    age,
    agePeakBand: 'DEV',
    attributes: {
      agility: overall,
      crossing: overall,
      decisions: overall,
      dribbling: overall,
      finishing: overall,
      handling: overall,
      heading: overall,
      leadership: overall,
      pace: overall,
      passing: overall,
      positioning: overall,
      reflexes: overall,
      setPieces: overall,
      stamina: overall,
      strength: overall,
      tackling: overall,
      technique: overall,
      vision: overall,
      workRate: overall,
    },
    clubId: 'club-1',
    clubName: 'Bejaia FC',
    contract: {
      expiresAt,
      releaseClauseMinor: salaryMinor * 10,
      salaryMinor,
      valueMinor: salaryMinor * 24,
    },
    displayName,
    fatigue: 12,
    form: overrides.form ?? 7,
    id,
    jerseyNumber: 9,
    matchesPlayedThisDivisionCycle: overrides.matchesPlayedThisDivisionCycle ?? 3,
    matchesSincePromotion: null,
    morale: overrides.morale ?? 72,
    overall,
    overallBase: overall,
    overallCurrent: overall,
    personality: 'Ambitieux',
    position,
    potential,
    preferredFoot: 'RIGHT' as const,
    ratingTrendTags: ['stable'],
    status: 'AVAILABLE' as const,
  };
}

function transferNegotiationFixture({
  buyerClubId,
  buyerClubName,
  id,
  kind,
  playerId,
  playerName,
  releaseClauseMinor,
  salaryMinor,
  sellerClubId,
  sellerClubName,
  status,
  transferFeeMinor,
  years,
}: {
  buyerClubId?: string;
  buyerClubName?: string;
  id: string;
  kind?: 'CONTRACT_RENEWAL' | 'FREE_AGENT' | 'TRANSFER';
  playerId: string;
  playerName: string;
  releaseClauseMinor?: number;
  salaryMinor?: number;
  sellerClubId: string | null;
  sellerClubName: string | null;
  status: 'ACCEPTED' | 'CLUB_COUNTERED' | 'PLAYER_COUNTERED' | 'WAITING_CLUB' | 'WAITING_PLAYER';
  transferFeeMinor?: number;
  years?: number;
}) {
  const negotiationKind = kind ?? (sellerClubId ? ('TRANSFER' as const) : ('FREE_AGENT' as const));
  const nextReleaseClauseMinor = releaseClauseMinor ?? 4_200_000;
  const nextSalaryMinor = salaryMinor ?? 240_000;
  const nextTransferFeeMinor = transferFeeMinor ?? (sellerClubId ? 2_700_000 : 0);
  const nextYears = years ?? 3;
  const sellerClub = sellerClubId
    ? {
        budgetMinor: 12_000_000,
        id: sellerClubId,
        kind: 'HUMAN' as const,
        name: sellerClubName ?? 'Club vendeur',
        reputation: 22,
        seasonId: 'season-1',
        squadStrength: 58,
      }
    : null;

  return {
    negotiation: {
      acceptedAt: status === 'ACCEPTED' ? '2026-05-06T11:00:00.000Z' : null,
      buyerClub: {
        budgetMinor: 42_500_000,
        id: buyerClubId ?? 'club-1',
        kind: 'HUMAN' as const,
        name: buyerClubName ?? 'Bejaia FC',
        reputation: 24,
        seasonId: 'season-1',
        squadStrength: 58,
      },
      buyerClubId: buyerClubId ?? 'club-1',
      cashAddonMinor: 0,
      createdAt: '2026-05-06T10:00:00.000Z',
      exchangePlayer: null,
      exchangePlayerId: null,
      expiresAt: '2026-05-09T10:00:00.000Z',
      id,
      kind: negotiationKind,
      metadata: null,
      patience: 100,
      player: {
        age: 24,
        clubId: sellerClubId,
        clubKind: sellerClubId ? 'HUMAN' as const : null,
        clubName: sellerClubName,
        currentSalaryMinor: 160_000,
        displayName: playerName,
        id: playerId,
        marketValueMinor: 2_600_000,
        morale: 72,
        overall: 64,
        personality: 'PROFESSIONAL',
        position: 'CM',
        potential: 72,
      },
      playerId,
      releaseClauseMinor: nextReleaseClauseMinor,
      responseDueAt: null,
      role: 'IMPORTANT' as const,
      round: 1,
      salaryMinor: nextSalaryMinor,
      sellerClub,
      sellerClubId,
      signingBonusMinor: 180_000,
      stage: status === 'ACCEPTED'
        ? ('COMPLETED' as const)
        : negotiationKind === 'TRANSFER' && (status === 'WAITING_CLUB' || status === 'CLUB_COUNTERED')
          ? ('CLUB' as const)
          : ('PLAYER' as const),
      status,
      transferFeeMinor: nextTransferFeeMinor,
      updatedAt: '2026-05-06T10:00:00.000Z',
      years: nextYears,
    },
    timeline: [
      {
        acceptanceScore: null,
        actor: 'BUYER_MANAGER' as const,
        cashAddonMinor: 0,
        createdAt: '2026-05-06T10:00:00.000Z',
        decision: 'OFFER' as const,
        exchangePlayerId: null,
        id: `${id}-offer-1`,
        message: 'Offre envoyée par le manager.',
        releaseClauseMinor: nextReleaseClauseMinor,
        role: 'IMPORTANT' as const,
        salaryMinor: nextSalaryMinor,
        signingBonusMinor: 180_000,
        transferFeeMinor: nextTransferFeeMinor,
        years: nextYears,
      },
    ],
  };
}

function transferAttributesFixture(overrides: Partial<Record<string, number>> = {}) {
  return {
    agility: 58,
    crossing: 57,
    decisions: 56,
    dribbling: 59,
    finishing: 55,
    handling: 50,
    heading: 54,
    leadership: 52,
    pace: 60,
    passing: 61,
    positioning: 57,
    reflexes: 50,
    setPieces: 53,
    stamina: 62,
    strength: 58,
    tackling: 56,
    technique: 60,
    vision: 59,
    workRate: 63,
    ...overrides,
  };
}

function inboxItemFixture(
  id: string,
  fingerprint: string,
  title: string,
  category: 'CONTRACT' | 'NEWS' | 'PLAYER_MORALE' | 'PLAYER_RAISE' | 'PLAYER_STARTING',
  priority: 'HIGH' | 'LOW' | 'MEDIUM',
  source: string,
  readAt: string | null = null,
) {
  return {
    actionLabel: 'Traiter',
    body: `${title} - contenu`,
    category,
    createdAt: '2026-05-04T12:00:00.000Z',
    fingerprint,
    id,
    metadata: null,
    priority,
    readAt,
    resolvedAt: null,
    source,
    summary: 'Message dynamique depuis la BDD.',
    title,
    updatedAt: '2026-05-04T12:00:00.000Z',
  };
}
