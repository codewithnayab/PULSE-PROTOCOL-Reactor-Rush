-- =========================================================
-- PULSE PROTOCOL — Reactor Rush
-- Supabase schema. Run this once in the SQL editor of your
-- Supabase project (Project -> SQL Editor -> New query).
-- =========================================================

create extension if not exists "pgcrypto";

-- ---------- ROOMS ----------
create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  status text not null default 'lobby'
    check (status in ('lobby','playing','round_result','finished')),
  current_round int not null default 0,
  total_rounds int not null default 5,
  host_player_id uuid,
  round_result_ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- PLAYERS ----------
create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  client_token text not null,
  name text not null,
  avatar_seed text not null,
  score int not null default 0,
  emp_used boolean not null default false,
  connected boolean not null default true,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists players_room_idx on players(room_id);
create unique index if not exists players_room_token_idx on players(room_id, client_token);

-- ---------- ROUNDS ----------
create table if not exists rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  round_number int not null,
  sequence jsonb not null,
  reveal_ms int not null,
  input_window_ms int not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  unique(room_id, round_number)
);

create index if not exists rounds_room_idx on rounds(room_id);

-- ---------- ROUND PROGRESS (per-player live progress within a round) ----------
create table if not exists round_progress (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  round_id uuid not null references rounds(id) on delete cascade,
  player_id uuid not null references players(id) on delete cascade,
  progress_index int not null default 0,
  mistakes int not null default 0,
  points int not null default 0,
  completed_at timestamptz,
  unique(round_id, player_id)
);

create index if not exists round_progress_round_idx on round_progress(round_id);
create index if not exists round_progress_room_idx on round_progress(room_id);

-- ---------- GAME EVENTS (notification feed: EMP, joins, leaves, host changes) ----------
create table if not exists game_events (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists game_events_room_idx on game_events(room_id, created_at);

-- =========================================================
-- ROW LEVEL SECURITY
-- Clients (anon key) may only READ. Every write goes through
-- Next.js API routes using the service_role key, which bypasses
-- RLS. This is what makes scoring/state server-authoritative.
-- =========================================================

alter table rooms enable row level security;
alter table players enable row level security;
alter table rounds enable row level security;
alter table round_progress enable row level security;
alter table game_events enable row level security;

create policy "public read rooms" on rooms for select using (true);
create policy "public read players" on players for select using (true);
create policy "public read rounds" on rounds for select using (true);
create policy "public read round_progress" on round_progress for select using (true);
create policy "public read game_events" on game_events for select using (true);

-- No insert/update/delete policies are defined for the anon role,
-- so all writes from the browser are rejected by RLS by default.
-- The service_role key used in API routes bypasses RLS entirely.

-- =========================================================
-- REALTIME
-- Enable Postgres Changes broadcasts for the tables clients need
-- to sync live (join/leave, scores, round state, EMP events).
-- =========================================================

alter publication supabase_realtime add table rooms;
alter publication supabase_realtime add table players;
alter publication supabase_realtime add table rounds;
alter publication supabase_realtime add table round_progress;
alter publication supabase_realtime add table game_events;
