<div align="center">

# 🌍 REALAMOR

### *Explore. Create. Survive. Discover the Unknown.*

**A 2D tile-based sandbox adventure** where you mine, craft, fish, farm, summon bosses, and explore living procedural worlds — solo or with up to 4 friends in real-time co-op.

![Key Art — Sunlit voxel meadow](assets/keyart.jpg)

[![GitHub stars](https://img.shields.io/github/stars/rahulvarmazwork/realamor?style=flat-square&logo=github)](https://github.com/rahulvarmazwork/realamor/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/rahulvarmazwork/realamor?style=flat-square&logo=github)](https://github.com/rahulvarmazwork/realamor/forks)
[![GitHub issues](https://img.shields.io/github/issues/rahulvarmazwork/realamor?style=flat-square&logo=github)](https://github.com/rahulvarmazwork/realamor/issues)
[![License: All Rights Reserved](https://img.shields.io/badge/license-all%20rights%20reserved-lightgrey?style=flat-square)]()
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)

</div>

---

## 📖 Table of Contents

- [Project Overview](#-project-overview)
- [Screenshots & Gameplay](#-screenshots--gameplay)
- [Game Features](#-game-features)
- [Multiplayer & Social](#-multiplayer--social)
- [Progression: Quests, Missions & Achievements](#-progression-quests-missions--achievements)
- [How to Play — Controls](#-how-to-play--controls)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Installation & Local Development](#-installation--local-development)
- [Compatibility](#-compatibility)
- [Development Roadmap](#-development-roadmap)
- [Contributing](#-contributing)
- [Bug Reports & Feature Requests](#-bug-reports--feature-requests)
- [Privacy & Security](#-privacy--security)
- [License & Copyright](#-license--copyright)
- [FAQ](#-faq)

---

## 🌟 Project Overview

**Realamor** is a browser-based **2D sandbox survival adventure** inspired by classic digging-and-building games, rebuilt from scratch on a custom Canvas 2D engine — no game engine middleware, just TypeScript, math, and paint.

You wake on the surface of a procedurally generated world. Above you: biomes, weather, and day-night cycles. Below you: five layers of escalating danger, from quiet underground caverns to the molten Underworld — each hiding ores, creatures, and bosses that guard unique gear.

### What players can do

- **Explore** — 10 biomes across 5 depth layers, with dynamic weather and random world events
- **Survive** — fight 15+ hostile creature types and 3 multi-phase raid bosses
- **Create** — mine, place blocks, craft gear at stations, build whatever you can imagine
- **Live** — fish, farm crops, catch critters, trade with NPC villagers, ride your mount
- **Connect** — team up in 5-player co-op rooms with synchronized worlds and chat

### What makes it different

- **Zero-install** — runs entirely in the browser, on desktop *and* touch devices
- **Truly data-driven** — biomes, enemies, bosses, items, recipes, quests and fauna are pure TypeScript tables; content is data, not code
- **Real multiplayer backend** — actual server-side accounts, friends, leaderboards and persistent profiles (not just local co-op)
- **Deep customization** — 4 combat classes, granular character creator, HUD editor, 9 UI languages, accessibility settings

### Development stage

**Playable and feature-rich.** Solo play, full progression, and online multiplayer are implemented and working. The project is in active development — see the [roadmap](#-development-roadmap) for what's next.

---

## 🎮 Screenshots & Gameplay

### 🖼️ Project Media

| | |
|:---:|:---:|
| ![Realamor showcase](assets/showcase.jpg) | ![Realamor artwork](assets/showcase-alt.jpg) |
| *Project artwork* | *Project artwork* |

### 📸 In-Game Screenshots

> ⏳ *No in-game screenshots have been captured yet — the game renders procedurally to canvas, so grabs need a running build.*

**To add screenshots:** run `npm run dev`, play a session, and drop captures into `docs/screenshots/`, then uncomment the blocks below.

<details>
<summary><b>📷 Screenshot placeholders</b></summary>

### 1. Main gameplay
<!-- ![Realamor gameplay](docs/screenshots/gameplay.png) -->
`docs/screenshots/gameplay.png` — surface exploration with HUD

### 2. World exploration
<!-- ![Biome showcase](docs/screenshots/biomes.png) -->
`docs/screenshots/biomes.png` — biome variety (forest, desert, mushroom caverns…)

### 3. Character customization
<!-- ![Character creator](docs/screenshots/character.png) -->
`docs/screenshots/character.png` — class & appearance selection

### 4. Building & crafting
<!-- ![Crafting](docs/screenshots/crafting.png) -->
`docs/screenshots/crafting.png` — inventory, hotbar and crafting stations

### 5. Combat & bosses
<!-- ![Boss fight](docs/screenshots/boss.png) -->
`docs/screenshots/boss.png` — boss encounter with health bar

### 6. Mobile interface
<!-- ![Mobile](docs/screenshots/mobile.png) -->
`docs/screenshots/mobile.png` — touch controls & virtual joystick

### 7. Multiplayer
<!-- ![Multiplayer](docs/screenshots/multiplayer.png) -->
`docs/screenshots/multiplayer.png` — co-op room with chat & presence

</details>

---

## 🎲 Game Features

### 🌍 World & Exploration

| Feature | Status | Details |
|---|---|---|
| Procedural world generation | ✅ Implemented | Seeded, chunk-based noise terrain with caves and ore veins |
| Multiple biomes | ✅ Implemented | 10 biomes: Verdant Forest, Sunbaked Dunes, Frostpeak Tundra, Jungle, Ocean, Glowing Mushroom, Corruption, Crimson, Hallow, Underworld |
| Underground depth layers | ✅ Implemented | 5 vertical layers: Space → Surface → Underground → Caverns → Underworld |
| World sizes | ✅ Implemented | Small (400×200), Medium (544×224), Large (704×256) tiles |
| Evil world variants | ✅ Implemented | Corruption & Crimson modes change world generation |
| Day/night cycle | ✅ Implemented | 8-minute day / 4-minute night; nocturnal spawns at nightfall |
| Weather | ✅ Implemented | Rain & snow systems |
| World events | ✅ Implemented | Meteor showers, Ember Nights (×1.5 enemy spawns), Treasure Breezes |
| Dynamic lighting | ✅ Implemented | Per-tile lighting engine for caves and night |
| World saves | ✅ Implemented | IndexedDB persistence, 3 world slots, localStorage fallback |

### 🧍 Character System

| Feature | Status | Details |
|---|---|---|
| Character creation | ✅ Implemented | Name, appearance, class selection |
| Appearance customization | ✅ Implemented | 8 hairstyles, 4 eye styles, 6 vanity outfits, skin/hair/eye/shirt/pants colors |
| Playable classes | ✅ Implemented | **Vanguard** (melee), **Ranger** (projectiles), **Arcanist** (magic), **Warden** (summons a spirit wisp companion) |
| Health & mana | ✅ Implemented | HP scales 100→500; mana 20→200 via Mana Crystals; crit chance; passive regen |
| Double jump | ✅ Implemented | Mobility upgrade path |
| Mount | ✅ Implemented | Ride the **Ember Strider** (`M` to mount/dismount) |
| Grappling hook | ✅ Implemented | Aim and fire with `G` to swing across terrain |
| Inventory | ✅ Implemented | 10-slot hotbar, stackable items, equipment slots, consumables |
| Character roster | ✅ Implemented | Multiple saved characters per account |

### ⛏️ Building & Crafting

| Feature | Status | Details |
|---|---|---|
| Mining | ✅ Implemented | Tool-based tile breaking with tier progression, drops & particles |
| Block placement | ✅ Implemented | Place mined materials to build structures |
| Items | ✅ Implemented | 60+ items: tools, weapons, blocks, materials, stations, summons, gear, consumables |
| Crafting | ✅ Implemented | 15+ recipes tied to crafting stations |
| Boss summoning | ✅ Implemented | Craft totems (e.g. *Acorn Idol*) to summon raid bosses |
| NPC shops | ✅ Implemented | Trade coins for goods at villager shops |

### ⚔️ Combat & Adventure

| Feature | Status | Details |
|---|---|---|
| Enemies | ✅ Implemented | 15 hostile creature types + boss minions — each with unique AI (lunging, diving, blinking, ambushing), palettes, spawn rules and loot tables |
| Bosses | ✅ Implemented | 3 raid bosses: **Verdant Warden**, **Crystal Colossus**, **Ashen Wyrm** (segmented) — guaranteed unique drops |
| Combat feel | ✅ Implemented | Melee arcs, aimed projectiles, damage numbers, hit particles, screen feedback |
| Respawn | ✅ Implemented | Quick respawn with `R` |

### 🎣 Player Experience / Life Skills

| Feature | Status | Details |
|---|---|---|
| Fishing | ✅ Implemented | Cast, wait, reel in fish *and* treasure |
| Farming | ✅ Implemented | Plant and harvest crops (e.g. Life Fruit) |
| Critter catching | ✅ Implemented | 20+ species — birds, mammals, fish, insects — via Bird Net |
| NPCs | ✅ Implemented | Villagers (Bram, Mira, Lyra) with shops and dialogs |
| Sound | ✅ Implemented | Procedural WebAudio SFX (hits, jumps, mining, UI) |
| Pets / mounts roster | 🚧 Partial | One mount (Ember Strider) implemented; broader pet system planned |

### 📱 Mobile & Desktop Support

| Feature | Status | Details |
|---|---|---|
| Desktop keyboard + mouse | ✅ Implemented | Full hotkey suite (see [Controls](#-how-to-play--controls)) |
| Touch controls | ✅ Implemented | Virtual buttons, mine/place mode toggle, pointer-drag canvas interaction |
| Control customization | ✅ Implemented | Layout presets, per-control sensitivity sliders, left-handed mode, simplified mode |
| HUD editor | ✅ Implemented | Drag-and-drop HUD element placement |
| Responsive UI | ✅ Implemented | Safe-area insets, mobile scroll utilities, adaptive menus |
| Vibration/haptics | ✅ Implemented | Per-event vibration settings (mining, hits, explosions, UI…) |
| Tablet support | ✅ Implemented | Touch layer is device-agnostic (pointer events) |

---

## 🌐 Multiplayer & Social

### ✅ Implemented Features

- **Guest accounts** — play instantly, upgrade to a full account later without losing progress
- **Registered accounts** — username/email/password auth with **scrypt-hashed passwords** and opaque Bearer session tokens
- **Co-op rooms** — browse, create, or join via **room codes**; invite friends directly
- **5-player rooms** — real-time synchronized tile edits, player avatars, and in-game **chat** over WebSocket (`/ws`)
- **Friends system** — friend codes, requests, accept/decline, blocks, and reports
- **Profiles & presence** — online/playing/away/DND status, avatars, titles, profile backgrounds, featured badges
- **Leaderboards** — global XP/level rankings
- **Notifications** — friend requests, room invites, system alerts
- **Persistent server progress** — XP, coins, lifetime stats (tiles mined, bosses slain, fish caught, playtime…), achievements, quests

### 🚧 In Development / Planned

- Larger rooms & cross-server matchmaking
- Shared building permissions & world instances per party
- Co-op world events & raids
- Daily/weekly multiplayer challenges

> **Architecture:** a single Express server (`server.ts`) handles REST auth/social/rooms plus a WebSocket endpoint that relays tile deltas and chat. State persists to a local JSON database (`.data/`), so no external database is required.

---

## 🏆 Progression: Quests, Missions & Achievements

### Story Quests (10)

Solo and co-op quests guide you from *"Stone & Soil"* (first digs) through *"Titan Trial"* (bosses) to *"Realm Cartographer"* — including dedicated **co-op quests** like *Bound by Realm*, *Guild Excavation*, *Legion Breaker*, and *Realm Cartographer*.

### Missions (7)

Metric-driven challenges: **Explorer**, **Warrior**, **Master Builder**, **Boss Slayer**, **Treasure Hunter**, **Legendary Adventurer** (reach level 5), **Team Champion** (join co-op rooms).

### Achievements (10)

First Strike · Timber! · Deep Delver · Forgehand · Bird Whisperer · Patient Angler · Green Thumb · Warden Slayer · Colossus Breaker · Wyrm Vanquisher

### Rewards

XP, coins, badges, titles (*Aegis Knight*, *Star Mage*, *Spirit Caller*…), and profile cosmetics — all tracked server-side for online players.

---

## 🎮 How to Play — Controls

### Desktop

| Action | Control |
|---|---|
| Move | `A` / `D` or `←` / `→` |
| Jump | `Space`, `W`, or `↑` (double jump available) |
| Mine block | **Left Mouse** (hold) |
| Place block | **Right Mouse** (hold) |
| Aim / shoot | Mouse cursor |
| Inventory | `E` or `Tab` |
| Menu | `Esc` |
| Hotbar slots | `1`–`9`, `0`, or mouse wheel |
| Interact with NPC | `F` |
| Grapple hook | `G` |
| Mount / Dismount | `M` |
| Respawn | `R` |
| Zoom | `+` / `−` |
| Debug overlay | `F3` |

### Mobile / Touch

- **Virtual buttons** — left/right movement, jump, and action buttons
- **Mine ⇄ Place toggle** — switch modes, then tap/drag on the world to work tiles
- **Gestures** — drag to aim projectiles and grapple
- All controls are rebindable via **layout presets** and per-control sensitivity sliders; left-handed mode supported

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19 + TypeScript | UI shell, menus, modals, HUD |
| Game engine | Custom Canvas 2D | Fixed-timestep loop, chunked tile world, dynamic lighting, procedural sprite rendering |
| Language | TypeScript (strict) | Entire codebase |
| Styling | Tailwind CSS 4 | UI styling via Vite plugin |
| Build tool | Vite 8 | Dev server, bundling, asset pipeline |
| Backend | Node.js + Express 4 | REST API, static hosting, session auth |
| Realtime | WebSocket (`ws`) | Multiplayer rooms, tile deltas, chat |
| Auth | Node `crypto` (scrypt) | Password hashing, session tokens |
| Persistence | JSON file DB (`.data/`) + IndexedDB | Server profiles/progress; client world saves |
| Icons | lucide-react | UI iconography |
| Runner | `tsx` | TypeScript dev server execution |

*Everything is dependency-light and auditable — read `server.ts` in one sitting.*

---

## 📁 Project Structure

```
REALAMOR/
├── server.ts                  # Express + WebSocket server
│                              #   auth, friends, rooms, leaderboards, JSON DB
├── index.html                 # App shell (fonts, meta, #root)
├── vite.config.ts             # Vite + Tailwind + asset-copy plugins
├── package.json               # Scripts & dependencies
├── assets/
│   └── keyart.jpg             # README key art (meadow backdrop)
├── public/
│   └── assets/aistudio/       # Generated art used by the game UI
└── src/
    ├── App.tsx                # Root flow: auth → menu → character/world → game
    ├── core/                  # game loop, input manager, camera, audio, events
    ├── engine/
    │   └── gameEngine.ts      # Central orchestrator (~1.6k lines)
    ├── entities/              # player, enemies, bosses, NPCs, fauna, drops, particles
    ├── systems/               # mining, crafting, inventory, saves, i18n,
    │                          #   multiplayer sync, online client, settings
    ├── world/                 # chunk storage, noise, generator, lighting
    ├── render/                # canvas renderers, textures, character drawing
    ├── data/                  # ALL game data tables:
    │                          #   biomes, tiles, items, recipes, classes,
    │                          #   enemies, bosses, fauna, quests, achievements
    └── ui/                    # React UI: auth, menus, modals, HUD, touch controls
```

**Design note:** `src/data/` is the content backbone — adding a biome, enemy, item or quest is adding typed table entries, not touching engine code.

---

## 🚀 Installation & Local Development

### Prerequisites

- **Node.js ≥ 22** (runs `server.ts` directly with native TypeScript support)
- npm (or bun — `bun.lock` included)

### Setup

```bash
git clone https://github.com/rahulvarmazwork/realamor.git
cd realamor
npm install
npm run dev
```

Open **http://localhost:3000** — the same process serves the API, WebSocket, and the Vite dev frontend.

### Environment variables (all optional)

| Variable | Purpose |
|---|---|
| `PORT` | Server port (default `3000`) |
| `APP_URL` | Public URL for self-referential links |
| `GEMINI_API_KEY` | Reserved for optional AI integrations (not required to play) |

Copy `.env.example` → `.env` if you want to set them.

### Production

```bash
npm run build     # outputs to dist/
npm start         # serves dist/ + API on $PORT
```

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Dev server with HMR + game API |
| `npm run build` | Production build → `dist/` |
| `npm start` | Production server |
| `npm run preview` | Preview production build |
| `npm run lint` | Type-check (`tsc --noEmit`) |
| `npm run clean` | Remove `dist/` & build artifacts |

### Troubleshooting

- **Port in use** → `PORT=3001 npm run dev`
- **`node server.ts` fails on old Node** → upgrade to Node ≥ 22, or run `npx tsx server.ts`
- **Multiplayer not connecting** → ensure the platform proxies WebSockets (`/ws`)

---

## 📱 Compatibility

| Platform | Status |
|---|---|
| Desktop (Windows / macOS / Linux) | ✅ Full support — keyboard + mouse |
| Android browsers (Chrome etc.) | ✅ Touch controls implemented |
| iOS Safari / tablets | ✅ Touch controls implemented (pointer events) |
| Browsers | Any modern browser with Canvas 2D + WebSocket |

**Honest notes:** the game is canvas-rendered and runs well on mid-range devices, but there's no native mobile app, no gamepad support yet, and performance on very old hardware hasn't been benchmarked. Landscape orientation is recommended on phones.

---

## 🗺️ Development Roadmap

### ✅ Completed

- [x] Procedural worlds: 10 biomes, 5 depth layers, 3 sizes, 2 evil modes
- [x] Day/night cycle, weather, world events
- [x] 4 classes + deep character customization
- [x] Mining, building, 60+ items, crafting stations, NPC shops
- [x] 15+ enemies, 3 summonable raid bosses
- [x] Fishing, farming, critter catching, mount, grappling hook
- [x] Touch controls, HUD editor, minimap, 9 languages
- [x] Accounts (guest + registered), friends, leaderboards
- [x] 5-player real-time co-op with chat and tile sync
- [x] Quests, missions, achievements, server-side progression

### 🚧 In Progress

- [ ] Broader pet/mount roster (Ember Strider is the first)
- [ ] Polish pass on mobile controls & performance

### 🔮 Planned

- [ ] More biomes & world events
- [ ] Larger multiplayer rooms & matchmaking
- [ ] Co-op world events & raids
- [ ] Daily / weekly challenges
- [ ] Gamepad support
- [ ] Mod / world-editor support (the data-driven design is built for it)

*Items marked Planned are ideas, not commitments — contributions welcome.*

---

## 🤝 Contributing

Contributions are welcome! The codebase is small enough to learn in an afternoon and data-driven enough that new content rarely touches engine code.

```bash
# 1. Fork & clone
git clone https://github.com/YOUR_USERNAME/realamor.git
cd realamor

# 2. Branch
git checkout -b feature/your-feature

# 3. Develop — remember: game content lives in src/data/
npm run dev

# 4. Verify before pushing
npm run lint

# 5. Commit & push
git add .
git commit -m "Add new feature"
git push origin feature/your-feature
```

Then open a **Pull Request** against `main`. Please follow existing code conventions (typed data tables, no `any`, compact style) and keep PRs focused. Not every contribution is guaranteed acceptance — open an issue first for big changes.

**Good first contributions:** new biomes/enemies/items/recipes (pure data), balance tweaks, translations (see `src/systems/i18n.ts`), bug fixes.

---

## 🐛 Bug Reports & Feature Requests

Found a bug? Have an idea? Open an issue: **https://github.com/rahulvarmazwork/realamor/issues**

A great bug report includes:

- **Device & browser** (e.g. Chrome 130 on Windows 11, Safari on iPhone)
- **Steps to reproduce**
- **Expected vs actual result**
- **Screenshots or short clips**
- **Console errors** (F12 → Console) if relevant

Feature requests: describe the gameplay problem it solves, not just the feature.

---

## 🔒 Privacy & Security

| Topic | Status |
|---|---|
| Guest play | ✅ No account required — guests get a local account instantly |
| Passwords | ✅ Hashed with **scrypt** + per-user salt; never stored in plaintext |
| Sessions | ✅ Opaque Bearer tokens, 7-day TTL, revocable via logout |
| Guest upgrade | ✅ Seamless conversion to a registered account |
| Data stored (server) | Username, email, DOB, hashed credentials, gameplay stats/progress in `.data/veyloria_db.json` |
| Data stored (client) | World saves & settings in IndexedDB/localStorage |
| Multiplayer | ✅ Room-scoped WebSocket sessions; chat & tile deltas only |

⚠️ *Self-host note:* the JSON-file DB is fine for a single instance — for public multi-user hosting, add rate limiting, HTTPS, and consider migrating to a real database. A formal privacy policy is **not yet written** — treat emails/usernames accordingly.

---

## 📄 License & Copyright

**No LICENSE file is currently included — all rights reserved.**

- The game code, data tables, and original art are © the project author.
- Third-party libraries (React, Express, Tailwind, etc.) remain under their own licenses.
- If you want to open-source Realamor, add a `LICENSE` file (MIT is a common choice for games) — happy to review PRs that propose one.

---

## ❓ FAQ

**What is Realamor?**
A 2D sandbox survival adventure — explore procedural worlds, mine, craft, fight bosses, and play co-op with friends. Runs in the browser.

**Is it free?**
Yes — the code is public on GitHub and runs locally with `npm run dev` at no cost.

**Does it work on mobile?**
Yes — virtual joystick, action buttons, and mine/place touch modes are implemented. Landscape recommended.

**Can I play without an account?**
Yes — guest mode is instant. You can upgrade to a registered account anytime.

**How many players can join a room?**
Up to **5 players** per co-op room, with synchronized world edits and chat.

**Does it need a powerful PC?**
No — it's 2D Canvas rendering; it runs on laptops, phones, and tablets.

**Where are the install instructions?**
[Installation & Local Development](#-installation--local-development) — it's just `npm install && npm run dev`.

**Can I contribute?**
Absolutely — see [Contributing](#-contributing). New biomes, enemies, items, and translations are especially welcome.

---

<div align="center">

**Craft your world. Rule the deep.**

[⬆ Back to top](#-realamor)

</div>
