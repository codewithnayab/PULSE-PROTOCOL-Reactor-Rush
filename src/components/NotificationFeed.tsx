"use client";

import { useEffect, useState } from "react";
import { GameEvent } from "@/lib/types";

function describe(ev: GameEvent): { text: string; tone: "info" | "danger" | "success" } | null {
  switch (ev.type) {
    case "player_joined":
      return { text: `${ev.payload.name} joined the room`, tone: "info" };
    case "player_left":
      return { text: `${ev.payload.name} disconnected`, tone: "danger" };
    case "host_changed":
      return { text: `${ev.payload.name} is now the host`, tone: "info" };
    case "emp_used":
      return { text: `${ev.payload.byName} activated EMP`, tone: "danger" };
    case "round_started":
      return { text: `Round ${ev.payload.roundNumber} — sequence incoming`, tone: "success" };
    default:
      return null;
  }
}

const TONE_CLASSES: Record<string, string> = {
  info: "border-cyan/40 text-cyan",
  danger: "border-danger/40 text-danger",
  success: "border-lime/40 text-lime",
};

export function NotificationFeed({ events }: { events: GameEvent[] }) {
  const [visible, setVisible] = useState<GameEvent[]>([]);

  useEffect(() => {
    const last = events[events.length - 1];
    if (!last) return;
    if (!describe(last)) return;
    setVisible((v) => [...v, last].slice(-3));
    const timer = setTimeout(() => {
      setVisible((v) => v.filter((e) => e.id !== last.id));
    }, 3800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events.length]);

  if (visible.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-3">
      {visible.map((ev) => {
        const d = describe(ev);
        if (!d) return null;
        return (
          <div
            key={ev.id}
            className={`animate-slideUp panel rounded-full border px-4 py-1.5 text-xs font-medium shadow-lg ${TONE_CLASSES[d.tone]}`}
          >
            {d.text}
          </div>
        );
      })}
    </div>
  );
}
