import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Hawaiian cultural palette
        kai: {
          // Kai = ocean
          50: "#f0f7ff",
          100: "#e0effe",
          200: "#b9dffd",
          300: "#7cc4fb",
          400: "#36a4f6",
          500: "#0c87e8",
          600: "#0069c6",
          700: "#0154a1",
          800: "#054885",
          900: "#0a3c6e",
          950: "#07253f",
        },
        aina: {
          // ʻĀina = land
          50: "#f4f9f0",
          100: "#e6f2de",
          200: "#cee5bf",
          300: "#aed196",
          400: "#88b969",
          500: "#699d49",
          600: "#527c37",
          700: "#41612d",
          800: "#364e27",
          900: "#2e4223",
          950: "#152310",
        },
        lehua: {
          // Lehua blossom red
          50: "#fff1f2",
          100: "#ffe1e3",
          200: "#ffc7cb",
          300: "#ff9ea6",
          400: "#ff6473",
          500: "#ff3045",
          600: "#ed1128",
          700: "#c80a1f",
          800: "#a50c1e",
          900: "#891020",
          950: "#4b030d",
        },
        poni: {
          // Poni = purple
          50: "#f7f3ff",
          100: "#ede9fe",
          200: "#ddd6fe",
          300: "#c4b5fd",
          400: "#a78bfa",
          500: "#8b5cf6",
          600: "#7c3aed",
          700: "#6d28d9",
          800: "#5b21b6",
          900: "#4c1d95",
          950: "#2e1065",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
