import animate from "tailwindcss-animate"

/** @type {import('tailwindcss').Config} */
export default {
  future: { hoverOnlyWhenSupported: true },
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
        display: ["Poppins", "Inter", "system-ui", "sans-serif"],
        // Public home page: Poppins headings over Inter.
        heading: ["Poppins", "Inter", "system-ui", "sans-serif"],
        inter: ["Inter", "system-ui", "-apple-system", '"Segoe UI"', "sans-serif"],
      },
      colors: {
        // Dashboard surfaces, in the same family as the public page.
        canvas: "#f9fafb",
        panel: "#ffffff",
        surface: "#f5f6f8",
        line: "#e5e7eb",
        ink: "#1f1f1f",
        muted: "#525a69",
        "ink-soft": "#383f4d",
        danger: "#b42318",
        warning: "#935300",
        accent: { DEFAULT: "var(--accent)", fg: "var(--accent-fg)" },
        // Public home page palette, after Coursera's: one blue, deep navy, cool greys.
        brand: { DEFAULT: "#0056d2", deep: "#00419e", soft: "#a8caff" },
        "ink-strong": "#1f1f1f",
        "ink-muted": "#525a69",
        hairline: "#e5e7eb",
        night: "#001233",
        navy: "#00255d",
        sky: "#e3eeff",
        mist: "#f2f5fa",
      },
      borderColor: { DEFAULT: "#e5e7eb" },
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
