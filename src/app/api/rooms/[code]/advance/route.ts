import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { generateSequence, revealDurationMs } from "@/lib/gameLogic";
import { DISCONNECT_TIMEOUT_MS, INPUT_WINDOW_MS, ROUND_RESULT_PAUSE_MS } from "@/lib/types";

export async function POST(_req: NextRequest, { params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const db = supabaseServer();

  const { data: room } = await db.from("rooms").select("*").eq("code", code).maybeSingle();
  if (!room) return NextResponse.json({ error: "Room not found." }, { status: 404 });

  const now = Date.now();

  // ---- 1. Prune stale connections + reassign host if needed ----
  const { data: players } = await db.from("players").select("*").eq("room_id", room.id);
  const activePlayers = players ?? [];

  const staleIds = activePlayers
    .filter((p) => p.connected && now - new Date(p.last_seen).getTime() > DISCONNECT_TIMEOUT_MS)
    .map((p) => p.id);

  if (staleIds.length > 0) {
    await db.from("players").update({ connected: false }).in("id", staleIds);
    for (const id of staleIds) {
      const p = activePlayers.find((x) => x.id === id)!;
      await db.from("game_events").insert({
        room_id: room.id,
        type: "player_left",
        payload: { playerId: id, name: p.name },
      });
    }
  }

  let hostId = room.host_player_id;
  const stillConnected = activePlayers.filter((p) => p.connected && !staleIds.includes(p.id));
  const hostStillConnected = stillConnected.some((p) => p.id === hostId);

  if (!hostStillConnected && stillConnected.length > 0) {
    const nextHost = [...stillConnected].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )[0];
    hostId = nextHost.id;
    await db.from("rooms").update({ host_player_id: hostId }).eq("id", room.id);
    await db.from("game_events").insert({
      room_id: room.id,
      type: "host_changed",
      payload: { playerId: hostId, name: nextHost.name },
    });
  }

  // ---- 2. Round -> round_result transition ----
  if (room.status === "playing") {
    const { data: round } = await db
      .from("rounds")
      .select("*")
      .eq("room_id", room.id)
      .eq("round_number", room.current_round)
      .maybeSingle();

    if (round && !round.ended_at) {
      const startedAt = new Date(round.started_at).getTime();
      const inputClosesAt = startedAt + round.reveal_ms + round.input_window_ms;

      const { data: progressRows } = await db
        .from("round_progress")
        .select("player_id, completed_at")
        .eq("round_id", round.id);

      const connectedIds = stillConnected.map((p) => p.id);
      const completedIds = new Set(
        (progressRows ?? []).filter((r) => r.completed_at).map((r) => r.player_id)
      );
      const allCompleted =
        connectedIds.length > 0 && connectedIds.every((id) => completedIds.has(id));

      if (now > inputClosesAt || allCompleted) {
        await db.from("rounds").update({ ended_at: new Date().toISOString() }).eq("id", round.id);
        const resultEndsAt = new Date(now + ROUND_RESULT_PAUSE_MS).toISOString();
        await db
          .from("rooms")
          .update({ status: "round_result", round_result_ends_at: resultEndsAt })
          .eq("id", room.id);
        await db.from("game_events").insert({
          room_id: room.id,
          type: "round_ended",
          payload: { roundNumber: round.round_number },
        });
      }
    }

    return NextResponse.json({ ok: true });
  }

  // ---- 3. round_result -> next round or finished ----
  if (room.status === "round_result") {
    const endsAt = room.round_result_ends_at ? new Date(room.round_result_ends_at).getTime() : 0;
    if (now > endsAt) {
      if (room.current_round < room.total_rounds) {
        const nextRoundNumber = room.current_round + 1;
        const sequence = generateSequence(nextRoundNumber);
        const revealMs = revealDurationMs(sequence);

        const { data: existing } = await db
          .from("rounds")
          .select("id")
          .eq("room_id", room.id)
          .eq("round_number", nextRoundNumber)
          .maybeSingle();

        if (!existing) {
          await db.from("rounds").insert({
            room_id: room.id,
            round_number: nextRoundNumber,
            sequence,
            reveal_ms: revealMs,
            input_window_ms: INPUT_WINDOW_MS,
            started_at: new Date().toISOString(),
          });
          await db
            .from("rooms")
            .update({ status: "playing", current_round: nextRoundNumber, round_result_ends_at: null })
            .eq("id", room.id);
          await db.from("game_events").insert({
            room_id: room.id,
            type: "round_started",
            payload: { roundNumber: nextRoundNumber },
          });
        }
      } else {
        const { data: finalPlayers } = await db
          .from("players")
          .select("id,name,score")
          .eq("room_id", room.id)
          .order("score", { ascending: false });

        await db.from("rooms").update({ status: "finished" }).eq("id", room.id);
        await db.from("game_events").insert({
          room_id: room.id,
          type: "game_finished",
          payload: { winnerId: finalPlayers?.[0]?.id ?? null, standings: finalPlayers ?? [] },
        });
      }
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true });
}
