export type RoomStatus = "lobby" | "playing" | "round_result" | "finished";

export type Symbol = "cyan" | "magenta" | "amber" | "lime" | "violet" | "red";

export interface Room {
  id: string;
  code: string;
  status: RoomStatus;
  current_round: number;
  total_rounds: number;
  host_player_id: string | null;
  round_result_ends_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Player {
  id: string;
  room_id: string;
  client_token: string;
  name: string;
  avatar_seed: string;
  score: number;
  emp_used: boolean;
  connected: boolean;
  last_seen: string;
  created_at: string;
}

export interface Round {
  id: string;
  room_id: string;
  round_number: number;
  sequence: Symbol[];
  reveal_ms: number;
  input_window_ms: number;
  started_at: string;
  ended_at: string | null;
}

export interface RoundProgress {
  id: string;
  round_id: string;
  player_id: string;
  progress_index: number;
  mistakes: number;
  points: number;
  completed_at: string | null;
}

export type GameEventType =
  | "player_joined"
  | "player_left"
  | "host_changed"
  | "emp_used"
  | "round_started"
  | "round_ended"
  | "game_finished"
  | "game_replayed";

export interface GameEvent {
  id: string;
  room_id: string;
  type: GameEventType;
  payload: Record<string, unknown>;
  created_at: string;
}

export const SYMBOLS: Symbol[] = ["cyan", "magenta", "amber", "lime", "violet", "red"];

export const TOTAL_ROUNDS = 5;
export const MAX_PLAYERS = 6;
export const MIN_PLAYERS = 2;
export const HEARTBEAT_INTERVAL_MS = 4000;
export const DISCONNECT_TIMEOUT_MS = 12000;
export const ROUND_RESULT_PAUSE_MS = 3800;
export const EMP_FREEZE_MS = 2000;
export const INPUT_WINDOW_MS = 9000;
