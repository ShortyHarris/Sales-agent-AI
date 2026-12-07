export const FALLBACK_ACCENT = "#111318"
const THEME_INK = "#eceef2"
const PANEL = "#121419"

export function isHexColor(value: string) {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)
}

export function toSixDigitHex(value: string) {
  if (!isHexColor(value)) return FALLBACK_ACCENT
  return value.length === 4 ? "#" + [...value.slice(1)].map((c) => c + c).join("") : value.toLowerCase()
}

function luminance(hex: string) {
  const full = toSixDigitHex(hex)
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function accentColors(color: string | null | undefined) {
  const accent = color && isHexColor(color) ? color : FALLBACK_ACCENT
  const lum = luminance(accent)
  return {
    accent,
    // Same rule as the live widget: pick whichever of dark or white text has more contrast.
    foreground: (lum + 0.05) ** 2 <= 0.0599 ? "#ffffff" : FALLBACK_ACCENT,
    // Near-white colors vanish on a white panel, so the preview and widget add a thin edge.
    needsEdge: lum > 0.5,
  }
}

export function applyAccent(color: string | null | undefined) {
  // Buttons and chart marks need 3:1 against the dark panels; darker accents fall back to light ink.
  const visible = color && isHexColor(color) && (luminance(color) + 0.05) / (luminance(PANEL) + 0.05) >= 3
  const { accent, foreground } = accentColors(visible ? color : THEME_INK)
  const root = document.documentElement.style
  root.setProperty("--accent", accent)
  root.setProperty("--accent-fg", foreground)
  root.setProperty("--accent-mark", accent)
}
