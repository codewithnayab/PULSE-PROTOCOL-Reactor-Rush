import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { generateRoomCode, generateClientToken, avatarColorFor } from "@/lib/gameLogic";
import { TOTAL_ROUNDS } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const name = String(body?.name ?? "").trim().slice(0, 20);
  if (!name) {
    return NextResponse.json({ error: "Enter a callsign to create a room." }, { status: 400 });
  }

  const db = supabaseServer();

  // Generate a unique code, retrying on the rare collision.
  let code = "";
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = generateRoomCode(5);
    const { data: existing } = await db.from("rooms").select("id").eq("code", candidate).maybeSingle();
    if (!existing) {
      code = candidate;
      break;
    }
  }
  if (!code) {
    return NextResponse.json({ error: "Could not generate a room code. Try again." }, { status: 500 });
  }

  const { data: room, error: roomErr } = await db
    .from("rooms")
    .insert({ code, status: "lobby", current_round: 0, total_rounds: TOTAL_ROUNDS })
    .select()
    .single();

  if (roomErr || !room) {
    return NextResponse.json({ error: "Failed to create room." }, { status: 500 });
  }

  const clientToken = generateClientToken();
  const { data: player, error: playerErr } = await db
    .from("players")
    .insert({
      room_id: room.id,
      client_token: clientToken,
      name,
      avatar_seed: name + clientToken.slice(0, 4),
      connected: true,
    })
    .select()
    .single();

  if (playerErr || !player) {
    return NextResponse.json({ error: "Failed to create host player." }, { status: 500 });
  }

  await db.from("rooms").update({ host_player_id: player.id }).eq("id", room.id);
  await db.from("game_events").insert({
    room_id: room.id,
    type: "player_joined",
    payload: { playerId: player.id, name, isHost: true },
  });

  return NextResponse.json({
    code,
    roomId: room.id,
    playerId: player.id,
    clientToken,
    avatarColor: avatarColorFor(player.avatar_seed),
  });
}
