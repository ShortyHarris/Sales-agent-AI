export const GOALS = [
  { value: "checkout", label: "Checkout", description: "Send buyers to pay online." },
  { value: "book_call", label: "Book a call", description: "Get a meeting on the calendar." },
  { value: "signup", label: "Sign up", description: "Get visitors to create an account." },
  { value: "callback", label: "Request a callback", description: "Collect details so you can call." },
] as const

export const CONTACT_CHANNELS = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "phone", label: "Phone" },
  { value: "email", label: "Email" },
] as const

export const goalLabel = (value: string) => GOALS.find((g) => g.value === value)?.label ?? value
