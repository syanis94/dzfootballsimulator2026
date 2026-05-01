# Football Simulator DZ API

Node.js Express API with TypeScript, Prisma, PostgreSQL, modular auth, email OTP, guest sessions, validation, rate limiting, and secure defaults.

## Setup

```bash
npm install
cp .env.example .env
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

No raw SQL is used. Database access goes through Prisma Client only.

Every database schema change must ship with a Prisma migration. After editing `prisma/schema.prisma`, run `npm run prisma:migrate -- --name <change_name>` before starting the API.

## Local World Reset

To delete all users, clubs, players, tactics, fixtures, matches, standings, bot profiles, seasons, regions, wilayas, and generated game data, then reseed the Algerian pyramid:

```bash
npm run db:reset-world
```

Run this only locally or in a controlled admin environment. It is not exposed as a public production action.

## Auth Endpoints

Base URL: `http://localhost:4000/api`

`POST /auth/register` creates or refreshes an unverified manager account, hashes the password, stores a hashed OTP, and sends the OTP email.

`POST /auth/login` verifies email/password first, then sends a login OTP.

`POST /auth/otp/confirm` verifies the OTP and returns an access token.

`POST /auth/guest` creates a guest session without email or password.

OTP delivery uses SMTP when `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` are configured. In development without SMTP, the backend logs the OTP to the console and never returns the code in the API response.
