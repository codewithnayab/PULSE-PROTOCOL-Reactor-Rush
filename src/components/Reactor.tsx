"use client";

import { useEffect, useState } from "react";
import { SYMBOLS, Symbol } from "@/lib/types";
import { SYMBOL_STYLES } from "@/lib/utils";

const ANGLES = [-90, -30, 30, 90, 150, 210]; // degrees, 0 = top, clockwise

function nodePosition(angleDeg: number, radiusPct: number) {
  const rad = (angleDeg * Math.PI) / 180;
  const x = 50 + radiusPct * Math.cos(rad);
  const y = 50 + radiusPct * Math.sin(rad);
  return { left: `${x}%`, top: `${y}%` };
}

interface ReactorProps {
  mode: "reveal" | "input" | "idle";
  revealIndex: number;
  progressIndex: number;
  targetLength: number;
  onSymbolClick?: (s: Symbol) => void;
  disabled?: boolean;
  frozen?: boolean;
  shakeSignal?: number;
  coreLabel?: string;
}

export function Reactor({
  mode,
  revealIndex,
  progressIndex,
  targetLength,
  onSymbolClick,
  disabled = false,
  frozen = false,
  shakeSignal = 0,
  coreLabel,
}: ReactorProps) {
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (shakeSignal === 0) return;
    setShaking(true);
    const t = setTimeout(() => setShaking(false), 340);
    return () => clearTimeout(t);
  }, [shakeSignal]);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[360px] select-none">
      {/* Core */}
      <div
        className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full panel"
        style={{ boxShadow: frozen ? "0 0 40px -6px #FF4B4B" : "0 0 40px -8px #00E5FF" }}
      >
        <div
          className={`h-16 w-16 rounded-full border-2 ${
            frozen ? "border-danger" : "border-cyan"
          } ${mode === "reveal" ? "animate-pulseGlow" : ""} flex items-center justify-center`}
        >
          <span className="font-display text-[11px] font-semibold uppercase tracking-wider text-ink">
            {coreLabel ?? (frozen ? "Frozen" : mode === "reveal" ? "Watch" : "Repeat")}
          </span>
        </div>
      </div>

      {/* Progress trail dots */}
      {mode === "input" && targetLength > 0 && (
        <div className="absolute left-1/2 top-[calc(50%+42px)] flex -translate-x-1/2 gap-1.5">
          {Array.from({ length: targetLength }).map((_, i) => (
            <span
              key={i}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                i < progressIndex ? "bg-lime" : "bg-line"
              }`}
            />
          ))}
        </div>
      )}

      {SYMBOLS.map((symbol, i) => {
        const angle = ANGLES[i];
        const pos = nodePosition(angle, 40);
        const style = SYMBOL_STYLES[symbol];
        const isLit = mode === "reveal" && revealIndex === i;
        const wasInSequenceLit = mode === "reveal" && revealIndex > i;

        return (
          <button
            key={symbol}
            type="button"
            aria-label={style.label}
            disabled={mode !== "input" || disabled || frozen}
            onClick={() => onSymbolClick?.(symbol)}
            className={`absolute flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl border-2 transition-all duration-150 ${
              mode === "input" && !disabled && !frozen
                ? "active:scale-90 cursor-pointer hover:brightness-110"
                : "cursor-default"
            } ${shaking && mode === "input" ? "animate-shake" : ""}`}
            style={{
              ...pos,
              backgroundColor: isLit ? `${style.hex}33` : "rgba(20,28,44,0.85)",
              borderColor: isLit ? style.hex : "#22304A",
              boxShadow: isLit ? `0 0 30px -2px ${style.hex}` : undefined,
              opacity: mode === "reveal" && !isLit && !wasInSequenceLit ? 0.55 : 1,
            }}
          >
            <span
              className="h-6 w-6 rounded-full transition-transform"
              style={{
                backgroundColor: style.hex,
                boxShadow: `0 0 12px 1px ${style.hex}`,
                transform: isLit ? "scale(1.15)" : "scale(1)",
              }}
              aria-hidden="true"
            />
          </button>
        );
      })}

      {frozen && (
        <div className="absolute inset-0 flex items-center justify-center rounded-full">
          <div className="absolute inset-6 rounded-full border-2 border-dashed border-danger/50 animate-pulseGlow" />
        </div>
      )}
    </div>
  );
}
