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
        background: "#F7F8FA",
        surface: "#FFFFFF",
        surfaceHover: "#F9FAFB",
        border: "#E5E7EB",
        primary: {
          DEFAULT: "#10B981",
          hover: "#059669",
          light: "#059669",
        },
        accent: "#10B981",
        warning: "#D97706",
        danger: "#DC2626",
      },
    },
  },
  plugins: [],
};
