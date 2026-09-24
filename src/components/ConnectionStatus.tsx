"use client";

export function ConnectionStatus({ online }: { online: boolean }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-1 text-xs text-muted">
      <span
        className={`h-1.5 w-1.5 rounded-full ${online ? "bg-lime animate-pulseGlow" : "bg-danger"}`}
        aria-hidden="true"
      />
      {online ? "Link stable" : "Reconnecting…"}
    </div>
  );
}
