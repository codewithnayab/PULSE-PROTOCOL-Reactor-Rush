"use client";

import { useEffect, useMemo, useState } from "react";
import { GameEvent, Player, Room, Round, RoundProgress, Symbol } from "@/lib/types";
import { Reactor } from "./Reactor";
import { CountdownRing } from "./CountdownRing";
import { Scoreboard } from "./Scoreboard";

export function GameScreen({
  code,
  clientToken,
  selfId,
  room,
  players,
  round,
  progress,
  events,
}: {
  code: string;
  clientToken: string;
  selfId: string;
  room: Room;
  players: Player[];
  round: Round;
  progress: RoundProgress[];
  events: GameEvent[];
}) {
  const [now, setNow] = useState(() => Date.now());
  const [localIndex, setLocalIndex] = useState(0);
  const [localCompleted, setLocalCompleted] = useState(false);
  const [shakeSignal, setShakeSignal] = useState(0);
  const [lastPoints, setLastPoints] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);

  // Reset local click state whenever a new round begins.
  useEffect(() => {
    setLocalIndex(0);
    setLocalCompleted(false);
    setLastPoints(null);
  }, [round.id]);

  const startedAt = new Date(round.started_at).getTime();
  const inputOpensAt = startedAt + round.reveal_ms;
  const inputClosesAt = inputOpensAt + round.input_window_ms;

  const phase: "reveal" | "input" = now < inputOpensAt ? "reveal" : "input";

  const perSymbolMs = round.reveal_ms / round.sequence.length;
  const revealIndex =
    phase === "reveal" ? Math.min(round.sequence.length - 1, Math.floor((now - startedAt) / perSymbolMs)) : -1;

  const inputFraction = phase === "input" ? Math.max(0, (inputClosesAt - now) / round.input_window_ms) : 1;
  const secondsLeft = Math.max(0, Math.ceil((inputClosesAt - now) / 1000));

  const self = players.find((p) => p.id === selfId) ?? null;
  const serverProgress = progress.find((p) => p.player_id === selfId) ?? null;

  // Reconcile local optimistic state from server once it reports completion.
  useEffect(() => {
    if (serverProgress?.completed_at && !localCompleted) {
      setLocalCompleted(true);
      setLocalIndex(round.sequence.length);
    }
  }, [serverProgress?.completed_at, localCompleted, round.sequence.length]);

  const frozenUntil = useMemo(() => {
    const empEvents = events.filter((e) => e.type === "emp_used");
    let latest = 0;
    for (const ev of empEvents) {
      const targets = (ev.payload as { targetPlayerIds?: string[] }).targetPlayerIds ?? [];
      const freezeUntil = (ev.payload as { freezeUntil?: string }).freezeUntil;
      if (freezeUntil && targets.includes(selfId)) {
        latest = Math.max(latest, new Date(freezeUntil).getTime());
      }
    }
    return latest;
  }, [events, selfId]);
  const frozen = frozenUntil > now;

  async function handleSymbolClick(symbol: Symbol) {
    if (phase !== "input" || localCompleted || frozen || submitting) return;
    const expected = round.sequence[localIndex];

    if (symbol === expected) {
      const nextIndex = localIndex + 1;
      setLocalIndex(nextIndex);
      if (nextIndex >= round.sequence.length) setLocalCompleted(true);
    } else {
      setShakeSignal((s) => s + 1);
      setLocalIndex(0);
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/rooms/${code}/click`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientToken, roundId: round.id, symbol }),
      });
      const data = await res.json();
      if (res.ok) {
        setLocalIndex(data.progressIndex ?? 0);
        if (data.completed) {
          setLocalCompleted(true);
          setLastPoints(data.pointsEarned ?? null);
        }
      }
    } catch {
      /* network hiccup - state will reconcile via realtime + advance loop */
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmp() {
    if (!self || self.emp_used) return;
    try {
      await fetch(`/api/rooms/${code}/emp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientToken }),
      });
    } catch {
      /* noop */
    }
  }

  const opponents = players.filter((p) => p.id !== selfId);

  return (
    <main className="grid-texture mx-auto flex min-h-screen max-w-md flex-col gap-4 px-5 py-6">
      <header className="flex items-center justify-between">
        <span className="rounded-full border border-line bg-panel px-3 py-1 font-display text-xs font-semibold tracking-wide text-ink">
          ROUND {room.current_round}/{room.total_rounds}
        </span>
        {phase === "input" ? (
          <CountdownRing fraction={inputFraction} label={`${secondsLeft}`} danger={inputFraction < 0.3} />
        ) : (
          <span className="text-xs font-medium uppercase tracking-widest text-muted animate-pulseGlow">
            Memorize
          </span>
        )}
      </header>

      <div className="panel flex flex-col items-center gap-3 rounded-2xl p-5">
        <Reactor
          mode={phase}
          revealIndex={revealIndex}
          progressIndex={localIndex}
          targetLength={round.sequence.length}
          onSymbolClick={handleSymbolClick}
          disabled={localCompleted}
          frozen={frozen}
          shakeSignal={shakeSignal}
          coreLabel={
            frozen
              ? "Frozen"
              : localCompleted
              ? "Locked in"
              : phase === "reveal"
              ? "Watch"
              : "Repeat"
          }
        />
        {localCompleted && (
          <p className="font-display text-sm font-semibold text-lime">
            {lastPoints !== null ? `Sequence locked +${lastPoints} pts` : "Sequence locked in!"}
          </p>
        )}
        {!localCompleted && phase === "input" && !frozen && (
          <p className="text-xs text-muted">Tap the nodes in the order shown</p>
        )}
        {frozen && (
          <p className="text-xs font-medium text-danger">
            EMP lockout — {Math.max(0, Math.ceil((frozenUntil - now) / 100) / 10).toFixed(1)}s
          </p>
        )}
      </div>

      <button
        onClick={handleEmp}
        disabled={!self || self.emp_used || phase !== "input"}
        className={`flex items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-semibold transition-transform active:scale-[0.98] ${
          self?.emp_used
            ? "border border-line text-muted"
            : "bg-magenta text-void shadow-glow shadow-magenta"
        } disabled:opacity-50`}
      >
        <span aria-hidden="true">⚡</span>
        {self?.emp_used ? "EMP Spent" : "Activate EMP — Freeze Opponents 2s"}
      </button>

      <section>
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">Live standings</span>
          <span className="text-xs text-muted">{opponents.length + 1} in room</span>
        </div>
        <Scoreboard players={players} hostId={room.host_player_id} selfId={selfId} compact />
      </section>
    </main>
  );
}
