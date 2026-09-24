import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { EMP_FREEZE_MS } from "@/lib/types";

export async function POST(req: NextRequest, { params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const body = await req.json().catch(() => ({}));
  const clientToken = String(body?.clientToken ?? "");

  const db = supabaseServer();
  const { data: room } = await db.from("rooms").select("*").eq("code", code).maybeSingle();
  if (!room) return NextResponse.json({ error: "Room not found." }, { status: 404 });
  if (room.status !== "playing") {
    return NextResponse.json({ error: "EMP can only be used during a round." }, { status: 409 });
  }

  const { data: player } = await db
    .from("players")
    .select("*")
    .eq("room_id", room.id)
    .eq("client_token", clientToken)
    .maybeSingle();
  if (!player) return NextResponse.json({ error: "Player not recognized." }, { status: 403 });

  // Atomic check-and-set: only succeeds if emp_used was still false. This
  // prevents a double-fire race from the same player clicking twice fast.
  const { data: updated, error } = await db
    .from("players")
    .update({ emp_used: true })
    .eq("id", player.id)
    .eq("emp_used", false)
    .select();

  if (error || !updated || updated.length === 0) {
    return NextResponse.json({ error: "EMP already used." }, { status: 409 });
  }

  const { data: opponents } = await db
    .from("players")
    .select("id")
    .eq("room_id", room.id)
    .neq("id", player.id)
    .eq("connected", true);

  const targetPlayerIds = (opponents ?? []).map((p) => p.id);
  const freezeUntil = new Date(Date.now() + EMP_FREEZE_MS).toISOString();

  await db.from("game_events").insert({
    room_id: room.id,
    type: "emp_used",
    payload: {
      byPlayerId: player.id,
      byName: player.name,
      targetPlayerIds,
      freezeUntil,
    },
  });

  return NextResponse.json({ ok: true, freezeUntil, targetPlayerIds });
}
