import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";
import { MISTAKE_PENALTY, pointsForCompletion } from "@/lib/gameLogic";
import { Symbol } from "@/lib/types";

export async function POST(req: NextRequest, { params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const body = await req.json().catch(() => ({}));
  const clientToken = String(body?.clientToken ?? "");
  const roundId = String(body?.roundId ?? "");
  const symbol = body?.symbol as Symbol | undefined;

  if (!clientToken || !roundId || !symbol) {
    return NextResponse.json({ error: "Malformed click." }, { status: 400 });
  }

  const db = supabaseServer();
  const { data: room } = await db.from("rooms").select("*").eq("code", code).maybeSingle();
  if (!room) return NextResponse.json({ error: "Room not found." }, { status: 404 });

  const { data: player } = await db
    .from("players")
    .select("*")
    .eq("room_id", room.id)
    .eq("client_token", clientToken)
    .maybeSingle();
  if (!player) return NextResponse.json({ error: "Player not recognized." }, { status: 403 });

  const { data: round } = await db.from("rounds").select("*").eq("id", roundId).maybeSingle();
  if (!round || round.room_id !== room.id) {
    return NextResponse.json({ error: "Round not found." }, { status: 404 });
  }
  if (round.ended_at) {
    return NextResponse.json({ error: "Round already ended." }, { status: 409 });
  }

  const now = Date.now();
  const startedAt = new Date(round.started_at).getTime();
  const inputOpensAt = startedAt + round.reveal_ms;
  const inputClosesAt = inputOpensAt + round.input_window_ms;

  if (now < inputOpensAt) {
    return NextResponse.json({ error: "Sequence still revealing." }, { status: 425 });
  }
  if (now > inputClosesAt) {
    return NextResponse.json({ error: "Input window closed." }, { status: 410 });
  }

  // EMP freeze check: reject clicks from a player currently frozen by an
  // opponent's EMP, even if their client UI was tampered with.
  const { data: recentEmp } = await db
    .from("game_events")
    .select("payload, created_at")
    .eq("room_id", room.id)
    .eq("type", "emp_used")
    .order("created_at", { ascending: false })
    .limit(5);

  const frozen = (recentEmp ?? []).some((ev) => {
    const targets = (ev.payload as { targetPlayerIds?: string[] })?.targetPlayerIds ?? [];
    const freezeUntil = (ev.payload as { freezeUntil?: string })?.freezeUntil;
    if (!freezeUntil || !targets.includes(player.id)) return false;
    return now < new Date(freezeUntil).getTime();
  });
  if (frozen) {
    return NextResponse.json({ error: "Frozen by EMP.", frozen: true }, { status: 423 });
  }

  const { data: progress } = await db
    .from("round_progress")
    .select("*")
    .eq("round_id", roundId)
    .eq("player_id", player.id)
    .maybeSingle();

  if (progress?.completed_at) {
    return NextResponse.json({ error: "Already completed this round." }, { status: 409 });
  }

  const sequence = round.sequence as Symbol[];
  const currentIndex = progress?.progress_index ?? 0;
  const expected = sequence[currentIndex];
  const correct = expected === symbol;

  if (correct) {
    const nextIndex = currentIndex + 1;
    const isComplete = nextIndex >= sequence.length;

    if (isComplete) {
      const elapsedMs = now - inputOpensAt;
      const earnedPoints = pointsForCompletion(elapsedMs, sequence.length);
      const mistakePenaltyTotal = (progress?.mistakes ?? 0) * MISTAKE_PENALTY;
      const finalPoints = Math.max(20, earnedPoints - mistakePenaltyTotal);

      const upserted = await db
        .from("round_progress")
        .upsert(
          {
            id: progress?.id,
            room_id: room.id,
            round_id: roundId,
            player_id: player.id,
            progress_index: nextIndex,
            mistakes: progress?.mistakes ?? 0,
            points: finalPoints,
            completed_at: new Date().toISOString(),
          },
          { onConflict: "round_id,player_id" }
        )
        .select()
        .single();

      await db
        .from("players")
        .update({ score: player.score + finalPoints })
        .eq("id", player.id);

      return NextResponse.json({
        correct: true,
        completed: true,
        progressIndex: nextIndex,
        pointsEarned: finalPoints,
        totalScore: player.score + finalPoints,
        progress: upserted.data,
      });
    }

    const upserted = await db
      .from("round_progress")
      .upsert(
        {
          id: progress?.id,
          room_id: room.id,
          round_id: roundId,
          player_id: player.id,
          progress_index: nextIndex,
          mistakes: progress?.mistakes ?? 0,
          points: 0,
        },
        { onConflict: "round_id,player_id" }
      )
      .select()
      .single();

    return NextResponse.json({
      correct: true,
      completed: false,
      progressIndex: nextIndex,
      progress: upserted.data,
    });
  }

  // Incorrect: reset progress, record mistake, apply a small live penalty.
  const newMistakes = (progress?.mistakes ?? 0) + 1;
  const penalizedScore = Math.max(0, player.score - MISTAKE_PENALTY);

  const upserted = await db
    .from("round_progress")
    .upsert(
      {
        id: progress?.id,
        room_id: room.id,
        round_id: roundId,
        player_id: player.id,
        progress_index: 0,
        mistakes: newMistakes,
        points: 0,
      },
      { onConflict: "round_id,player_id" }
    )
    .select()
    .single();

  await db.from("players").update({ score: penalizedScore }).eq("id", player.id);

  return NextResponse.json({
    correct: false,
    completed: false,
    progressIndex: 0,
    mistakes: newMistakes,
    totalScore: penalizedScore,
    progress: upserted.data,
  });
}
