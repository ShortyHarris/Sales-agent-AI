const STATUS: Record<string, string> = { open: "Open", paused: "Paused", escalated: "Needs human", closed: "Closed" }
const CHANNEL: Record<string, string> = { chat_widget: "Website chat", email: "Email", other: "Other" }
const APPROVAL: Record<string, string> = { pending: "Pending", approved: "Done", rejected: "Rejected" }

export const statusLabel = (status: string) => STATUS[status] ?? status
export const channelLabel = (channel: string) => CHANNEL[channel] ?? channel
export const followUpLabel = (status: string) => APPROVAL[status] ?? status
