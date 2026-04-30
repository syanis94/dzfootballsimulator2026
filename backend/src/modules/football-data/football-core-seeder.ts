import type {
  FootballCoreSeedPlan,
  SeedBotClubProfile,
  SeedCity,
  SeedDivision,
  SeedSeason,
  SeedWilaya,
} from './seed-plan.js';

export type FootballCoreSeedRepository = {
  upsertBotClubProfile: (botClub: SeedBotClubProfile) => Promise<void>;
  upsertCity: (city: SeedCity) => Promise<void>;
  upsertDivision: (division: SeedDivision) => Promise<void>;
  upsertSeason: (season: SeedSeason) => Promise<void>;
  upsertWilaya: (wilaya: SeedWilaya) => Promise<void>;
};

export type FootballCoreSeedResult = {
  botClubProfiles: number;
  cities: number;
  divisions: number;
  seasons: number;
  wilayas: number;
};

export class FootballCoreSeeder {
  constructor(private readonly repository: FootballCoreSeedRepository) {}

  async seed(plan: FootballCoreSeedPlan): Promise<FootballCoreSeedResult> {
    for (const wilaya of plan.wilayas) {
      await this.repository.upsertWilaya(wilaya);
    }

    for (const city of plan.cities) {
      await this.repository.upsertCity(city);
    }

    await this.repository.upsertSeason(plan.season);
    await this.repository.upsertDivision(plan.division);

    for (const botClub of plan.botClubs) {
      await this.repository.upsertBotClubProfile(botClub);
    }

    return {
      botClubProfiles: plan.botClubs.length,
      cities: plan.cities.length,
      divisions: 1,
      seasons: 1,
      wilayas: plan.wilayas.length,
    };
  }
}
