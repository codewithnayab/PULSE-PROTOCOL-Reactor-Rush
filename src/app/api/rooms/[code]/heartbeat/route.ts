import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

export async function POST(req: NextRequest, { params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const body = await req.json().catch(() => ({}));
  const clientToken = String(body?.clientToken ?? "");

  const db = supabaseServer();
  const { data: room } = await db.from("rooms").select("id").eq("code", code).maybeSingle();
  if (!room) return NextResponse.json({ error: "Room not found." }, { status: 404 });

  const { data: player } = await db
    .from("players")
    .select("id")
    .eq("room_id", room.id)
    .eq("client_token", clientToken)
    .maybeSingle();
  if (!player) return NextResponse.json({ error: "Player not recognized." }, { status: 403 });

  await db
    .from("players")
    .update({ connected: true, last_seen: new Date().toISOString() })
    .eq("id", player.id);

  return NextResponse.json({ ok: true });
}
