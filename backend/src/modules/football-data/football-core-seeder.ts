import type {
  FootballCoreSeedPlan,
  SeedBotClubProfile,
  SeedCity,
  SeedDivisionGroup,
  SeedLeagueLevel,
  SeedRegion,
  SeedSeason,
  SeedWilaya,
} from './seed-plan.js';

export type FootballCoreSeedRepository = {
  deleteBotClubProfilesNotInSlugs: (slugs: string[]) => Promise<void>;
  deleteCitiesNotInSlugs: (slugs: string[]) => Promise<void>;
  upsertBotClubProfile: (botClub: SeedBotClubProfile) => Promise<void>;
  upsertCity: (city: SeedCity) => Promise<void>;
  upsertDivisionGroup: (division: SeedDivisionGroup) => Promise<void>;
  upsertLeagueLevel: (level: SeedLeagueLevel) => Promise<void>;
  upsertRegion: (region: SeedRegion) => Promise<void>;
  upsertSeason: (season: SeedSeason) => Promise<void>;
  upsertWilaya: (wilaya: SeedWilaya) => Promise<void>;
};

export type FootballCoreSeedResult = {
  botClubProfiles: number;
  cities: number;
  divisions: number;
  leagueLevels: number;
  regions: number;
  seasons: number;
  wilayas: number;
};

export class FootballCoreSeeder {
  constructor(private readonly repository: FootballCoreSeedRepository) {}

  async seed(plan: FootballCoreSeedPlan): Promise<FootballCoreSeedResult> {
    for (const region of plan.regions) {
      await this.repository.upsertRegion(region);
    }

    for (const wilaya of plan.wilayas) {
      await this.repository.upsertWilaya(wilaya);
    }

    for (const city of plan.cities) {
      await this.repository.upsertCity(city);
    }
    await this.repository.deleteCitiesNotInSlugs(plan.cities.map((city) => city.slug));

    for (const level of plan.leagueLevels) {
      await this.repository.upsertLeagueLevel(level);
    }

    await this.repository.upsertSeason(plan.season);

    for (const division of plan.divisions) {
      await this.repository.upsertDivisionGroup(division);
    }

    for (const botClub of plan.botClubs) {
      await this.repository.upsertBotClubProfile(botClub);
    }
    await this.repository.deleteBotClubProfilesNotInSlugs(
      plan.botClubs.map((botClub) => botClub.slug),
    );

    return {
      botClubProfiles: plan.botClubs.length,
      cities: plan.cities.length,
      divisions: plan.divisions.length,
      leagueLevels: plan.leagueLevels.length,
      regions: plan.regions.length,
      seasons: 1,
      wilayas: plan.wilayas.length,
    };
  }
}
