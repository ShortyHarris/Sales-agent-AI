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
        // Public home page: serif display over Inter, as in the editorial redesign.
        serif: ["Fraunces", "Georgia", '"Times New Roman"', "serif"],
        inter: ["Inter", "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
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
        // Public home page palette (light, one purple for calls to action).
        brand: { DEFAULT: "#7412ef", deep: "#5b0fc2" },
        "ink-strong": "#111111",
        "ink-muted": "#4a4a4a",
        hairline: "#d9d9d9",
        night: "#0e0b09",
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
