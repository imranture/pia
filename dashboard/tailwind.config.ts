import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: "#059669",
        surface: "#ffffff",
        surface2: "#f1f5f9",
        bg: "#f8fafc",
        drop: "#dc2626",
        rise: "#2563eb",
      },
      fontFamily: {
        display: ["var(--font-dm-sans)", "sans-serif"],
      },
      animation: {
        "pulse-red": "pulseRed 1s ease-in-out 3",
      },
      keyframes: {
        pulseRed: {
          "0%, 100%": { backgroundColor: "transparent" },
          "50%": { backgroundColor: "rgba(255, 68, 68, 0.15)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
