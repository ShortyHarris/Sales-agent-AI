import animate from "tailwindcss-animate"

/** @type {import('tailwindcss').Config} */
export default {
  future: { hoverOnlyWhenSupported: true },
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Geist Variable"', "system-ui", "sans-serif"],
        display: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"],
      },
      colors: {
        canvas: "#0b0c0f",
        panel: "#121419",
        surface: "#1c1f26",
        line: "#2a2e37",
        ink: "#eceef2",
        muted: "#9aa1ad",
        danger: "#f97066",
        warning: "#fdb022",
        accent: { DEFAULT: "var(--accent)", fg: "var(--accent-fg)" },
      },
      borderColor: { DEFAULT: "#2a2e37" },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.23, 1, 0.32, 1)",
        out: "cubic-bezier(0.23, 1, 0.32, 1)",
        drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
      borderRadius: { xl: "12px", "2xl": "16px" },
    },
  },
  plugins: [animate],
}
