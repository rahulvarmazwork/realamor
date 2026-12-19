# 🗡️ Realamor

> *Dig deep. Battle worse. Build weirder.*

**Realamor** is a browser-based **procedural 2D sandbox survival game** — part Terraria, part studio sandbox, part social hangout. You spawn on a procedurally generated surface, pick a class, and carve your way down through five vertical layers of a living world: from sunlit meadows to glowing mushroom caverns, crimson corruption zones, and the molten Underworld itself.

Mine. Craft. Fish. Farm. Summon bosses. Make friends. Get raided by meteors. Repeat.

Everything runs client-side in a custom **Canvas 2D engine** — no game engine, no WebGL, just math, tiles, and paint.

---

## ✨ What makes it fun

- **Every world is different** — seeded chunk-based terrain with 10 distinct biomes and 5 depth layers (Space → Surface → Underground → Caverns → Underworld)
- **Real stakes** — hunger-free but danger-full: 18 hostile creature types with unique AI (lunging wolves, diving wasps, blinking imps, ambush plants…) plus 3 multi-phase raid bosses
- **Sandbox depth** — 60+ items across tools, weapons, placeable blocks, stations, summon totems, gear, and consumables, tied together by 15+ crafting recipes
- **A world that reacts** — dynamic weather (rain & snow), day/night cycles, and random world events: **meteor showers**, **ember nights**, and **treasure breezes**
- **Multiplayer that matters** — drop into a 5-player co-op room and share the same destructible world in real time, tile delta by tile delta

---

## 🌍 World & Exploration

| Feature | Details |
|---|---|
| Biomes | Verdant Forest, Sunbaked Dunes, Frostpeak Tundra, Jungle, Ocean, Glowing Mushroom, Corruption, Crimson, Hallow, Underworld |
| Depth layers | 5 vertical layers from sky to core |
| World sizes | Small (400×200), Medium (544×224), Large (704×256) tiles |
| Evil modes | Corruption & Crimson world variants |
| Terrain | Procedural noise-based generation, caves, ores, water, trees per biome |
| Events | Meteor showers, ember nights, treasure breezes, rain, snow |
| Saves | IndexedDB persistence with 3 world slots (+ localStorage fallback) |

## ⚔️ Combat & Progression

- **4 playable classes** — Vanguard (melee), Ranger (projectiles), Arcanist (magic), Warden (pet summoner with a spirit wisp that fights alongside you)
- **Deep character creator** — 8 hairstyles, 6 eye styles, 6 vanity outfits, full color customization for skin/hair/eyes/shirt/pants
- **18 enemy types** — each with unique stats, palettes, AI behaviors, spawn rules (day/night, depth band, biome), and loot tables
- **3 epic bosses** — *Verdant Warden*, *Crystal Colossus*, and the segmented *Ashen Wyrm*, each summoned via crafted totems and dropping unique gear
- **Progression** — XP, levels, coins, gear with equipment slots, and an equipment preview canvas

## 🛠️ Crafting, Gathering & Life Skills

- **Mining & building** — break and place tiles, tools with tiers, ore veins at depth
- **Crafting** — workbench-style recipes: planks, bars, weapons, stations, and boss-summoning idols
- **Fishing** — cast a line, reel in fish *and* treasure
- **Farming** — plant and harvest crops like the Life Fruit
- **Critter catching** — 20+ ambient species (birds, mammals, fish, insects) catchable with a Bird Net
- **NPCs & shops** — villagers with names, roles, and shops to spend your coins

## 👥 Multiplayer & Social

- **Real-time co-op** — up to **5 players per room** over WebSocket, with synchronized tile edits, player positions, and chat
- **Room codes & invites** — create/join rooms, invite friends directly
- **Full account system** — register/login, **guest mode** that upgrades seamlessly into a real account, scrypt-hashed passwords, opaque session tokens
- **Friends** — friend codes, requests, accepts, blocks, and reports
- **Profile & progression cloud** — XP, coins, stats (tiles mined, bosses slain, fish caught…), achievements, badges, quests, leaderboards, and presence statuses

## 🎮 Polish & Accessibility

- **Touch controls** — virtual joystick, customizable button layouts, left-handed mode, and per-control sensitivity sliders
- **HUD editor** — drag-and-drop UI customization for your playstyle
- **8 languages** — English, Hindi, Spanish, French, German, Japanese, Korean, Portuguese, Chinese
- **Granular settings** — control presets, sprint/jump modes, graphics quality, vibration/haptics per event, accessibility CSS options
- **Minimap, boss health bars, hotbar, debug overlay** — the full HUD suite

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS 4 |
| Game engine | Custom Canvas 2D — fixed-timestep loop, chunked tile world, dynamic lighting, procedural sprites |
| Backend | Node.js, Express 4, WebSocket (`ws`) |
| Persistence | File-based JSON DB (`.data/`), client saves in IndexedDB |
| Tooling | `tsx`, `esbuild`, `tsc` |

The whole game is **data-driven**: biomes, enemies, bosses, items, recipes, quests, achievements, and fauna are pure TypeScript tables — adding content means adding rows, not rewriting systems.

---

## 📁 Project Structure

```
├── server.ts                # Express + WebSocket server
│                            #   auth, friends, rooms, leaderboards, JSON persistence
├── index.html               # Entry point
├── vite.config.ts           # Vite + Tailwind + asset pipeline
├── src/
│   ├── App.tsx              # Root: auth → menu → character/world select → game
│   ├── core/                # Game loop, input, camera, audio, events
│   ├── engine/              # GameEngine — the orchestrator (~everything)
│   ├── entities/            # Player, enemies, bosses, NPCs, fauna, drops, particles
│   ├── systems/             # Mining, crafting, inventory, saves, i18n, multiplayer
│   ├── world/               # Chunk storage, noise, generator, lighting
│   ├── render/              # Canvas renderers, textures, character drawing
│   ├── data/                # All game data tables (biomes, items, enemies, ...)
│   └── ui/                  # React UI: menus, modals, HUD, touch controls
└── .data/                   # Server database (gitignored)
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js ≥ 22** (runs `server.ts` directly via native TS support)
- `npm` or `bun`

### Install & run

```bash
npm install
npm run dev        # → http://localhost:3000
```

### Production

```bash
npm run build
npm start          # serves dist/ + API on $PORT (default 3000)
```

### Environment

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No | Server port (default `3000`) |
| `APP_URL` | No | Public URL for self-referential links |
| `GEMINI_API_KEY` | No | Reserved for optional AI integrations |

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Dev server with HMR + game API |
| `npm run build` | Production build → `dist/` |
| `npm start` | Run production server |
| `npm run lint` | Type-check (`tsc --noEmit`) |
| `npm run clean` | Remove build artifacts |

---

## 🌐 API Overview

REST (JSON, `Authorization: Bearer <token>` unless noted):

```
POST /api/auth/register|login|guest|upgrade-guest|logout
GET  /api/me
POST /api/me/progress          POST /api/me/notifications/read
POST /api/quests/:id/claim     GET  /api/leaderboard
GET  /api/users/search         GET  /api/users/:id/profile
POST /api/friends/request|respond|report
GET|POST /api/rooms            POST /api/rooms/join
POST /api/rooms/:id/invite
WS   /ws                       # real-time rooms: tile deltas, chat, presence
```

---

## ☁️ Deployment

Single Node process — works on Railway, Render, Fly.io, or any VPS:

```bash
npm ci && npm run build && npm start
```

- Set `PORT` + `APP_URL`
- Ensure the platform proxies **WebSockets**
- Mount a volume for `.data/` if you want accounts to persist across deploys

---

## 🗺️ Roadmap ideas

- [ ] More biomes & world events
- [ ] Mounts, pets & larger companion roster
- [ ] Hardmode / master-mode toggle
- [ ] Cross-server matchmaking & parties
- [ ] World editor / mod support (it's all data tables…)

---

## 📄 License

All rights reserved — see `LICENSE` if added. Built as a portfolio/showcase project.
