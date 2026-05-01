# Algerian Football Pyramid Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the DZ Football 2026 Algerian pyramid foundation: 58 wilayas, regions/sectors, 15-club wilaya groups, bot replacement, safe reset/seed, and matching auth/loading screens.

**Architecture:** Extend the existing Prisma models instead of renaming the whole app domain. Keep compatibility with existing `Division`, `Club`, `Season`, `Fixture`, and `Standing`, while adding `Region`, `LeagueLevel`, geography links, 15-club schedules with byes, and backend-computed flags.

**Tech Stack:** Node/Express, Prisma/PostgreSQL, TypeScript, Expo React Native, Jest, node:test.

---

### Task 1: Data Model And Seed Plan

**Files:**
- Modify: `backend/prisma/schema.prisma`
- Create: `backend/prisma/migrations/20260430230000_algerian_pyramid/migration.sql`
- Modify: `backend/src/modules/football-data/algeria-data.ts`
- Modify: `backend/src/modules/football-data/seed-plan.ts`
- Modify: `backend/src/modules/football-data/football-core-seeder.ts`
- Modify: `backend/src/modules/football-data/prisma-football-core-repository.ts`
- Test: `backend/tests/football-core-seeder.test.ts`

- [ ] Write failing tests for 58 wilayas, coherent region/sector mapping, and wilaya group seed metadata.
- [ ] Add Prisma models/fields for region, sector, league level, division group metadata, club geography, standings flags, and nullable bye fixtures.
- [ ] Expand seed plan with all 58 wilayas and default league levels.
- [ ] Update seeder repository to upsert regions, wilayas, league levels, season, and first wilaya groups.
- [ ] Run backend tests and Prisma generate.

### Task 2: 15-Club Calendar With Byes

**Files:**
- Modify: `backend/src/modules/competitions/schedule-generator.ts`
- Test: `backend/tests/competition-schedule.test.ts`

- [ ] Write failing tests for 15 clubs, 30 matchdays, 28 matches per club, and 2 byes.
- [ ] Update round-robin generator to support odd club counts with bye fixtures.
- [ ] Verify deterministic pairings and no self matches.

### Task 3: Club Assignment And Bot Replacement

**Files:**
- Modify: `backend/src/modules/clubs/club.service.ts`
- Modify: `backend/src/modules/clubs/club.repository.ts`
- Modify: `backend/src/modules/clubs/club.types.ts`
- Test: `backend/tests/club-service.test.ts`

- [ ] Write failing tests for new user starting in Ligue Wilaya and replacing the best bot.
- [ ] Implement wilaya-group lookup/creation, 15 bot fill, best bot replacement, and standing/fixture preservation.
- [ ] Keep existing public club response compatible.

### Task 4: Reset Script And Public API Flags

**Files:**
- Create: `backend/prisma/reset-world.ts`
- Modify: `backend/package.json`
- Modify: `backend/README.md`
- Modify: `backend/src/modules/competitions/competition.types.ts`
- Modify: `backend/src/modules/competitions/competition.repository.ts`
- Modify: `backend/src/modules/competitions/competition.controller.ts`
- Modify: `backend/src/modules/competitions/competition.routes.ts`
- Test: `backend/tests/competition-service.test.ts`

- [ ] Add transaction-safe local reset script that deletes ownership-linked data and reseeds the world.
- [ ] Return promotion/relegation/current-user flags from standings.
- [ ] Add `/api/divisions/me`, `/api/standings/me`, and `/api/home/me` compatible responses.

### Task 5: Mobile Auth Theme And Rankings Flags

**Files:**
- Modify: `mobile/src/features/auth/screens/otp-screen.tsx`
- Modify: `mobile/src/features/auth/screens/register-screen.tsx`
- Modify: `mobile/src/shared/components/game-loading-screen.tsx`
- Modify: `mobile/src/features/auth/api/auth-api.ts`
- Modify: `mobile/src/features/auth/validation/register-schema.ts`
- Modify: `mobile/src/features/clubs/data/club-options.ts`
- Modify: `mobile/src/features/competitions/api/competitions-api.ts`
- Modify: `mobile/src/features/competitions/screens/standings-screen.tsx`
- Modify: `mobile/src/features/home/screens/home-screen.tsx`
- Test: matching mobile screen tests

- [ ] Add wilaya to registration payload and UI.
- [ ] Restyle OTP/register using the existing DZ Football 2026 stadium background/panel language.
- [ ] Leave loading progress dynamic and keep “Chargement...”.
- [ ] Use backend flags for promotion/relegation/current club colors.
- [ ] Run mobile tests, typecheck, lint.
