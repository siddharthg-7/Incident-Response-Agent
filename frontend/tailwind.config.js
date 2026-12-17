/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        background: "#F7F7F5",
        surface: "#FFFFFF",
        surfaceSubtle: "#EFEFEA",
        surfaceHover: "#F3F3EE",
        border: "#E5E5E0",
        ink: {
          DEFAULT: "#141413",
          muted: "#666662",
        },
        primary: {
          DEFAULT: "#141413",
          hover: "#2B2B29",
          light: "#40403D",
        },
        accent: "#16A34A",
        warning: "#D97706",
        danger: "#D9381E",
        memory: "#6D28D9",
      },
    },
  },
  plugins: [],
};
