# RPS Arena — Spring Boot Backend & Vercel Deployment Guide

## Project Structure

- `rps-arena/` — Next.js frontend (UI untouched; `/api/simple-play` and `/api/leaderboard` proxy to Spring Boot via `BACKEND_URL`)
- `backend/` — Spring Boot 3.4.5 (Java 17, Maven, Spring Data JPA, H2 / PostgreSQL)

---

## 1. Run Locally

### Terminal 1 — Start Spring Boot Backend (port 8089)
```bash
cd backend
mvn spring-boot:run
```
Backend endpoints:
- `POST http://localhost:8089/api/simple-play`
- `GET  http://localhost:8089/api/leaderboard`
- `GET  http://localhost:8089/api/players/{username}`
- `GET  http://localhost:8089/api/compare?player1=Name1&player2=Name2`
- `GET  http://localhost:8089/api/health`

### Terminal 2 — Start Next.js Frontend (port 3000)
```bash
cd rps-arena
npm install
npm run dev
```
Open `http://localhost:3000`.

---

## 2. Deploy Live (Vercel + Spring Boot Host)

> **Important:** Vercel hosts Next.js (Node/Serverless), not persistent Java/JVM processes.
> So host `backend/` on a Java/Docker host (Render, Railway, or Koyeb), and host `rps-arena/` on Vercel.

### Step A: Deploy Spring Boot Backend (`backend/`) on Render (Free Tier)
1. Push this repository to GitHub.
2. Create a free PostgreSQL database on **Neon.tech** or **Render PostgreSQL** (recommended so scores are never lost when free instances sleep/restart).
3. On **Render.com**:
   - Click **New -> Web Service** and select your GitHub repo.
   - **Root Directory**: `backend`
   - **Runtime**: `Docker` (uses `backend/Dockerfile`)
   - Add **Environment Variables**:
     - `SPRING_DATASOURCE_URL` = `jdbc:postgresql://<host>:<port>/<dbname>?sslmode=require`
     - `SPRING_DATASOURCE_USERNAME` = `<db-user>`
     - `SPRING_DATASOURCE_PASSWORD` = `<db-password>`
     - `H2_CONSOLE_ENABLED` = `false`
   - Deploy and copy your live backend URL (e.g. `https://rps-arena-backend.onrender.com`).
   - Verify it works: open `https://rps-arena-backend.onrender.com/api/health`.

### Step B: Deploy Next.js Frontend (`rps-arena/`) on Vercel
1. Go to **Vercel.com -> Add New -> Project** and import the same GitHub repo.
2. Set **Root Directory** to `rps-arena`.
3. Under **Environment Variables**, add:
   - `BACKEND_URL` = `https://rps-arena-backend.onrender.com` (no trailing slash)
4. Click **Deploy**.
5. Done! Your Vercel app (`https://your-app.vercel.app`) will automatically proxy `/api/simple-play` and `/api/leaderboard` to your live Spring Boot backend.
