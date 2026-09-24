"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useRoomRealtime } from "@/hooks/useRoomRealtime";
import { useHeartbeat } from "@/hooks/useHeartbeat";
import { useAdvanceLoop } from "@/hooks/useAdvanceLoop";
import { loadClientToken, saveClientToken } from "@/lib/utils";
import { Lobby } from "@/components/Lobby";
import { GameScreen } from "@/components/GameScreen";
import { RoundResult } from "@/components/RoundResult";
import { FinalLeaderboard } from "@/components/FinalLeaderboard";
import { NotificationFeed } from "@/components/NotificationFeed";
import { ConnectionStatus } from "@/components/ConnectionStatus";

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();

  const [clientToken, setClientToken] = useState<string | null>(null);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [gateChecked, setGateChecked] = useState(false);
  const [joinName, setJoinName] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const { loading, error, room, players, round, progress, events } = useRoomRealtime(code);
  useHeartbeat(code, clientToken);
  useAdvanceLoop(code, room?.status);

  // On mount: try to reconnect using a stored token for this room code.
  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    async function tryReconnect() {
      const stored = loadClientToken(code);
      if (!stored) {
        setGateChecked(true);
        return;
      }
      try {
        const res = await fetch(`/api/rooms/${code}/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientToken: stored }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (res.ok) {
          setClientToken(stored);
          setSelfId(data.playerId);
        }
      } catch {
        /* fall through to manual join gate */
      } finally {
        if (!cancelled) setGateChecked(true);
      }
    }
    tryReconnect();
    return () => {
      cancelled = true;
    };
  }, [code]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoinError(null);
    if (!joinName.trim()) {
      setJoinError("Enter a callsign to join.");
      return;
    }
    setJoining(true);
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: joinName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to join room.");
      saveClientToken(code, data.clientToken);
      setClientToken(data.clientToken);
      setSelfId(data.playerId);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setJoining(false);
    }
  }

  if (loading || !gateChecked) {
    return <CenteredMessage title="Connecting to reactor…" />;
  }

  if (error || !room) {
    return (
      <CenteredMessage title="Room not found" subtitle="Double check the code, or ask the host for a new link.">
        <a href="/" className="mt-2 text-sm font-medium text-cyan underline">
          Back to home
        </a>
      </CenteredMessage>
    );
  }

  if (!clientToken || !selfId) {
    if (room.status !== "lobby") {
      return (
        <CenteredMessage title="Game already in progress" subtitle="This room started without you — ask the host for a new room." />
      );
    }
    return (
      <main className="grid-texture mx-auto flex min-h-screen max-w-md flex-col justify-center gap-5 px-5 py-10">
        <header className="text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Joining room</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[0.2em] text-cyan text-glow-cyan">
            {code}
          </h1>
        </header>
        <form onSubmit={handleJoin} className="panel flex flex-col gap-3 rounded-2xl p-5">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">Callsign</span>
            <input
              value={joinName}
              onChange={(e) => setJoinName(e.target.value)}
              maxLength={20}
              placeholder="e.g. NOVA"
              autoFocus
              className="rounded-xl border border-line bg-panel-raised px-3.5 py-3 text-base text-ink placeholder:text-muted/60 focus:border-cyan"
            />
          </label>
          {joinError && (
            <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {joinError}
            </p>
          )}
          <button
            type="submit"
            disabled={joining}
            className="mt-1 rounded-xl bg-cyan py-3.5 text-center font-display text-base font-semibold text-void shadow-glow shadow-cyan transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {joining ? "Connecting…" : "Join Room"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <>
      <NotificationFeed events={events} />
      <div className="fixed right-3 top-3 z-40">
        <ConnectionStatus online={!loading} />
      </div>

      {room.status === "lobby" && (
        <Lobby code={code} players={players} hostId={room.host_player_id} selfId={selfId} clientToken={clientToken} />
      )}

      {room.status === "playing" && round && (
        <GameScreen
          code={code}
          clientToken={clientToken}
          selfId={selfId}
          room={room}
          players={players}
          round={round}
          progress={progress}
          events={events}
        />
      )}

      {room.status === "round_result" && round && (
        <RoundResult room={room} players={players} round={round} progress={progress} selfId={selfId} />
      )}

      {room.status === "finished" && (
        <FinalLeaderboard code={code} room={room} players={players} selfId={selfId} clientToken={clientToken} />
      )}
    </>
  );
}

function CenteredMessage({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="grid-texture flex min-h-screen flex-col items-center justify-center gap-2 px-6 text-center">
      <p className="font-display text-xl font-semibold text-ink">{title}</p>
      {subtitle && <p className="max-w-xs text-sm text-muted">{subtitle}</p>}
      {children}
    </main>
  );
}
