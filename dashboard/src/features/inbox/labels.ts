const STATUS: Record<string, string> = { open: "Open", paused: "Paused", escalated: "Needs human", closed: "Closed" }
const CHANNEL: Record<string, string> = { chat_widget: "Website chat", email: "Email", other: "Other" }
const APPROVAL: Record<string, string> = { pending: "Pending", approved: "Done", rejected: "Rejected" }

export const statusLabel = (status: string) => STATUS[status] ?? status
export const statusTone = (status: string) => (status === "open" ? "success" : status === "escalated" || status === "paused" ? "warning" : "default")
export const followUpTone = (status: string) => (status === "approved" ? "success" : status === "pending" ? "warning" : status === "rejected" ? "danger" : "default")
export const channelLabel = (channel: string) => CHANNEL[channel] ?? channel
export const followUpLabel = (status: string) => APPROVAL[status] ?? status
