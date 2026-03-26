import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ["Lora", "Georgia", "serif"],
        sans: ["Raleway", "system-ui", "sans-serif"],
      },
      colors: {
        // Dark cinematic base surfaces
        deep: {
          950: "#020203",
          900: "#0a0a0f",
          850: "#0f1018",
          800: "#141520",
          750: "#1a1b2e",
          700: "#22243a",
          600: "#2e3148",
          500: "#3d4060",
        },
        // Muted text scale for dark backgrounds
        slate: {
          50: "#f0f1f5",
          100: "#e2e4ec",
          200: "#c5c9d6",
          300: "#9da2b5",
          400: "#737994",
          500: "#565c75",
          600: "#3f4460",
        },
        // Warm amber for CTA and highlights
        amber: {
          400: "#fbbf24",
          500: "#f59e0b",
          600: "#d97706",
          700: "#b45309",
        },
        // Teal for success/positive states
        teal: {
          400: "#2dd4bf",
          500: "#14b8a6",
          600: "#0d9488",
          700: "#0f766e",
        },
        // Indigo for interactive elements
        indigo: {
          400: "#818cf8",
          500: "#6366f1",
          600: "#4f46e5",
        },
      },
      borderRadius: {
        xl: "12px",
        "2xl": "16px",
      },
      boxShadow: {
        glow: "0 0 20px rgba(251, 191, 36, 0.08)",
        "glow-teal": "0 0 20px rgba(20, 184, 166, 0.1)",
        card: "0 2px 8px rgba(0, 0, 0, 0.3), 0 0 1px rgba(255, 255, 255, 0.05)",
      },
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
