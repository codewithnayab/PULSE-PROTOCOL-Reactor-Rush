import { SYMBOLS, Symbol } from "./types";

/** Generates a random reactor sequence. Round 1-2 -> 3 symbols, 3-4 -> 4-5, round 5 -> 6. */
export function generateSequence(roundNumber: number): Symbol[] {
  const lengthByRound: Record<number, number> = {
    1: 3,
    2: 4,
    3: 4,
    4: 5,
    5: 6,
  };
  const length = lengthByRound[roundNumber] ?? 4;
  const seq: Symbol[] = [];
  for (let i = 0; i < length; i++) {
    seq.push(SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
  }
  return seq;
}

/** How long the sequence is displayed before it hides, scaled by length. */
export function revealDurationMs(sequence: Symbol[]): number {
  return 700 + sequence.length * 650;
}

/**
 * Points for completing a symbol correctly, based on elapsed time since the
 * input window opened. Faster = more points. Floors at a small base reward.
 */
export function pointsForCompletion(elapsedMs: number, sequenceLength: number): number {
  const perSymbolBudgetMs = 1800;
  const maxTime = sequenceLength * perSymbolBudgetMs;
  const speedFactor = Math.max(0, 1 - elapsedMs / maxTime);
  const base = 120;
  const bonus = Math.round(speedFactor * 480);
  return base + bonus;
}

export const MISTAKE_PENALTY = 35;

/** Short, unambiguous room code: uppercase letters + digits, no 0/O/1/I. */
export function generateRoomCode(length = 5): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < length; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export function generateClientToken(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `tok_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

const AVATAR_PALETTE = ["#00E5FF", "#FF2E92", "#FFB627", "#7CFF6B", "#9D5CFF", "#FF4B4B"];

export function avatarColorFor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
