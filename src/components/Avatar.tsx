"use client";

import { avatarColorFor, initialsFor } from "@/lib/gameLogic";

export function Avatar({
  seed,
  name,
  size = 40,
  connected = true,
  isHost = false,
  ring = false,
}: {
  seed: string;
  name: string;
  size?: number;
  connected?: boolean;
  isHost?: boolean;
  ring?: boolean;
}) {
  const color = avatarColorFor(seed);
  const initials = initialsFor(name);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div
        className="flex h-full w-full items-center justify-center rounded-xl font-display font-semibold"
        style={{
          backgroundColor: `${color}1A`,
          border: `1.5px solid ${color}`,
          color,
          fontSize: size * 0.36,
          boxShadow: ring ? `0 0 16px -2px ${color}` : undefined,
        }}
        aria-hidden="true"
      >
        {initials}
      </div>
      {isHost && (
        <span
          className="absolute -top-1.5 -right-1.5 rounded-full bg-amber px-1 text-[9px] font-bold leading-[14px] text-void"
          title="Host"
          aria-label="Host"
        >
          H
        </span>
      )}
      <span
        className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-void ${
          connected ? "bg-lime" : "bg-muted"
        }`}
        aria-label={connected ? "Connected" : "Disconnected"}
        title={connected ? "Connected" : "Disconnected"}
      />
    </div>
  );
}
