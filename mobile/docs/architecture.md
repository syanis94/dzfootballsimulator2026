# Architecture

This app uses Expo Router with a modular source tree.

`src/app` contains route files only. Route components delegate to feature screens.

`src/core` contains app-wide infrastructure: configuration, providers, network helpers, storage, and theme.

`src/features` contains isolated product domains. Each feature owns its screens, state, validation, hooks, and API access.

`src/shared` contains reusable UI primitives that do not know about feature-specific state.

Install Expo native packages with `npx expo install` so versions stay compatible with the active Expo SDK. Install pure JavaScript packages with `npm install`.
