"use client";

import { useState } from "react";

const STEPS = [
  "Watch the reactor sequence.",
  "Repeat it as fast as possible.",
  "Wrong inputs cost time and progress.",
  "Use EMP once to freeze opponents.",
  "Highest score after 5 rounds wins.",
];

export function HowToPlay({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="panel rounded-2xl">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span className="font-display text-sm font-semibold tracking-wide text-ink">How to play</span>
        <span className={`text-muted transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && (
        <ol className="space-y-2 px-4 pb-4 text-sm text-muted">
          {STEPS.map((step, i) => (
            <li key={step} className="flex gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-panel-raised text-xs font-semibold text-cyan">
                {i + 1}
              </span>
              <span className="leading-5">{step}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
