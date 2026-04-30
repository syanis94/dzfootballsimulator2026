# Mobile

Expo SDK 55 starter using TypeScript, Expo Router, React Query, Zustand, Zod, React Hook Form, SecureStore, AsyncStorage, SVG icons, Jest, and a modular architecture.

## Run

```bash
npm install
npm run start
```

Useful scripts:

```bash
npm run android
npm run ios
npm run web
npm run lint
npm run typecheck
npm run test
```

## Structure

`src/app` contains route files only.

`src/core` contains global infrastructure: config, providers, network helpers, secure storage, theme, and navigation theme.

`src/features` contains isolated app domains. Each feature owns its screens, hooks, state, validation, and service code.

`src/shared` contains UI primitives that can be reused by any feature.

See `docs/architecture.md` for the short architecture note.

The auth frontend expects the API at `http://localhost:4000/api` by default. Change `expo.extra.apiBaseUrl` in `app.json` if your backend runs elsewhere.
