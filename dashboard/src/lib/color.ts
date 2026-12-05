export const FALLBACK_ACCENT = "#111318"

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
    foreground: lum > 0.4 ? FALLBACK_ACCENT : "#ffffff",
    // Lines and bars on white need 3:1 contrast; very light accents fall back to ink.
    mark: 1.05 / (lum + 0.05) >= 3 ? accent : FALLBACK_ACCENT,
  }
}

export function applyAccent(color: string | null | undefined) {
  const { accent, foreground, mark } = accentColors(color)
  const root = document.documentElement.style
  root.setProperty("--accent", accent)
  root.setProperty("--accent-fg", foreground)
  root.setProperty("--accent-mark", mark)
}
