"use client";

import { useEffect } from "react";
import { HEARTBEAT_INTERVAL_MS } from "@/lib/types";

export function useHeartbeat(code: string | null, clientToken: string | null) {
  useEffect(() => {
    if (!code || !clientToken) return;

    const send = () => {
      fetch(`/api/rooms/${code}/heartbeat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientToken }),
        keepalive: true,
      }).catch(() => {});
    };

    send();
    const interval = setInterval(send, HEARTBEAT_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [code, clientToken]);
}
