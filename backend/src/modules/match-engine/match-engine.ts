import type {
  MatchEngineEvent,
  MatchEngineInput,
  MatchEnginePlayer,
  MatchEngineResult,
  MatchEngineTeam,
  MatchPlayerRating,
  MatchTeamStats,
} from './match-engine.types.js';

type TeamComputation = {
  averageFatigue: number;
  averageMorale: number;
  power: number;
};

export function simulateMatch(input: MatchEngineInput): MatchEngineResult {
  const rng = createRng(input.seed);
  const homeComputation = computeTeam(input.home, input.homeAdvantage);
  const awayComputation = computeTeam(input.away, 0);
  const possession = computePossession(homeComputation.power, awayComputation.power, input.homeAdvantage, rng);
  const homeXg = computeXg(homeComputation.power, awayComputation.power, possession.home, input.homeAdvantage, rng);
  const awayXg = computeXg(awayComputation.power, homeComputation.power, possession.away, 0, rng);
  const homeGoals = goalsFromXg(homeXg, rng);
  const awayGoals = goalsFromXg(awayXg, rng);
  const homeShots = computeShots(homeXg, homeGoals, rng);
  const awayShots = computeShots(awayXg, awayGoals, rng);
  const homeShotsOnTarget = computeShotsOnTarget(homeXg, homeShots, homeGoals, rng);
  const awayShotsOnTarget = computeShotsOnTarget(awayXg, awayShots, awayGoals, rng);
  const homeDiscipline = computeDiscipline(input.home, homeComputation, rng);
  const awayDiscipline = computeDiscipline(input.away, awayComputation, rng);
  const events = buildEvents({
    awayGoals,
    awayTeam: input.away,
    homeGoals,
    homeTeam: input.home,
    rng,
    stats: {
      away: {
        fouls: awayDiscipline.fouls,
        injuries: awayDiscipline.injuries,
        possession: possession.away,
        redCards: awayDiscipline.redCards,
        shots: awayShots,
        shotsOnTarget: awayShotsOnTarget,
        xG: awayXg,
        yellowCards: awayDiscipline.yellowCards,
      },
      home: {
        fouls: homeDiscipline.fouls,
        injuries: homeDiscipline.injuries,
        possession: possession.home,
        redCards: homeDiscipline.redCards,
        shots: homeShots,
        shotsOnTarget: homeShotsOnTarget,
        xG: homeXg,
        yellowCards: homeDiscipline.yellowCards,
      },
    },
  });

  return {
    events,
    playerRatings: buildRatings({
      awayGoals,
      awayTeam: input.away,
      events,
      homeGoals,
      homeTeam: input.home,
      rng,
    }),
    score: {
      away: awayGoals,
      home: homeGoals,
    },
    stats: {
      away: {
        fouls: awayDiscipline.fouls,
        injuries: awayDiscipline.injuries,
        possession: possession.away,
        redCards: awayDiscipline.redCards,
        shots: awayShots,
        shotsOnTarget: awayShotsOnTarget,
        xG: awayXg,
        yellowCards: awayDiscipline.yellowCards,
      },
      home: {
        fouls: homeDiscipline.fouls,
        injuries: homeDiscipline.injuries,
        possession: possession.home,
        redCards: homeDiscipline.redCards,
        shots: homeShots,
        shotsOnTarget: homeShotsOnTarget,
        xG: homeXg,
        yellowCards: homeDiscipline.yellowCards,
      },
    },
  };
}

function computeTeam(team: MatchEngineTeam, homeAdvantage: number): TeamComputation {
  const players = team.players.length > 0 ? team.players : [fallbackPlayer(team.id)];
  const averageOverall = average(players.map((player) => player.overall));
  const averageMorale = average(players.map((player) => player.morale));
  const averageFatigue = average(players.map((player) => player.fatigue));
  const mentalityBonus =
    team.tactic.mentality === 'ATTACKING' ? 1.5 : team.tactic.mentality === 'DEFENSIVE' ? -0.6 : 0.3;
  const tempoBonus = team.tactic.tempo === 'FAST' ? 0.8 : team.tactic.tempo === 'SLOW' ? -0.2 : 0.3;
  const pressingBonus = team.tactic.pressing === 'HIGH' ? 0.7 - averageFatigue / 90 : team.tactic.pressing === 'LOW' ? -0.2 : 0.2;

  return {
    averageFatigue,
    averageMorale,
    power: averageOverall + (averageMorale - 50) * 0.13 - averageFatigue * 0.11 + homeAdvantage + mentalityBonus + tempoBonus + pressingBonus,
  };
}

function computePossession(homePower: number, awayPower: number, homeAdvantage: number, rng: () => number) {
  const home = clamp(Math.round(50 + (homePower - awayPower) * 0.85 + homeAdvantage * 0.25 + rngRange(rng, -2, 2)), 35, 65);
  return {
    away: 100 - home,
    home,
  };
}

function computeXg(power: number, opponentPower: number, possession: number, homeAdvantage: number, rng: () => number) {
  const xg = 1.05 + (power - opponentPower) * 0.045 + (possession - 50) * 0.018 + homeAdvantage * 0.035 + rngRange(rng, -0.12, 0.12);
  return round(clamp(xg, 0.25, 3.4), 2);
}

function goalsFromXg(xg: number, rng: () => number) {
  const chanceCount = clamp(Math.round(xg * 2.2 + rngRange(rng, 0, 2)), 1, 8);
  let goals = 0;

  for (let index = 0; index < chanceCount; index += 1) {
    const chanceQuality = clamp((xg / chanceCount) * rngRange(rng, 0.75, 1.55), 0.04, 0.72);
    if (rng() < chanceQuality) {
      goals += 1;
    }
  }

  return Math.min(goals, 6);
}

function computeShots(xg: number, goals: number, rng: () => number) {
  return Math.max(goals, Math.round(xg * 5 + rngRange(rng, 1, 4)));
}

function computeShotsOnTarget(xg: number, shots: number, goals: number, rng: () => number) {
  return clamp(Math.max(goals, Math.round(xg * 2.15 + rngRange(rng, 0, 2))), goals, shots);
}

function computeDiscipline(team: MatchEngineTeam, computation: TeamComputation, rng: () => number) {
  const pressure = team.tactic.pressing === 'HIGH' ? 3 : team.tactic.pressing === 'LOW' ? -1 : 1;
  const fatiguePressure = computation.averageFatigue / 15;
  const fouls = clamp(Math.round(7 + pressure + fatiguePressure + rngRange(rng, -2, 4)), 4, 22);
  const yellowCards = clamp(Math.round(fouls / 6 + rngRange(rng, -0.5, 1.4)), 0, 5);
  const redCards = yellowCards >= 4 && rng() < 0.18 ? 1 : 0;
  const injuries = computation.averageFatigue > 70 && rng() < 0.28 ? 1 : rng() < 0.04 ? 1 : 0;

  return {
    fouls,
    injuries,
    redCards,
    yellowCards,
  };
}

function buildEvents(input: {
  awayGoals: number;
  awayTeam: MatchEngineTeam;
  homeGoals: number;
  homeTeam: MatchEngineTeam;
  rng: () => number;
  stats: { away: MatchTeamStats; home: MatchTeamStats };
}) {
  const events: MatchEngineEvent[] = [];
  events.push(...goalEvents(input.homeTeam, input.homeGoals, input.rng));
  events.push(...goalEvents(input.awayTeam, input.awayGoals, input.rng));
  events.push(...cardEvents(input.homeTeam, input.stats.home.yellowCards, 'YELLOW_CARD', input.rng));
  events.push(...cardEvents(input.awayTeam, input.stats.away.yellowCards, 'YELLOW_CARD', input.rng));
  events.push(...cardEvents(input.homeTeam, input.stats.home.redCards, 'RED_CARD', input.rng));
  events.push(...cardEvents(input.awayTeam, input.stats.away.redCards, 'RED_CARD', input.rng));
  events.push(...injuryEvents(input.homeTeam, input.stats.home.injuries, input.rng));
  events.push(...injuryEvents(input.awayTeam, input.stats.away.injuries, input.rng));

  return events.sort((left, right) => left.minute - right.minute || left.type.localeCompare(right.type));
}

function goalEvents(team: MatchEngineTeam, goals: number, rng: () => number) {
  return Array.from({ length: goals }, () => {
    const scorer = pickOutfieldPlayer(team.players, rng);
    return {
      clubId: team.id,
      description: `${scorer.name} marque pour ${team.name}.`,
      metadata: {
        teamName: team.name,
      },
      minute: randomMinute(rng),
      playerId: scorer.id,
      type: 'GOAL' as const,
    };
  });
}

function cardEvents(
  team: MatchEngineTeam,
  count: number,
  type: 'RED_CARD' | 'YELLOW_CARD',
  rng: () => number,
) {
  return Array.from({ length: count }, () => {
    const player = pickOutfieldPlayer(team.players, rng);
    return {
      clubId: team.id,
      description: `${player.name} reçoit ${type === 'RED_CARD' ? 'un carton rouge' : 'un carton jaune'}.`,
      minute: randomMinute(rng),
      playerId: player.id,
      type,
    };
  });
}

function injuryEvents(team: MatchEngineTeam, count: number, rng: () => number) {
  return Array.from({ length: count }, () => {
    const player = pickOutfieldPlayer(team.players, rng);
    return {
      clubId: team.id,
      description: `${player.name} sort sur blessure.`,
      metadata: {
        severity: rng() < 0.75 ? 'minor' : 'medium',
      },
      minute: randomMinute(rng),
      playerId: player.id,
      type: 'INJURY' as const,
    };
  });
}

function buildRatings(input: {
  awayGoals: number;
  awayTeam: MatchEngineTeam;
  events: MatchEngineEvent[];
  homeGoals: number;
  homeTeam: MatchEngineTeam;
  rng: () => number;
}): MatchPlayerRating[] {
  return [
    ...teamRatings(input.homeTeam, input.homeGoals - input.awayGoals, input.events, input.rng),
    ...teamRatings(input.awayTeam, input.awayGoals - input.homeGoals, input.events, input.rng),
  ];
}

function teamRatings(team: MatchEngineTeam, goalDifference: number, events: MatchEngineEvent[], rng: () => number) {
  return team.players.map((player) => {
    const goalBonus = events.filter((event) => event.type === 'GOAL' && event.playerId === player.id).length * 0.55;
    const cardPenalty = events.filter(
      (event) => (event.type === 'YELLOW_CARD' || event.type === 'RED_CARD') && event.playerId === player.id,
    ).length * 0.22;
    const injuryPenalty = events.some((event) => event.type === 'INJURY' && event.playerId === player.id) ? 0.35 : 0;
    const rating =
      6.3 +
      (player.overall - 60) * 0.035 +
      (player.morale - 50) * 0.012 -
      player.fatigue * 0.008 +
      goalDifference * 0.12 +
      goalBonus -
      cardPenalty -
      injuryPenalty +
      rngRange(rng, -0.18, 0.18);

    return {
      clubId: team.id,
      playerId: player.id,
      rating: round(clamp(rating, 4.5, 9.8), 1),
    };
  });
}

function pickOutfieldPlayer(players: MatchEnginePlayer[], rng: () => number) {
  const pool = players.filter((player) => player.position !== 'GK');
  return pool[Math.floor(rng() * pool.length)] ?? players[0] ?? fallbackPlayer('fallback');
}

function randomMinute(rng: () => number) {
  return clamp(Math.round(rngRange(rng, 1, 90)), 1, 90);
}

function fallbackPlayer(teamId: string): MatchEnginePlayer {
  return {
    fatigue: 30,
    id: `${teamId}-fallback-player`,
    morale: 60,
    name: 'Joueur',
    overall: 55,
    position: 'MF',
  };
}

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function round(value: number, precision: number) {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

function rngRange(rng: () => number, min: number, max: number) {
  return min + (max - min) * rng();
}

function createRng(seed: string) {
  let state = hashSeed(seed);

  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(seed: string) {
  let hash = 2166136261;
  for (const char of seed) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
