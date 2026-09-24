import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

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
    return NextResponse.json({ error: "Only the host can start a new game." }, { status: 403 });
  }
  if (room.status !== "finished") {
    return NextResponse.json({ error: "Game is not finished yet." }, { status: 409 });
  }

  await db
    .from("players")
    .update({ score: 0, emp_used: false })
    .eq("room_id", room.id);

  await db
    .from("rooms")
    .update({ status: "lobby", current_round: 0, round_result_ends_at: null })
    .eq("id", room.id);

  await db.from("game_events").insert({ room_id: room.id, type: "game_replayed", payload: {} });

  return NextResponse.json({ ok: true });
}
