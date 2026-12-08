# RPS ARENA — Rock Paper Scissors vs Adaptive AI

A full-stack **Rock Paper Scissors** web game where players battle an adaptive AI opponent, earn rating points and rank tiers, and compare themselves against other players on a live global leaderboard.

---

## Key Features

- **Human vs Adaptive AI:** Fair, pattern-aware AI opponent (`easy`, `medium`, `hard`) that predicts moves strictly from previous completed rounds without peeking at the current move.
- **Zero-Friction Guest Identity (`localStorage`):** Automatically assigns each browser a unique `Guest_XXXX` identifier on first visit so players never collide on a shared default account, while allowing anyone to customize and persist their player name anytime.
- **Live Global Leaderboard:** Real-time ranked leaderboard with global `#rankPosition` preservation, case-insensitive player lookup, name search, pagination, and timeframe filtering (`all-time`, `weekly`, `daily`).
- **Rating, XP & Rank Tiers:** Dynamic rating (`1000` starting rating), win streaks, XP/level progression, and 6 rank tiers (`Bronze` to `Grandmaster`).
- **Player Comparison API:** Backend endpoint to compare two players side by side (`ratingDiff`, `winRateDiff`, `winsDiff`, and overall leader).
- **Interactive UI & Audio:** Animated clash stage, 3-2-1 countdown, confetti & shake feedback, keyboard shortcuts (`1`/`2`/`3` or `R`/`P`/`S`), synthesized sound effects, and a floating music player.
- **Cold-Start Friendly Architecture:** Next.js BFF API proxy with `60s` max duration, safe JSON error handling, background `/api/health` warmup ping on page load, and HikariCP keepalive tuning for Supabase.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, Motion, Lucide React, Canvas Confetti |
| **API Gateway / BFF** | Next.js Route Handlers (`/api/simple-play`, `/api/leaderboard`, `/api/health`) |
| **Backend** | Java 17, Spring Boot 3.4.5 (Spring Web, Spring Data JPA, Validation), Maven |
| **Database** | H2 (file-backed local persistence) / PostgreSQL (Supabase Session Pooler in production) |
| **Deployment** | Vercel (Frontend + BFF Proxy), Render (Dockerized Spring Boot), Supabase (PostgreSQL) |

---

## System Architecture & Workflow

```text
Browser (Next.js Client)
   │  POST /api/simple-play  |  GET /api/leaderboard  |  GET /api/health
   ▼
Next.js Server API Proxy (Vercel)
   │  Forwards via BACKEND_URL (55s timeout + safe JSON parsing)
   ▼
Spring Boot REST API (Render / Local :8089)
   ├── GameController     (REST validation & routing)
   ├── AiEngineService    (SecureRandom + frequency & Markov predictor)
   ├── GameService        (Rating, XP, rank tiers, leaderboard & comparison)
   └── JPA Repositories   (PlayerRepository, MatchHistoryRepository)
   ▼
Database (Local: H2 file DB  |  Production: Supabase PostgreSQL)
```

### How a Round Works
1. When the page loads, `SimpleArenaClient` reads/creates a unique `Guest_XXXX` name in `localStorage` and triggers a silent `GET /api/health` warmup ping.
2. When the player picks **Rock**, **Paper**, or **Scissors**, the browser sends `POST /api/simple-play` with `playerName`, `move`, and prior round history (`previousMoves`, `previousAiMoves`).
3. Next.js forwards the request server-side to `BACKEND_URL` (avoiding browser CORS issues and keeping the backend URL private).
4. Spring Boot's `AiEngineService` selects the AI move from previous rounds only, `GameService` calculates the outcome (`win`, `lose`, `draw`), updates `players` and `match_history` inside a `@Transactional` boundary, and returns the updated profile and leaderboard.
5. Visiting `/leaderboard` fetches `GET /api/leaderboard`, where global ranks are computed across all players before applying search and pagination.

---

## AI & Scoring System

### Adaptive AI (`AiEngineService`)
- **Easy:** Purely random move via `SecureRandom`.
- **Medium (default):** Tracks frequencies across the player's last 15 moves (`68%` chance to counter the dominant move, `32%` random).
- **Hard:** Uses 1-step Markov transitions weighted by win-stay / lose-shift psychology (`82%` chance to counter predicted move, otherwise falls back to frequency analysis).

### Rating, XP & Ranks (`GameService`)
- **Starting Rating:** `1000` (minimum floor `500`)
- **Win:** `+10` (easy) / `+12` (medium) / `+15` (hard) rating, `+25` XP, increments streak
- **Draw:** `+3` rating, `+10` XP
- **Loss:** `-5` rating, `+5` XP, resets current streak
- **Level Formula:** `floor(sqrt(xp / 120)) + 1`
- **Rank Tiers:**
  - `Bronze`: `< 1100`
  - `Silver`: `1100 – 1299`
  - `Gold`: `1300 – 1549`
  - `Platinum`: `1550 – 1799`
  - `Diamond`: `1800 – 2099`
  - `Grandmaster`: `2100+`

---

## Project Structure

```text
rock-paper-game/
├── backend/                          # Spring Boot backend (Java 17 + Maven)
│   ├── Dockerfile                    # Multi-stage Maven + Temurin 17 JRE image
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/rpsarena/backend/
│       │   ├── config/CorsConfig.java
│       │   ├── controller/GameController.java
│       │   ├── dto/                  # Java record DTOs
│       │   ├── model/                # PlayerEntity, MatchHistoryEntity
│       │   ├── repository/           # Spring Data JPA repositories
│       │   └── service/              # AiEngineService, GameService
│       ├── main/resources/application.properties
│       └── test/java/com/rpsarena/backend/GameControllerTest.java
├── rps-arena/                        # Next.js 15 frontend + API proxy
│   ├── app/
│   │   ├── api/                      # BFF proxy routes (simple-play, leaderboard, health)
│   │   ├── leaderboard/page.tsx
│   │   └── page.tsx
│   ├── components/                   # SimpleArenaClient, LeaderboardClient, CoverStage, etc.
│   ├── context/AppContext.tsx
│   └── lib/
│       ├── server/backendProxy.ts
│       ├── audio.ts
│       └── types.ts
├── DEPLOYMENT.md                     # Detailed production deployment guide
└── README.md
```

---

## REST API Endpoints (Spring Boot)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/simple-play` | Plays one round against AI, updates player stats & match history, returns outcome + profile + top leaderboard |
| `GET` | `/api/leaderboard` | Returns ranked, paginated leaderboard (`timeframe`, `page`, `pageSize`, `search`) |
| `GET` | `/api/players/{username}` | Returns a player's stats and global rank position |
| `GET` | `/api/compare?player1=A&player2=B` | Compares rating, win rate, and wins between two players |
| `GET` | `/api/health` | Health check (`{"status":"UP"}`) |

---

## Run Locally

### Prerequisites
- **Java 17+** & **Maven 3.9+**
- **Node.js 20+** & **npm**

### 1. Start Spring Boot Backend (port `8089`)
```bash
cd backend
mvn spring-boot:run
```
- Uses file-backed H2 database at `backend/data/rps-arena` by default (persists scores locally across restarts).
- Initial demo leaderboard players are seeded automatically on first boot.

### 2. Start Next.js Frontend (port `3000`)
Create `rps-arena/.env.local` (or verify it contains):
```env
BACKEND_URL=http://localhost:8089
```
Then install dependencies and start the dev server:
```bash
cd rps-arena
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## Testing & Build Verification

### Backend Integration Tests
```bash
cd backend
mvn test
```

### Frontend Lint & Production Build
```bash
cd rps-arena
npm run lint
npm run build
```

---

## Production Deployment

This monorepo deploys cleanly from a single `main` branch:
- **Database:** Supabase PostgreSQL (use **Session Pooler** on port `5432` for IPv4 + JPA compatibility).
- **Backend (`backend/`):** Render Web Service (Docker runtime) with `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and `H2_CONSOLE_ENABLED=false`.
- **Frontend (`rps-arena/`):** Vercel Project (`Root Directory = rps-arena`) with `BACKEND_URL` pointing to the Render service URL.
- **Keep-Alive (Optional):** Add a 5-minute HTTP monitor on `/api/health` (e.g., UptimeRobot) to prevent Render free-tier cold starts.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full step-by-step deployment instructions.
