# Player Pool And Real Squad Data Design

## Goal

Build a Top Eleven-style player data model where players exist as real, unique records, clubs receive balanced squads from a global free-player pool, and mobile screens show real database fields instead of derived placeholder values.

## Current Context

The local database already has `Player` rows with `preferredFoot`, `personality`, and 19 numeric attributes. The squad endpoint maps these fields, but the squad detail screen currently displays a reduced, derived attribute view. The tactics endpoint returns only a smaller attribute subset, and the club endpoint does not expose team overall. Current squad creation is lazy: it generates 25 players for a club only when `ensureSquadsForManager` runs and only if that club has no players.

The database also contains many clubs created over time. A fixed seed of 3000 assigned players does not scale cleanly if every club must receive 25 players. The better model is a reusable free-player pool.

## Recommended Model

Use a global pool of unique players:

- `Player.clubId = null` means the player is free in the pool.
- `Player.clubId = <club id>` means the player belongs to one club.
- A player is not copied between clubs.
- Club creation assigns 25 available players from the pool.
- If the pool is low, generate more free players before assignment.

This keeps player identity stable for future contracts, transfers, training, injuries, history, and market systems.

## Squad Composition

Every new club receives 25 players with this position plan:

- 3 goalkeepers
- 8 defenders
- 8 midfielders
- 6 attackers

The selected squad must be balanced so the best starting eleven in the default formation has a team overall between 60 and 65. The team overall shown in headers is the rounded average of the best eleven, not the full 25-player average. The full squad average can remain available as a secondary stat.

## Data Flow

Backend:

- Update Prisma so `Player.clubId` is nullable and existing relation deletes do not break free players.
- Add a player-pool generator able to create thousands of unique North African names with Algerian, Moroccan, and Tunisian name sets.
- Add a squad assignment service that chooses free players by position group and target team strength.
- Update club creation to assign a squad immediately after creating the club.
- Update lazy squad ensuring so existing clubs without players can also receive a balanced squad from the pool.
- Update tactic data mapping to return the full player attribute set.
- Add team overall values to squad, club, and tactic responses.

Mobile:

- Update API schemas to accept full player attributes everywhere players appear.
- Show `GEN equipe` in squad, club, and tactic headers.
- Rework `SquadScreen` player detail to display real database fields.
- Display all attributes in grouped two-column cards with vertical scrolling.
- Add preferred-foot UI with left/right foot indicators and highlight the stronger foot. For `BOTH`, highlight both.
- Display personality, status, morale, fatigue, potential, contract, salary, value, and release clause.

## Attribute Groups

Use the existing 19 database attributes and display all of them:

- Technique: `technique`, `dribbling`, `passing`, `crossing`, `finishing`, `setPieces`
- Physical: `pace`, `stamina`, `strength`, `agility`, `heading`
- Mental: `vision`, `decisions`, `workRate`, `leadership`, `positioning`
- Goalkeeper / defensive: `reflexes`, `handling`, `tackling`

Labels should be localized in French.

## Seed Behavior

Create a deterministic seed script for the free-player pool:

- Clear old generated players when intentionally reseeding development data.
- Create 10000 free players by default.
- Ensure names are unique enough for the seed target. If a generated full name collides, add a short region/initial suffix or regenerate.
- Keep attributes in realistic ranges so assigned squads can form a starting eleven between 60 and 65.
- Assign contracts only when players join a club, not while they are free, unless the existing domain requires contracts for all players.

## Safety Rules

Because reseeding deletes or reassigns data, destructive database commands should be explicit scripts and not hidden inside normal app startup. Development reseed can be run manually. Production-like flows should assign from existing free players without wiping data.

## Testing

Tests should cover:

- Player pool generation creates unique players with full attributes.
- Squad assignment returns exactly 25 players with the expected role distribution.
- Assigned squad best-eleven overall is between 60 and 65.
- Players are no longer free after assignment.
- Club creation triggers squad assignment.
- Squad/tactics/club API responses include team overall and full player attributes where relevant.
- Squad player detail renders preferred foot, personality, and all attributes from the real player payload.
