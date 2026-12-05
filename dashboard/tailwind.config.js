import animate from "tailwindcss-animate"

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['"Inter Variable"', "Inter", "system-ui", "sans-serif"] },
      colors: {
        ink: "#111318",
        muted: "#5f6672",
        surface: "#f1f2f4",
        line: "#e6e8eb",
        danger: "#b42318",
        warning: "#b54708",
        accent: { DEFAULT: "var(--accent)", fg: "var(--accent-fg)" },
      },
      borderColor: { DEFAULT: "#e6e8eb" },
      borderRadius: { xl: "12px", "2xl": "16px" },
    },
  },
  plugins: [animate],
}
