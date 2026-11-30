# Pulse Protocol — Reactor Rush

A fast-paced multiplayer reactor-decoding game for 2–6 players. No login — join with a
short room code from any phone or laptop.
<img width="800" height="1000" alt="PULSE PROTOCOL Reactor Rush image visuals" src="https://github.com/user-attachments/assets/e35e0c99-1333-4742-81e0-a4addd50d5e7" />


**Stack:** Next.js 14 (App Router) + TypeScript + Tailwind CSS + Supabase (Postgres +
Realtime, with Row Level Security) → deployed on Vercel.

## How the fairness model works

The browser never writes game state directly. Every click, EMP activation, room-start,
and round transition goes through a Next.js API route that uses Supabase's **service
role** key. Row Level Security on every table allows the anon (browser) key to `SELECT`
only — inserts/updates from a modified client are rejected outright. Clients just
subscribe to Postgres Realtime changes to stay in sync and render what the server has
already decided.

Round progression doesn't depend on any single player staying connected: every client in
`playing`/`round_result` state pings `POST /api/rooms/:code/advance` about once a second.
That endpoint is a pure function of server time + database state, so it's safe to call
from many clients at once or from none for a few seconds — whichever client's ping lands
first moves the game forward.

## 1. Create a Supabase project

1. [supabase.com](https://supabase.com) → New project (the free tier is enough).
2. Once it's up, open **SQL Editor → New query**, paste in the contents of
   [`supabase/schema.sql`](./supabase/schema.sql), and run it. This creates all tables,
   locks down writes with RLS, and enables Realtime on the tables the game needs.
3. Open **Project Settings → API**. You'll need three values for the next step:
   - `Project URL`
   - `anon` `public` key
   - `service_role` key (⚠️ secret — server-only, never in client code)

## 2. Environment variables

Copy `.env.example` to `.env.local` for local dev, and set the same three variables in
Vercel (**Project → Settings → Environment Variables**) before deploying:

| Variable | Where it's used | Secret? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | No |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser (read-only, RLS-restricted) | No |
| `SUPABASE_SERVICE_ROLE_KEY` | server API routes only | **Yes** |

## 3. Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, create a room, then open the room URL in a second browser
(or your phone, on the same network, using your machine's local IP) to test multiplayer.

## 4. Deploy to Vercel

1. Push this project to a GitHub repo.
2. [vercel.com/new](https://vercel.com/new) → import the repo.
3. Add the three environment variables from step 2.
4. Deploy. Vercel gives you a public `https://your-project.vercel.app` URL — that's the
   link to share for the challenge.

No other configuration is needed — there's no separate WebSocket server to run;
Supabase Realtime and Vercel's serverless functions cover everything.

## Playing

- **Create a room:** open the app → "Create Room" → enter a callsign. You get a 5-character
  room code and become the host.
- **Join a room:** open the app (or the invite link) → "Join Room" → enter the code and a
  callsign.
- 2–6 players per room. The host starts the game once at least 2 players are in.
- 5 rounds: watch the glowing sequence, then repeat it by tapping the reactor nodes in
  order. Wrong taps reset your progress and cost a few points. Each player can trigger
  **EMP** once per game to freeze every opponent's input for 2 seconds.
- Highest total score after 5 rounds wins. The host can hit **Play Again** to restart the
  same room with everyone still connected.

## Project structure

```
src/app/                    landing page, room page, API routes (server authority)
src/app/api/rooms/...       create / join / start / click / emp / advance / heartbeat / replay
src/components/             Reactor, Scoreboard, Lobby, GameScreen, RoundResult, ...
src/hooks/                  Supabase Realtime sync, heartbeat, advance-loop polling
src/lib/                    types, scoring/sequence logic, Supabase clients
supabase/schema.sql         tables + RLS policies + Realtime publication
```
Multiplayer cyberpunk reactor game built for the Handshake AI Skill Studio Challenge, featuring real-time gameplay, room-based matchmaking, and competitive challenges.
