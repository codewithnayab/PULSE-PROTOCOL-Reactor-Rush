import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        void: "#080B12",
        panel: "#0E1420",
        "panel-raised": "#141C2C",
        line: "#22304A",
        cyan: "#00E5FF",
        magenta: "#FF2E92",
        amber: "#FFB627",
        lime: "#7CFF6B",
        violet: "#9D5CFF",
        danger: "#FF4B4B",
        ink: "#E8F1FF",
        muted: "#7A8AA6",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 24px -4px var(--tw-shadow-color)",
        "glow-lg": "0 0 48px -6px var(--tw-shadow-color)",
      },
      keyframes: {
        pulseGlow: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
        scanline: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" },
        },
        ringSweep: {
          "0%": { strokeDashoffset: "0" },
        },
        popIn: {
          "0%": { transform: "scale(0.85)", opacity: "0" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(12px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        shake: {
          "0%, 100%": { transform: "translateX(0)" },
          "25%": { transform: "translateX(-6px)" },
          "75%": { transform: "translateX(6px)" },
        },
      },
      animation: {
        pulseGlow: "pulseGlow 2.4s ease-in-out infinite",
        scanline: "scanline 3.5s linear infinite",
        popIn: "popIn 0.25s cubic-bezier(0.34,1.56,0.64,1)",
        slideUp: "slideUp 0.3s ease-out",
        shake: "shake 0.32s ease-in-out",
      },
    },
  },
  plugins: [],
};

export default config;
