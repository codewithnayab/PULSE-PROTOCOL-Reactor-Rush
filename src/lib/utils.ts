import { Symbol } from "./types";

export function tokenStorageKey(code: string): string {
  return `pulse-protocol:${code.toUpperCase()}:token`;
}

export function saveClientToken(code: string, token: string) {
  try {
    localStorage.setItem(tokenStorageKey(code), token);
  } catch {
    /* localStorage unavailable (private mode) - reconnect just won't persist */
  }
}

export function loadClientToken(code: string): string | null {
  try {
    return localStorage.getItem(tokenStorageKey(code));
  } catch {
    return null;
  }
}

export function clearClientToken(code: string) {
  try {
    localStorage.removeItem(tokenStorageKey(code));
  } catch {
    /* noop */
  }
}

interface SymbolStyle {
  label: string;
  hex: string;
  glowClass: string;
  bgClass: string;
  textClass: string;
  ringClass: string;
}

export const SYMBOL_STYLES: Record<Symbol, SymbolStyle> = {
  cyan: { label: "Cyan Node", hex: "#00E5FF", glowClass: "shadow-cyan", bgClass: "bg-cyan", textClass: "text-cyan", ringClass: "ring-cyan" },
  magenta: { label: "Magenta Node", hex: "#FF2E92", glowClass: "shadow-magenta", bgClass: "bg-magenta", textClass: "text-magenta", ringClass: "ring-magenta" },
  amber: { label: "Amber Node", hex: "#FFB627", glowClass: "shadow-amber", bgClass: "bg-amber", textClass: "text-amber", ringClass: "ring-amber" },
  lime: { label: "Lime Node", hex: "#7CFF6B", glowClass: "shadow-lime", bgClass: "bg-lime", textClass: "text-lime", ringClass: "ring-lime" },
  violet: { label: "Violet Node", hex: "#9D5CFF", glowClass: "shadow-violet", bgClass: "bg-violet", textClass: "text-violet", ringClass: "ring-violet" },
  red: { label: "Red Node", hex: "#FF4B4B", glowClass: "shadow-danger", bgClass: "bg-danger", textClass: "text-danger", ringClass: "ring-danger" },
};

export function formatMs(ms: number): string {
  return (ms / 1000).toFixed(1) + "s";
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
