"use client";

import { useEffect } from "react";
import { RoomStatus } from "@/lib/types";

/**
 * Every connected client periodically pokes /advance. The endpoint is a pure
 * function of server time + DB state, so it's safe (idempotent) no matter
 * which client's poke actually lands first or if several fire at once.
 * This keeps round timing/transitions correct even if the host disconnects.
 */
export function useAdvanceLoop(code: string | null, status: RoomStatus | undefined) {
  useEffect(() => {
    if (!code) return;
    if (status !== "playing" && status !== "round_result") return;

    const tick = () => {
      fetch(`/api/rooms/${code}/advance`, { method: "POST" }).catch(() => {});
    };

    const interval = setInterval(tick, 900);
    return () => clearInterval(interval);
  }, [code, status]);
}
