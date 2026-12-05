export function normalizePath(raw: string) {
  if (/\s/.test(raw) || raw.includes("://")) return null
  return raw.startsWith("/") || raw.startsWith("*") ? raw : `/${raw}`
}

export function normalizeDomain(raw: string) {
  const host = raw.toLowerCase().replace(/^https?:\/\//, "").split("/")[0] ?? ""
  return /^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)*(:\d+)?$/.test(host) ? host : null
}
