"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HowToPlay } from "@/components/HowToPlay";
import { saveClientToken } from "@/lib/utils";

type Mode = "create" | "join";

export default function LandingPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("create");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Enter a callsign first.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create room.");
      saveClientToken(data.code, data.clientToken);
      router.push(`/room/${data.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedCode = code.trim().toUpperCase();
    if (!name.trim()) {
      setError("Enter a callsign first.");
      return;
    }
    if (trimmedCode.length < 4) {
      setError("Enter the full room code.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms/${trimmedCode}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to join room.");
      saveClientToken(data.code, data.clientToken);
      router.push(`/room/${data.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setLoading(false);
    }
  }

  return (
    <main className="grid-texture relative mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-5 py-10">
      <header className="text-center">
        <div className="mb-2 flex items-center justify-center gap-2">
          <span className="h-2 w-2 animate-pulseGlow rounded-full bg-cyan" />
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted">
            2–6 players · no login
          </span>
        </div>
        <h1 className="font-display text-4xl font-bold leading-none tracking-tight text-ink text-glow-cyan">
          PULSE PROTOCOL
        </h1>
        <p className="mt-1 font-display text-lg font-medium tracking-[0.15em] text-magenta text-glow-magenta">
          REACTOR RUSH
        </p>
        <p className="mx-auto mt-4 max-w-xs text-sm leading-relaxed text-muted">
          Memorize the reactor sequence, repeat it before the core destabilizes, and outscore
          everyone else in the room.
        </p>
      </header>

      <div className="panel rounded-2xl p-1.5">
        <div className="grid grid-cols-2 gap-1">
          <button
            onClick={() => {
              setMode("create");
              setError(null);
            }}
            className={`rounded-xl py-2.5 text-sm font-semibold transition-colors ${
              mode === "create" ? "bg-cyan/15 text-cyan" : "text-muted"
            }`}
          >
            Create Room
          </button>
          <button
            onClick={() => {
              setMode("join");
              setError(null);
            }}
            className={`rounded-xl py-2.5 text-sm font-semibold transition-colors ${
              mode === "join" ? "bg-cyan/15 text-cyan" : "text-muted"
            }`}
          >
            Join Room
          </button>
        </div>
      </div>

      <form
        onSubmit={mode === "create" ? handleCreate : handleJoin}
        className="panel flex flex-col gap-3 rounded-2xl p-5"
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium uppercase tracking-wider text-muted">Callsign</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            placeholder="e.g. NOVA"
            className="rounded-xl border border-line bg-panel-raised px-3.5 py-3 text-base text-ink placeholder:text-muted/60 focus:border-cyan"
          />
        </label>

        {mode === "join" && (
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">Room code</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={6}
              placeholder="e.g. K7QRT"
              className="rounded-xl border border-line bg-panel-raised px-3.5 py-3 text-center font-display text-lg tracking-[0.3em] text-ink placeholder:text-muted/60 focus:border-cyan"
            />
          </label>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-1 rounded-xl bg-cyan py-3.5 text-center font-display text-base font-semibold text-void shadow-glow shadow-cyan transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {loading ? "Connecting…" : mode === "create" ? "Create Room" : "Join Room"}
        </button>
      </form>

      <HowToPlay />
    </main>
  );
}
