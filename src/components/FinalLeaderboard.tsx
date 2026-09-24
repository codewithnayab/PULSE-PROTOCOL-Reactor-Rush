"use client";

import { useState } from "react";
import { Player, Room } from "@/lib/types";
import { Avatar } from "./Avatar";

export function FinalLeaderboard({
  code,
  room,
  players,
  selfId,
  clientToken,
}: {
  code: string;
  room: Room;
  players: Player[];
  selfId: string;
  clientToken: string;
}) {
  const [restarting, setRestarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sorted = [...players].sort((a, b) => b.score - a.score);
  const winner = sorted[0];
  const isHost = selfId === room.host_player_id;

  async function handleReplay() {
    setError(null);
    setRestarting(true);
    try {
      const res = await fetch(`/api/rooms/${code}/replay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientToken }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to restart.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to restart.");
      setRestarting(false);
    }
  }

  return (
    <main className="grid-texture mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-5 py-8">
      <header className="text-center">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Game over</p>
        <h2 className="mt-2 font-display text-3xl font-bold text-ink">Reactor stabilized</h2>
      </header>

      {winner && (
        <div className="panel animate-popIn flex flex-col items-center gap-3 rounded-2xl p-6 text-center">
          <Avatar seed={winner.avatar_seed} name={winner.name} size={64} ring />
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-amber">Winner</p>
            <p className="font-display text-2xl font-bold text-ink">{winner.name}</p>
            <p className="mt-1 font-display text-lg font-semibold text-cyan">{winner.score} pts</p>
          </div>
        </div>
      )}

      <div className="panel rounded-2xl p-3">
        <ul className="space-y-1.5">
          {sorted.map((p, i) => (
            <li
              key={p.id}
              className={`flex items-center gap-3 rounded-xl px-2.5 py-2 ${
                p.id === selfId ? "bg-cyan/10 ring-1 ring-cyan/40" : ""
              }`}
            >
              <span className="w-4 text-center font-display text-xs text-muted">{i + 1}</span>
              <Avatar seed={p.avatar_seed} name={p.name} size={32} connected={p.connected} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                {p.name}
                {p.id === selfId && <span className="ml-1 text-muted">(you)</span>}
              </span>
              <span className="font-display text-sm font-semibold text-ink tabular-nums">{p.score}</span>
            </li>
          ))}
        </ul>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-center text-sm text-danger">
          {error}
        </p>
      )}

      {isHost ? (
        <button
          onClick={handleReplay}
          disabled={restarting}
          className="rounded-xl bg-cyan py-3.5 text-center font-display text-base font-semibold text-void shadow-glow shadow-cyan transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {restarting ? "Resetting reactor…" : "Play Again"}
        </button>
      ) : (
        <div className="rounded-xl border border-line py-3.5 text-center text-sm text-muted">
          Waiting for the host to start a new game…
        </div>
      )}
    </main>
  );
}
