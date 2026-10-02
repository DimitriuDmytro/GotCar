import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        godcar: {
          midnight: "#080D18", // Dark theme background, header, footer, admin
          graphite: "#151E2E", // Dark cards, modals, dropdowns
          surface: "#1E2A3F",  // Hover states, subtle borders
          blue: {
            DEFAULT: "#246BFD", // Electric Blue accent
            hover: "#1D58D8",
            light: "#EAF2FF",
          },
          ice: "#EAF0F8",      // Catalog light background
          steel: "#8491A5",    // Secondary text, metadata
          darkText: "#0F172A",
          muted: "#64748B",
          border: "#E2E8F0",
          card: "#FFFFFF",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        premium: "0 10px 30px -10px rgba(8, 13, 24, 0.08)",
        "premium-hover": "0 20px 40px -15px rgba(36, 107, 253, 0.15)",
        dark: "0 10px 30px -10px rgba(0, 0, 0, 0.5)",
      },
    },
  },
  plugins: [],
};
export default config;
