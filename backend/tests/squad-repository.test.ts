import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createSquadRepository } from '../src/modules/squad/squad.repository.js';
import { SQUAD_POSITION_PLAN } from '../src/modules/squad/squad-assignment.js';

describe('createSquadRepository', () => {
  it('bootstraps only the free players needed for every squad assignment with a longer transaction timeout', async () => {
    const createdFreePlayers: any[] = [];
    const assignedPlayers = new Map<string, any>();
    const tacticUpserts: any[] = [];
    const tacticSlots: any[] = [];
    const tacticInstructions: any[] = [];
    let transactionOptions: { timeout?: number } | undefined;

    const tx = {
      club: {
        async findFirst() {
          return {
            division: {
              clubs: [
                {
                  id: 'club-1',
                  kind: 'HUMAN',
                  name: 'JS Test',
                },
                {
                  id: 'club-2',
                  kind: 'BOT',
                  name: 'CR Test',
                },
              ],
              level: 'WILAYA',
            },
            id: 'club-1',
            kind: 'HUMAN',
            name: 'JS Test',
          };
        },
        async findUnique() {
          return {
            budgetMinor: 0,
            monthlyRevenueBase: 0,
            payrollPressureCycles: 0,
            sponsorMonthlyIncomeMinor: 0,
            sponsorTier: 'LOCAL',
            stadiumAvgAttendanceRate: 0,
            stadiumCapacity: 0,
            stadiumConcessionRate: 0,
            stadiumMaintenanceCostMinor: 0,
            stadiumName: 'Stade Test',
            stadiumTicketPriceMinor: 0,
            transferPressure: 0,
          };
        },
        async update() {},
      },
      player: {
        async count(args: { where?: { clubId?: string | null } }) {
          if (args.where?.clubId === null) {
            return createdFreePlayers.filter((player) => player.clubId === null).length;
          }
          return 0;
        },
        async createMany(args: { data: any[] }) {
          for (const player of args.data) {
            createdFreePlayers.push({
              ...player,
              id: `player-${createdFreePlayers.length + 1}`,
            });
          }
        },
        async findMany(args: { where?: { clubId?: string | null }; select?: unknown }) {
          if (args.where?.clubId === null) {
            return createdFreePlayers.filter((player) => player.clubId === null);
          }
          if (typeof args.where?.clubId === 'string' && args.select && 'position' in (args.select as any)) {
            return [...assignedPlayers.values()]
              .filter((player) => player.clubId === args.where?.clubId)
              .map((player) => ({
                displayName: player.displayName,
                id: player.id,
                position: player.position,
              }));
          }
          return [...assignedPlayers.values()].map((player) => ({
            id: player.id,
            jerseyNumber: player.jerseyNumber,
          }));
        },
        async groupBy() {
          const counts = new Map<string, number>();
          for (const player of createdFreePlayers) {
            if (player.clubId !== null) {
              continue;
            }
            counts.set(player.position, (counts.get(player.position) ?? 0) + 1);
          }
          return [...counts].map(([position, count]) => ({
            _count: {
              _all: count,
            },
            position,
          }));
        },
        async update(args: { data: any; where: { id: string } }) {
          const player = createdFreePlayers.find((candidate) => candidate.id === args.where.id);
          if (!player) {
            throw new Error(`Missing player ${args.where.id}`);
          }
          Object.assign(player, {
            clubId: args.data.clubId,
            jerseyNumber: args.data.jerseyNumber,
          });
          assignedPlayers.set(player.id, player);
          return player;
        },
      },
      tactic: {
        async upsert(args: { create: any; update: any; where: { clubId: string } }) {
          const tactic = {
            ...args.create,
            id: `tactic-${args.where.clubId}`,
          };
          tacticUpserts.push(tactic);
          return tactic;
        },
      },
      tacticPlayerInstruction: {
        async createMany(args: { data: any[] }) {
          tacticInstructions.push(...args.data);
        },
        async deleteMany() {},
      },
      tacticSlot: {
        async createMany(args: { data: any[] }) {
          tacticSlots.push(...args.data);
        },
        async deleteMany() {},
      },
    };
    const prisma = {
      async $transaction(callback: (client: typeof tx) => Promise<void>, options?: { timeout?: number }) {
        transactionOptions = options;
        await callback(tx);
      },
    };
    const repository = createSquadRepository(prisma as any);

    await repository.ensureSquadsForManager('manager-1');

    assert.equal(createdFreePlayers.length, SQUAD_POSITION_PLAN.length * 4);
    assert.equal(assignedPlayers.size, SQUAD_POSITION_PLAN.length * 2);
    assert.ok((transactionOptions?.timeout ?? 0) > 5000);
    assert.equal(tacticUpserts.length, 1);
    assert.equal(tacticUpserts[0].clubId, 'club-2');
    assert.equal(tacticSlots.length, 11);
    assert.equal(tacticInstructions.length >= 5, true);
    assert.notEqual(tacticUpserts[0].formation, 'FOUR_THREE_THREE');
  });
});
