"use client";

import { Player } from "@/lib/types";
import { Avatar } from "./Avatar";

export function Scoreboard({
  players,
  hostId,
  selfId,
  compact = false,
}: {
  players: Player[];
  hostId: string | null;
  selfId: string | null;
  compact?: boolean;
}) {
  const sorted = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="panel rounded-2xl p-3">
      {!compact && (
        <div className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-muted">
          Scoreboard
        </div>
      )}
      <ul className="space-y-1.5">
        {sorted.map((p, i) => {
          const isSelf = p.id === selfId;
          return (
            <li
              key={p.id}
              className={`flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors ${
                isSelf ? "bg-cyan/10 ring-1 ring-cyan/40" : ""
              }`}
            >
              <span className="w-4 shrink-0 text-center font-display text-xs text-muted">{i + 1}</span>
              <Avatar seed={p.avatar_seed} name={p.name} size={30} connected={p.connected} isHost={p.id === hostId} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                {p.name}
                {isSelf && <span className="ml-1 text-muted">(you)</span>}
              </span>
              <span className="font-display text-sm font-semibold text-cyan tabular-nums">{p.score}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
