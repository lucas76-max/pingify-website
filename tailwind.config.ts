import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#0E1110",
        surface: "#151917",
        surface2: "#1B201D",
        line: "#282E2A",
        ink: {
          DEFAULT: "#F1F4F2",
          soft: "#AEB7B1",
          muted: "#7D877F",
        },
        forest: {
          DEFAULT: "#4CA771",
          bright: "#74C88F",
          dim: "#16311F",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["'Inter Tight'", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        panel:
          "inset 0 1px 0 rgba(255,255,255,0.03), 0 28px 60px -36px rgba(0,0,0,0.9)",
        lift: "inset 0 1px 0 rgba(255,255,255,0.04), 0 20px 40px -28px rgba(0,0,0,0.9)",
      },
    },
  },
  plugins: [],
} satisfies Config;
