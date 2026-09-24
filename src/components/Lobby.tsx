"use client";

import { useState } from "react";
import { HowToPlay } from "./HowToPlay";
import { Avatar } from "./Avatar";
import { Player } from "@/lib/types";
import { MAX_PLAYERS, MIN_PLAYERS } from "@/lib/types";

export function Lobby({
  code,
  players,
  hostId,
  selfId,
  clientToken,
}: {
  code: string;
  players: Player[];
  hostId: string | null;
  selfId: string | null;
  clientToken: string;
}) {
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isHost = selfId === hostId;
  const connectedCount = players.filter((p) => p.connected).length;
  const canStart = connectedCount >= MIN_PLAYERS;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/room/${code}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* noop */
    }
  }

  async function startGame() {
    setError(null);
    setStarting(true);
    try {
      const res = await fetch(`/api/rooms/${code}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientToken }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to start.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start.");
      setStarting(false);
    }
  }

  return (
    <main className="grid-texture mx-auto flex min-h-screen max-w-md flex-col gap-5 px-5 py-8">
      <header className="text-center">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Room code</p>
        <div className="mt-2 flex items-center justify-center gap-2">
          <span className="font-display text-4xl font-bold tracking-[0.25em] text-cyan text-glow-cyan">
            {code}
          </span>
        </div>
        <div className="mt-3 flex justify-center gap-2">
          <button
            onClick={copyCode}
            className="rounded-lg border border-line bg-panel px-3 py-1.5 text-xs font-medium text-ink"
          >
            {copied ? "Copied!" : "Copy code"}
          </button>
          <button
            onClick={copyLink}
            className="rounded-lg border border-line bg-panel px-3 py-1.5 text-xs font-medium text-ink"
          >
            Copy invite link
          </button>
        </div>
      </header>

      <section className="panel rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between px-0.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Players in room
          </span>
          <span className="font-display text-xs font-semibold text-muted">
            {players.length}/{MAX_PLAYERS}
          </span>
        </div>
        <ul className="space-y-2">
          {players.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-xl bg-panel-raised px-3 py-2.5">
              <Avatar seed={p.avatar_seed} name={p.name} isHost={p.id === hostId} connected={p.connected} />
              <span className="flex-1 truncate text-sm font-medium text-ink">
                {p.name}
                {p.id === selfId && <span className="ml-1 text-muted">(you)</span>}
              </span>
              <span className={`text-xs font-medium ${p.connected ? "text-lime" : "text-muted"}`}>
                {p.connected ? "Ready" : "Offline"}
              </span>
            </li>
          ))}
          {Array.from({ length: Math.max(0, MIN_PLAYERS - players.length) }).map((_, i) => (
            <li
              key={`empty-${i}`}
              className="rounded-xl border border-dashed border-line px-3 py-2.5 text-center text-xs text-muted"
            >
              Waiting for a player to join…
            </li>
          ))}
        </ul>
      </section>

      {error && (
        <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-center text-sm text-danger">
          {error}
        </p>
      )}

      {isHost ? (
        <button
          onClick={startGame}
          disabled={!canStart || starting}
          className="rounded-xl bg-cyan py-3.5 text-center font-display text-base font-semibold text-void shadow-glow shadow-cyan transition-transform active:scale-[0.98] disabled:opacity-40"
        >
          {starting
            ? "Initializing reactor…"
            : canStart
            ? "Start Game"
            : `Need ${MIN_PLAYERS - connectedCount} more player${MIN_PLAYERS - connectedCount === 1 ? "" : "s"}`}
        </button>
      ) : (
        <div className="rounded-xl border border-line py-3.5 text-center text-sm text-muted">
          Waiting for the host to start the game…
        </div>
      )}

      <HowToPlay />
    </main>
  );
}
