"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { GameEvent, Player, Room, Round, RoundProgress } from "@/lib/types";

interface RoomRealtimeState {
  loading: boolean;
  error: string | null;
  room: Room | null;
  players: Player[];
  round: Round | null;
  progress: RoundProgress[];
  events: GameEvent[];
}

export function useRoomRealtime(code: string) {
  const [state, setState] = useState<RoomRealtimeState>({
    loading: true,
    error: null,
    room: null,
    players: [],
    round: null,
    progress: [],
    events: [],
  });

  const roomIdRef = useRef<string | null>(null);
  const roundIdRef = useRef<string | null>(null);

  const refetchRound = useCallback(async (roomId: string) => {
    const { data: rooms } = await supabase.from("rooms").select("*").eq("id", roomId).maybeSingle();
    if (!rooms) return;
    const { data: latestRound } = await supabase
      .from("rounds")
      .select("*")
      .eq("room_id", roomId)
      .eq("round_number", rooms.current_round)
      .maybeSingle();
    roundIdRef.current = latestRound?.id ?? null;
    let progress: RoundProgress[] = [];
    if (latestRound) {
      const { data } = await supabase.from("round_progress").select("*").eq("round_id", latestRound.id);
      progress = data ?? [];
    }
    setState((s) => ({ ...s, room: rooms, round: latestRound ?? null, progress }));
  }, []);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;

    async function init() {
      setState((s) => ({ ...s, loading: true, error: null }));
      const { data: room, error: roomErr } = await supabase
        .from("rooms")
        .select("*")
        .eq("code", code.toUpperCase())
        .maybeSingle();

      if (cancelled) return;
      if (roomErr || !room) {
        setState((s) => ({ ...s, loading: false, error: "Room not found." }));
        return;
      }
      roomIdRef.current = room.id;

      const [{ data: players }, { data: latestRound }, { data: events }] = await Promise.all([
        supabase.from("players").select("*").eq("room_id", room.id).order("created_at"),
        supabase
          .from("rounds")
          .select("*")
          .eq("room_id", room.id)
          .eq("round_number", room.current_round)
          .maybeSingle(),
        supabase
          .from("game_events")
          .select("*")
          .eq("room_id", room.id)
          .order("created_at", { ascending: false })
          .limit(25),
      ]);

      let progress: RoundProgress[] = [];
      if (latestRound) {
        roundIdRef.current = latestRound.id;
        const { data } = await supabase.from("round_progress").select("*").eq("round_id", latestRound.id);
        progress = data ?? [];
      }

      if (cancelled) return;
      setState({
        loading: false,
        error: null,
        room,
        players: players ?? [],
        round: latestRound ?? null,
        progress,
        events: (events ?? []).slice().reverse(),
      });
    }

    init();

    const channel = supabase
      .channel(`room:${code.toUpperCase()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rooms" },
        (payload) => {
          const row = payload.new as Room;
          if (!row || row.id !== roomIdRef.current) return;
          setState((s) => ({ ...s, room: row }));
          // Room's current_round changed -> fetch the new round row.
          refetchRound(row.id);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "players" },
        (payload) => {
          const row = (payload.new ?? payload.old) as Player;
          if (!row || row.room_id !== roomIdRef.current) return;
          setState((s) => {
            if (payload.eventType === "DELETE") {
              return { ...s, players: s.players.filter((p) => p.id !== row.id) };
            }
            const exists = s.players.some((p) => p.id === row.id);
            const players = exists
              ? s.players.map((p) => (p.id === row.id ? (payload.new as Player) : p))
              : [...s.players, payload.new as Player];
            return { ...s, players };
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rounds" },
        (payload) => {
          const row = payload.new as Round;
          if (!row || row.room_id !== roomIdRef.current) return;
          roundIdRef.current = row.id;
          setState((s) => ({ ...s, round: row, progress: [] }));
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "round_progress" },
        (payload) => {
          const row = (payload.new ?? payload.old) as RoundProgress;
          if (!row || row.round_id !== roundIdRef.current) return;
          setState((s) => {
            const exists = s.progress.some((p) => p.id === row.id);
            const progress = exists
              ? s.progress.map((p) => (p.id === row.id ? (payload.new as RoundProgress) : p))
              : [...s.progress, payload.new as RoundProgress];
            return { ...s, progress };
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "game_events" },
        (payload) => {
          const row = payload.new as GameEvent;
          if (!row || row.room_id !== roomIdRef.current) return;
          setState((s) => ({ ...s, events: [...s.events, row].slice(-25) }));
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [code, refetchRound]);

  return state;
}
