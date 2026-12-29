import type { Config } from "tailwindcss";
import { colors } from "./src/styles/tokens";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Every colour comes from src/styles/tokens.ts; see docs/design-system.md.
      colors,
      fontFamily: {
        sans: ["var(--font-poppins)", "sans-serif"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
      },
      letterSpacing: {
        tightest: "-0.175em",
        tighter: "-0.125em",
        tight: "-0.05em",
      },
    },
  },
  plugins: [],
};

export default config;
