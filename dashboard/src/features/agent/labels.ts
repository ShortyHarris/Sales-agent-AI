export const GOALS = [
  { value: "checkout", label: "Checkout" },
  { value: "book_call", label: "Book a call" },
  { value: "signup", label: "Sign up" },
  { value: "callback", label: "Request a callback" },
] as const

export const CONTACT_CHANNELS = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "phone", label: "Phone" },
  { value: "email", label: "Email" },
] as const

export const goalLabel = (value: string) => GOALS.find((g) => g.value === value)?.label ?? value
