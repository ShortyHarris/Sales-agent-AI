export function normalizePath(raw: string) {
  if (/\s/.test(raw)) return null
  // A pasted full address means the page, so keep just its path.
  const path = raw.includes("://") ? raw.replace(/^[a-z]+:\/\/[^/]*/i, "").split(/[?#]/)[0] || "/" : raw
  return path.startsWith("/") || path.startsWith("*") ? path : `/${path}`
}

export function normalizeDomain(raw: string) {
  const host = raw.toLowerCase().replace(/^https?:\/\//, "").split("/")[0] ?? ""
  return /^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)*(:\d+)?$/.test(host) ? host : null
}
