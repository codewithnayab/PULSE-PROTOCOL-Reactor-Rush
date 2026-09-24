import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { generateClientToken, avatarColorFor } from "@/lib/gameLogic";
import { MAX_PLAYERS } from "@/lib/types";

export async function POST(req: NextRequest, { params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const body = await req.json().catch(() => ({}));
  const name = String(body?.name ?? "").trim().slice(0, 20);
  const existingToken = body?.clientToken ? String(body.clientToken) : null;

  const db = supabaseServer();
  const { data: room } = await db.from("rooms").select("*").eq("code", code).maybeSingle();

  if (!room) {
    return NextResponse.json({ error: "Room not found. Check the code and try again." }, { status: 404 });
  }

  // Reconnect path: same room + same stored token -> re-attach, regardless of room status.
  if (existingToken) {
    const { data: existingPlayer } = await db
      .from("players")
      .select("*")
      .eq("room_id", room.id)
      .eq("client_token", existingToken)
      .maybeSingle();

    if (existingPlayer) {
      await db.from("players").update({ connected: true, last_seen: new Date().toISOString() }).eq("id", existingPlayer.id);
      return NextResponse.json({
        code: room.code,
        roomId: room.id,
        playerId: existingPlayer.id,
        clientToken: existingToken,
        avatarColor: avatarColorFor(existingPlayer.avatar_seed),
        reconnected: true,
      });
    }
  }

  if (room.status !== "lobby") {
    return NextResponse.json({ error: "This game has already started." }, { status: 409 });
  }

  if (!name) {
    return NextResponse.json({ error: "Enter a callsign to join." }, { status: 400 });
  }

  const { count } = await db
    .from("players")
    .select("id", { count: "exact", head: true })
    .eq("room_id", room.id);

  if ((count ?? 0) >= MAX_PLAYERS) {
    return NextResponse.json({ error: "This room is full." }, { status: 409 });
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
    return NextResponse.json({ error: "Failed to join room." }, { status: 500 });
  }

  await db.from("game_events").insert({
    room_id: room.id,
    type: "player_joined",
    payload: { playerId: player.id, name, isHost: false },
  });

  return NextResponse.json({
    code: room.code,
    roomId: room.id,
    playerId: player.id,
    clientToken,
    avatarColor: avatarColorFor(player.avatar_seed),
  });
}
