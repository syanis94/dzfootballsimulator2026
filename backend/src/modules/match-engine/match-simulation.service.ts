import { AppError } from '../../http/app-error.js';
import { isPreMatchConferenceOpen } from './match-interview.constants.js';
import { simulateMatch } from './match-engine.js';
import { getMatchFullTimeAt } from './match-timing.constants.js';
import type {
  SimulatableFixture,
  MatchSimulationRepository,
  PublicMatchSimulationResult,
  StandingDelta,
} from './match-simulation.types.js';

type MatchNewsPublisher = {
  publishPlayerHeadline(input: {
    clubId: string;
    clubName: string;
    divisionId: string;
    playerName: string;
    type: 'PLAYER_MOTM';
  }): Promise<unknown>;
};

export class MatchSimulationService {
  constructor(
    private readonly repository: MatchSimulationRepository,
    private readonly newsPublisher?: MatchNewsPublisher,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async simulateNextMatch(userId: string): Promise<PublicMatchSimulationResult> {
    const fixture = await this.repository.findNextFixtureForManager(userId);

    if (!fixture) {
      throw new AppError('Aucun prochain match à simuler.', 404, 'NEXT_MATCH_NOT_FOUND');
    }

    if (fixture.status === 'PLAYED' || fixture.hasFinishedMatch) {
      throw new AppError('Ce match est déjà terminé.', 409, 'MATCH_ALREADY_PLAYED');
    }

    const hasPreMatchInterview = await this.repository.hasSubmittedMatchInterview(
      fixture.managerClubId,
      fixture.id,
      'PRE_MATCH',
    );
    if (!hasPreMatchInterview && isPreMatchConferenceOpen(fixture.scheduledAt, this.clock())) {
      throw new AppError(
        'La conférence de presse avant-match doit être publiée avant la simulation.',
        409,
        'PRE_MATCH_INTERVIEW_REQUIRED',
      );
    }

    const seed = buildMatchSeed(fixture);
    const engineResult = simulateMatch({
      away: fixture.away,
      home: fixture.home,
      homeAdvantage: 5,
      seed,
    });
    const publicResult = {
      ...engineResult,
      divisionId: fixture.divisionId,
      fixtureId: fixture.id,
      matchday: fixture.matchday,
    };
    const finishedAt = getMatchFullTimeAt(fixture.scheduledAt, this.clock());

    const savedSimulation = await this.repository.saveSimulation({
      engineResult,
      events: engineResult.events,
      fixture,
      match: {
        awayScore: engineResult.score.away,
        homeScore: engineResult.score.home,
        playedAt: finishedAt,
        seed,
        status: 'FINISHED',
      },
      publicResult,
      standingDeltas: {
        away: calculateStandingDelta(engineResult.score.away, engineResult.score.home),
        home: calculateStandingDelta(engineResult.score.home, engineResult.score.away),
      },
    });
    await this.publishMatchNews(fixture, engineResult.playerRatings);

    return savedSimulation;
  }

  private async publishMatchNews(
    fixture: SimulatableFixture,
    playerRatings: PublicMatchSimulationResult['playerRatings'],
  ) {
    if (!this.newsPublisher || playerRatings.length === 0) {
      return;
    }

    const bestRating = playerRatings.reduce((best, current) =>
      current.rating > best.rating ? current : best,
    );
    if (bestRating.clubId !== fixture.managerClubId) {
      return;
    }

    const managerTeam = fixture.managerClubId === fixture.homeClubId ? fixture.home : fixture.away;
    const player = managerTeam.players.find((candidate) => candidate.id === bestRating.playerId);
    if (!player) {
      return;
    }

    try {
      await this.newsPublisher.publishPlayerHeadline({
        clubId: managerTeam.id,
        clubName: managerTeam.name,
        divisionId: fixture.divisionId,
        playerName: player.name,
        type: 'PLAYER_MOTM',
      });
    } catch (error) {
      console.warn('Unable to publish match news headline.', error);
    }
  }
}

export function calculateStandingDelta(goalsFor: number, goalsAgainst: number): StandingDelta {
  const won = goalsFor > goalsAgainst ? 1 : 0;
  const drawn = goalsFor === goalsAgainst ? 1 : 0;
  const lost = goalsFor < goalsAgainst ? 1 : 0;

  return {
    drawn,
    goalDifference: goalsFor - goalsAgainst,
    goalsAgainst,
    goalsFor,
    lost,
    played: 1,
    points: won ? 3 : drawn ? 1 : 0,
    won,
  };
}

function buildMatchSeed(fixture: {
  awayClubId: string;
  homeClubId: string;
  id: string;
  matchday: number;
  seasonId: string;
}) {
  return `${fixture.seasonId}:${fixture.id}:${fixture.matchday}:${fixture.homeClubId}:${fixture.awayClubId}`;
}
