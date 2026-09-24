import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { generateSequence, revealDurationMs } from "@/lib/gameLogic";
import { INPUT_WINDOW_MS, MIN_PLAYERS } from "@/lib/types";

export async function POST(req: NextRequest, { params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const body = await req.json().catch(() => ({}));
  const clientToken = String(body?.clientToken ?? "");

  const db = supabaseServer();
  const { data: room } = await db.from("rooms").select("*").eq("code", code).maybeSingle();
  if (!room) return NextResponse.json({ error: "Room not found." }, { status: 404 });

  const { data: requester } = await db
    .from("players")
    .select("*")
    .eq("room_id", room.id)
    .eq("client_token", clientToken)
    .maybeSingle();

  if (!requester || requester.id !== room.host_player_id) {
    return NextResponse.json({ error: "Only the host can start the game." }, { status: 403 });
  }
  if (room.status !== "lobby") {
    return NextResponse.json({ error: "Game already in progress." }, { status: 409 });
  }

  const { count } = await db
    .from("players")
    .select("id", { count: "exact", head: true })
    .eq("room_id", room.id)
    .eq("connected", true);

  if ((count ?? 0) < MIN_PLAYERS) {
    return NextResponse.json({ error: `Need at least ${MIN_PLAYERS} players to start.` }, { status: 409 });
  }

  const sequence = generateSequence(1);
  const revealMs = revealDurationMs(sequence);

  const { error: roundErr } = await db.from("rounds").insert({
    room_id: room.id,
    round_number: 1,
    sequence,
    reveal_ms: revealMs,
    input_window_ms: INPUT_WINDOW_MS,
    started_at: new Date().toISOString(),
  });
  if (roundErr) return NextResponse.json({ error: "Failed to start round 1." }, { status: 500 });

  await db.from("rooms").update({ status: "playing", current_round: 1 }).eq("id", room.id);
  await db.from("game_events").insert({
    room_id: room.id,
    type: "round_started",
    payload: { roundNumber: 1 },
  });

  return NextResponse.json({ ok: true });
}
