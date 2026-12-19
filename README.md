# Realamor

**Realamor** is a procedural 2D sandbox survival game that runs in the browser. Explore generated biomes, mine ores, craft gear, fight enemies and bosses, complete quests, and team up with friends in real-time co-op rooms.

Built with **React 19 + TypeScript + Vite**, a custom **Canvas 2D game engine**, and an **Express + WebSocket** backend for accounts, friends, and multiplayer.

---

## Features

### Gameplay
- **Procedural world generation** — seeded chunk-based terrain with multiple biomes, caves, and lighting
- **Sandbox survival loop** — mine tiles and ores, collect drops, manage inventory, craft items, fish, farm, and build
- **Combat & progression** — melee/ranged combat, projectiles, enemies, world bosses, XP, levels, coins, and loot
- **Characters & worlds** — multiple playable classes, saved characters, and selectable/persistent worlds
- **NPCs & economy** — shops, quests, and world activities
- **Touch support** — virtual joystick, touch controls, haptic-style vibration settings, and HUD editor for mobile play
- **Accessibility & localization** — settings for controls, graphics, audio, and UI; UI translations for 8 languages

### Online / multiplayer
- **Accounts** — register, login, guest accounts, and guest-to-account upgrade
- **Multiplayer rooms** — real-time co-op for up to 5 players with tile-delta world sync and in-game chat
- **Social** — friends (requests, friend codes, accepts), blocks, reports, notifications, and leaderboards
- **Server-side security** — scrypt-hashed passwords with opaque Bearer session tokens

### Backend
- Single Express server that serves the Vite dev middleware in development and the production `dist/` build otherwise
- WebSocket endpoint at `/ws` for multiplayer rooms
- File-based JSON persistence (`.data/`) — no external database required

---

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React 19, TypeScript, Vite 8, Tailwind CSS 4, Canvas 2D |
| Backend    | Node.js, Express 4, WebSocket (`ws`) |
| Tooling    | `tsx` (dev runner), `esbuild`, `tsc` |

---

## Project Structure

```
├── server.ts              # Express + WebSocket server (auth, social, rooms, persistence)
├── index.html             # App entry HTML
├── vite.config.ts         # Vite + Tailwind + asset-copy plugins
├── src/
│   ├── App.tsx            # Root component: auth → menu → character/world select → game
│   ├── core/              # Game loop, input, camera, audio, event bus
│   ├── engine/            # GameEngine — orchestrates the whole game
│   ├── entities/          # Player, enemies, bosses, NPCs, fauna, drops, particles
│   ├── systems/           # Mining, crafting, inventory, multiplayer, saves, settings, i18n
│   ├── world/             # Chunk generation, noise, lighting
│   ├── render/            # Canvas renderers and textures
│   ├── data/              # Static game data (biomes, items, recipes, quests, ...)
│   └── ui/                # React UI: menus, modals, HUD, touch controls
└── .data/                 # Runtime JSON database (gitignored, auto-created)
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 22 (recommended) — `npm start` runs `server.ts` directly via Node's TypeScript support
- `npm` (or `bun` — a `bun.lock` is included)

### Install

```bash
npm install
```

### Environment variables

Copy `.env.example` to `.env` (optional — the game core works without it):

```bash
cp .env.example .env
```

| Variable        | Required | Description                                   |
|-----------------|----------|-----------------------------------------------|
| `GEMINI_API_KEY`| No       | Reserved for optional Gemini API integrations |
| `APP_URL`       | No       | Public URL of the deployment                  |
| `PORT`          | No       | Server port (default `3000`)                  |

### Run in development

```bash
npm run dev
```

This starts `tsx server.ts`, which mounts the Vite dev server with HMR and the game API/WebSocket on `http://localhost:3000`.

### Production build

```bash
npm run build   # outputs to dist/
npm start       # serves dist/ + API on PORT
```

### Other scripts

| Command         | Description                        |
|-----------------|------------------------------------|
| `npm run lint`  | Type-check with `tsc --noEmit`     |
| `npm run preview` | Preview the production build     |
| `npm run clean` | Remove `dist/` and `server.js`     |

---

## API Overview

REST endpoints (all under `/api`, authenticated via `Authorization: Bearer <token>` unless noted):

- **Auth** — `POST /api/auth/register`, `/login`, `/guest`, `/upgrade-guest`, `/logout`; `GET /api/me`
- **Progress** — `POST /api/me/progress`, `POST /api/quests/:questId/claim`
- **Social** — user search/profile, friend requests/respond/report, notifications
- **Multiplayer** — `GET/POST /api/rooms`, `POST /api/rooms/join`, room invites
- **Misc** — `GET /api/leaderboard`

Real-time multiplayer uses the WebSocket endpoint at `/ws` with tile-delta sync and chat messages (max 5 players per room).

---

## Deployment

The app is a single Node process — deploy it anywhere Node runs:

```bash
npm ci
npm run build
npm start
```

Set `PORT` and `APP_URL` for your platform (e.g. Railway, Render, Fly.io, or a VPS behind a reverse proxy). WebSocket support must be enabled on the platform.

User data is stored in `.data/veyloria_db.json` on the local filesystem — mount a persistent volume if you need data to survive redeploys.

---

## License

Private / all rights reserved. Add a license file if you plan to open-source this project.
