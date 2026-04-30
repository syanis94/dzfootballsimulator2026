# Player Pool And Real Squad Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a global free-player pool, assign balanced 25-player squads to clubs, and display real player database fields in squad, club, and tactic screens.

**Architecture:** Make `Player.clubId` nullable so players can exist as free agents, then add focused backend services for pool generation, squad assignment, and team overall calculation. Mobile schemas consume the richer DTOs and the squad detail UI renders real player fields rather than derived placeholders.

**Tech Stack:** Prisma/PostgreSQL, Express service/repository modules, Node `tsx --test`, Expo React Native, Zod, Jest.

---

## File Map

- Modify: `backend/prisma/schema.prisma` for nullable `Player.clubId`.
- Create migration: `backend/prisma/migrations/<timestamp>_player_pool_nullable_club/migration.sql`.
- Create: `backend/src/modules/squad/player-attributes.ts` for shared attribute keys, labels, and mapping helpers.
- Create: `backend/src/modules/squad/team-overall.ts` for best-eleven team overall.
- Create: `backend/src/modules/squad/player-pool-generator.ts` for 10000-player deterministic generation.
- Create: `backend/src/modules/squad/squad-assignment.ts` for picking balanced squads from free players.
- Modify: `backend/src/modules/squad/squad.types.ts`, `squad.repository.ts`, `squad.service.ts`.
- Modify: `backend/src/modules/clubs/club.types.ts`, `club.repository.ts`, `club.service.ts`.
- Modify: `backend/src/modules/tactics/tactics.types.ts`, `tactics.repository.ts`.
- Create: `backend/prisma/seed-player-pool.ts` or extend `backend/prisma/seed.ts` with an explicit pool mode.
- Add tests under `backend/tests/` for generator, assignment, team overall, squad service, club API DTO, tactics DTO.
- Modify: `mobile/src/features/squad/api/squad-api.ts`.
- Modify: `mobile/src/features/tactics/api/tactics-api.ts`.
- Modify: `mobile/src/features/clubs/api/clubs-api.ts`.
- Modify: `mobile/src/features/squad/screens/squad-screen.tsx` and `.test.tsx`.
- Modify: `mobile/src/features/tactics/screens/tactics-screen.tsx` and `.test.tsx`.
- Modify: `mobile/src/app/(tabs)/club.tsx`; add/extend tests if present.

## Task 1: Prisma Player Pool Schema

**Files:**
- Modify: `backend/prisma/schema.prisma`
- Create: `backend/prisma/migrations/<timestamp>_player_pool_nullable_club/migration.sql`
- Test: `backend/tests/player-pool-schema.test.ts`

- [ ] **Step 1: Write the failing schema test**

```ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

test('a player can exist without a club as a free agent', async () => {
  const player = await prisma.player.create({
    data: {
      age: 22,
      displayName: `Free Agent ${Date.now()}`,
      personality: 'PROFESSIONAL',
      position: 'CM',
      preferredFoot: 'RIGHT',
    },
  });

  assert.equal(player.clubId, null);
  await prisma.player.delete({ where: { id: player.id } });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/player-pool-schema.test.ts` from `backend`
Expected: FAIL because `clubId` is required.

- [ ] **Step 3: Update Prisma schema**

Change `Player.clubId String` to `String?`, `club Club @relation(...)` to `Club?`, and keep `@@index([clubId, position])`. Keep `@@unique([clubId, jerseyNumber])`; PostgreSQL allows multiple nulls.

- [ ] **Step 4: Create migration**

Run: `npm run prisma:migrate -- --name player_pool_nullable_club`
Expected: migration alters `Player.clubId` to nullable and adjusts FK behavior.

- [ ] **Step 5: Verify**

Run: `npm run prisma:generate`
Run: `npm run test -- tests/player-pool-schema.test.ts`
Expected: PASS.

## Task 2: Shared Attribute And Overall Helpers

**Files:**
- Create: `backend/src/modules/squad/player-attributes.ts`
- Create: `backend/src/modules/squad/team-overall.ts`
- Modify: `backend/src/modules/squad/player-overall.ts` only if needed for exports
- Test: `backend/tests/team-overall.test.ts`

- [ ] **Step 1: Write failing tests**

Test that `PLAYER_ATTRIBUTE_KEYS` contains all 19 schema attributes and that `calculateTeamOverall(players)` uses the best 11 players, returning a rounded value.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/team-overall.test.ts`
Expected: FAIL because helper files do not exist.

- [ ] **Step 3: Implement helpers**

Export the 19 keys, French labels, attribute group definitions, `mapPlayerAttributes(player)`, and `calculateTeamOverall(players)`.

- [ ] **Step 4: Verify**

Run: `npm run test -- tests/team-overall.test.ts`
Expected: PASS.

## Task 3: Free Player Pool Generator

**Files:**
- Create: `backend/src/modules/squad/player-pool-generator.ts`
- Test: `backend/tests/player-pool-generator.test.ts`

- [ ] **Step 1: Write failing tests**

Cover:
- generates requested count, e.g. 1000 in test
- full names are unique in that sample
- countries include Algeria, Morocco, Tunisia name sets
- every player has all 19 attributes
- free generated players have `clubId` omitted/null and no jersey number

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/player-pool-generator.test.ts`
Expected: FAIL because generator does not exist.

- [ ] **Step 3: Implement generator**

Create deterministic first/last name lists by country. Use a seed string and collision handling. Keep generated overalls mostly between 55 and 70 so assignment can target 60-65.

- [ ] **Step 4: Verify**

Run: `npm run test -- tests/player-pool-generator.test.ts`
Expected: PASS.

## Task 4: Squad Assignment Service

**Files:**
- Create: `backend/src/modules/squad/squad-assignment.ts`
- Modify: `backend/src/modules/squad/squad.repository.ts`
- Modify: `backend/src/modules/squad/squad.types.ts`
- Test: `backend/tests/squad-assignment.test.ts`

- [ ] **Step 1: Write failing tests**

Cover:
- assignment picks exactly 25 players
- composition is 3 GK, 8 DEF, 8 MID, 6 ATT
- selected squad has best-eleven team overall between 60 and 65
- assigned players receive unique jersey numbers 1-25
- assigned players are removed from free pool by setting `clubId`

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/squad-assignment.test.ts`
Expected: FAIL because assignment service does not exist.

- [ ] **Step 3: Implement repository methods**

Add methods like `findFreePlayersByPositionGroups`, `assignPlayersToClub`, and `countFreePlayers`.

- [ ] **Step 4: Implement assignment**

Use the position plan and retry bounded candidate selections until team overall is in range. If there are not enough free players, throw a clear `POOL_EXHAUSTED` domain error.

- [ ] **Step 5: Verify**

Run: `npm run test -- tests/squad-assignment.test.ts`
Expected: PASS.

## Task 5: Club Creation And Lazy Squad Ensuring

**Files:**
- Modify: `backend/src/modules/clubs/club.service.ts`
- Modify: `backend/src/modules/clubs/club.repository.ts`
- Modify: `backend/src/modules/clubs/club.types.ts`
- Modify: `backend/src/modules/squad/squad.service.ts`
- Test: `backend/tests/club-service.test.ts`
- Test: `backend/tests/squad-service.test.ts`

- [ ] **Step 1: Write failing tests**

Add expectations that club creation returns a club with `teamOverall` and creates 25 assigned players. Add a test that `ensureMySquad` fills a human club with no players from the pool.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- tests/club-service.test.ts tests/squad-service.test.ts`
Expected: FAIL because assignment is not wired.

- [ ] **Step 3: Wire services**

After `createForUser`, call squad assignment. In `ensureSquadsForManager`, replace old direct generation with free-pool assignment for clubs without players.

- [ ] **Step 4: Add team overall to public club DTO**

Expose `teamOverall` and optionally `squadAverageOverall`.

- [ ] **Step 5: Verify**

Run: `npm run test -- tests/club-service.test.ts tests/squad-service.test.ts`
Expected: PASS.

## Task 6: Seed Script For Development Pool

**Files:**
- Create: `backend/prisma/seed-player-pool.ts`
- Modify: `backend/package.json`
- Test: `backend/tests/player-pool-seed.test.ts`

- [ ] **Step 1: Write failing test**

Test seed utility functions without deleting real DB data: generation count, uniqueness, and explicit destructive mode flag validation.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- tests/player-pool-seed.test.ts`
Expected: FAIL because seed helper does not exist.

- [ ] **Step 3: Implement explicit script**

Add `db:seed:players` that creates 10000 free players. Add `db:reset:players` only if it requires an explicit argument like `--confirm-reset-player-pool`.

- [ ] **Step 4: Verify**

Run: `npm run test -- tests/player-pool-seed.test.ts`
Expected: PASS.

## Task 7: Full Attributes In Squad And Tactics APIs

**Files:**
- Modify: `backend/src/modules/squad/squad.types.ts`
- Modify: `backend/src/modules/squad/squad.repository.ts`
- Modify: `backend/src/modules/squad/squad.service.ts`
- Modify: `backend/src/modules/tactics/tactics.types.ts`
- Modify: `backend/src/modules/tactics/tactics.repository.ts`
- Test: `backend/tests/squad-service.test.ts`
- Test: `backend/tests/tactics-service.test.ts`

- [ ] **Step 1: Write failing tests**

Assert squad response includes `teamOverall` and every player includes all 19 attributes. Assert tactic response includes `club.teamOverall` and full attributes for `club.players` and slot players.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- tests/squad-service.test.ts tests/tactics-service.test.ts`
Expected: FAIL on missing fields/subset attributes.

- [ ] **Step 3: Implement DTO updates**

Use shared `mapPlayerAttributes` for squad and tactic repositories. Add team overall calculation to squad and tactic club DTOs.

- [ ] **Step 4: Verify**

Run: `npm run test -- tests/squad-service.test.ts tests/tactics-service.test.ts`
Expected: PASS.

## Task 8: Mobile API Schemas

**Files:**
- Modify: `mobile/src/features/squad/api/squad-api.ts`
- Modify: `mobile/src/features/tactics/api/tactics-api.ts`
- Modify: `mobile/src/features/clubs/api/clubs-api.ts`
- Test: add schema tests if local pattern exists, otherwise cover through screen tests

- [ ] **Step 1: Write failing schema/screen expectations**

Expect `teamOverall`, `preferredFoot`, `personality`, and all 19 attributes to parse in squad and tactics payloads. Expect club schema to parse `teamOverall`.

- [ ] **Step 2: Run test to verify it fails**

Run the relevant mobile tests, starting with `npm run test -- squad-screen.test.tsx tactics-screen.test.tsx`.
Expected: FAIL on missing schema/UI support.

- [ ] **Step 3: Update schemas**

Make attributes required where backend guarantees them. Keep backward-compatible optional handling only if tests need mocked older payloads.

- [ ] **Step 4: Verify**

Run: `npm run typecheck`
Expected: PASS.

## Task 9: Squad Header And Real Player Detail UI

**Files:**
- Modify: `mobile/src/features/squad/screens/squad-screen.tsx`
- Modify: `mobile/src/features/squad/screens/squad-screen.test.tsx`

- [ ] **Step 1: Write failing UI test**

Test a player payload with distinctive values: `preferredFoot: LEFT`, `personality: LEADER`, and attributes like `technique: 77`, `handling: 33`. Assert these exact values render. Assert fake labels derived from overall are no longer the only source.

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test -- squad-screen.test.tsx`
Expected: FAIL because details omit those fields.

- [ ] **Step 3: Implement detail sections**

Add profile meta rows, foot indicator row, personality label, and all attribute groups as two-column cards inside existing detail scroll. Use compact styles carefully to avoid overlap.

- [ ] **Step 4: Add header team overall**

Show `GEN equipe <value>` next to player count/formation.

- [ ] **Step 5: Verify**

Run: `npm run test -- squad-screen.test.tsx`
Run: `npm run typecheck`
Expected: PASS.

## Task 10: Tactic And Club Header Team Overall

**Files:**
- Modify: `mobile/src/features/tactics/screens/tactics-screen.tsx`
- Modify: `mobile/src/features/tactics/screens/tactics-screen.test.tsx`
- Modify: `mobile/src/app/(tabs)/club.tsx`
- Add test file for club tab if missing

- [ ] **Step 1: Write failing tests**

Assert tactic header shows `GEN equipe 63`. Assert club tab hero/info panel shows `GEN equipe 63`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -- tactics-screen.test.tsx`
Run club tab test if available.

- [ ] **Step 3: Implement UI**

Use `club.teamOverall` when available. For fallback mocks, compute from players only where the screen already has players.

- [ ] **Step 4: Verify**

Run: `npm run test -- tactics-screen.test.tsx`
Run: `npm run typecheck`
Expected: PASS.

## Task 11: End-To-End Verification

**Files:**
- No new files expected

- [ ] **Step 1: Backend verification**

Run from `backend`:
`npm run test`
`npm run typecheck`
Expected: all pass.

- [ ] **Step 2: Mobile verification**

Run from `mobile`:
`npm run test -- squad-screen.test.tsx tactics-screen.test.tsx`
`npm run typecheck`
Expected: targeted tests and typecheck pass. If full `npm run test` times out, report that explicitly.

- [ ] **Step 3: Manual seed verification**

After approval for destructive dev DB work, run:
`npm run db:seed:players -- --count 10000`
Then query:
`player.count({ where: { clubId: null } })`
Expected: free player pool populated.

- [ ] **Step 4: Manual app verification**

Create a club and confirm:
- club receives 25 players
- team overall is 60-65
- squad detail shows all real fields
- tactic and club headers show team overall
