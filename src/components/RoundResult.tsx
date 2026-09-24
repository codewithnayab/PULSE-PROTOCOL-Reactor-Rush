"use client";

import { useEffect, useState } from "react";
import { Player, Room, Round, RoundProgress } from "@/lib/types";
import { Avatar } from "./Avatar";

export function RoundResult({
  room,
  players,
  round,
  progress,
  selfId,
}: {
  room: Room;
  players: Player[];
  round: Round;
  progress: RoundProgress[];
  selfId: string;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  const endsAt = room.round_result_ends_at ? new Date(room.round_result_ends_at).getTime() : now;
  const secondsLeft = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const isFinalRound = room.current_round >= room.total_rounds;

  const rows = [...players]
    .map((p) => {
      const prog = progress.find((pr) => pr.player_id === p.id);
      return {
        player: p,
        roundPoints: prog?.points ?? 0,
        completed: !!prog?.completed_at,
      };
    })
    .sort((a, b) => b.roundPoints - a.roundPoints);

  return (
    <main className="grid-texture mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 px-5 py-8">
      <header className="text-center">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">
          Round {round.round_number} of {room.total_rounds} complete
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-ink">
          {isFinalRound ? "Final round scored" : "Round result"}
        </h2>
      </header>

      <div className="panel animate-popIn rounded-2xl p-3">
        <ul className="space-y-1.5">
          {rows.map(({ player, roundPoints, completed }, i) => (
            <li
              key={player.id}
              className={`flex items-center gap-3 rounded-xl px-2.5 py-2 ${
                player.id === selfId ? "bg-cyan/10 ring-1 ring-cyan/40" : ""
              }`}
            >
              <span className="w-4 text-center font-display text-xs text-muted">{i + 1}</span>
              <Avatar seed={player.avatar_seed} name={player.name} size={32} connected={player.connected} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{player.name}</span>
              <span className="text-xs text-muted">{completed ? "" : "no solve"}</span>
              <span
                className={`font-display text-sm font-semibold tabular-nums ${
                  roundPoints > 0 ? "text-lime" : "text-muted"
                }`}
              >
                {roundPoints > 0 ? `+${roundPoints}` : "+0"}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className="text-center text-sm text-muted">
        {isFinalRound ? "Calculating final standings" : "Next round"} in{" "}
        <span className="font-display font-semibold text-cyan">{secondsLeft}s</span>
      </p>
    </main>
  );
}
