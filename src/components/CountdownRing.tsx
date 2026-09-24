"use client";

export function CountdownRing({
  fraction,
  size = 52,
  label,
  danger = false,
}: {
  /** 1 = full time remaining, 0 = expired */
  fraction: number;
  size?: number;
  label: string;
  danger?: boolean;
}) {
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, fraction));

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#22304A" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={danger ? "#FF4B4B" : "#00E5FF"}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          style={{ transition: "stroke-dashoffset 0.2s linear" }}
        />
      </svg>
      <span className="absolute font-display text-[11px] font-semibold text-ink tabular-nums">{label}</span>
    </div>
  );
}
