type Details = { preferred?: string | null; email?: string | null; phone?: string | null }

/** The one-tap way to reach a lead, following what they asked for. The values come from visitors, so they are cleaned. */
export function contactAction({ preferred, email, phone }: Details) {
  const number = phone?.replace(/[^\d+]/g, "")
  // WhatsApp links need the country code, which only a number written with + is sure to have.
  if (preferred === "whatsapp" && number?.startsWith("+")) return { kind: "whatsapp" as const, label: "WhatsApp", href: `https://wa.me/${number.replace(/\D/g, "")}` }
  const call = number ? { kind: "call" as const, label: "Call", href: `tel:${number}` } : null
  const mail = email ? { kind: "email" as const, label: "Email", href: `mailto:${encodeURIComponent(email).replace("%40", "@")}` } : null
  return preferred === "call" || preferred === "whatsapp" ? (call ?? mail) : (mail ?? call)
}
