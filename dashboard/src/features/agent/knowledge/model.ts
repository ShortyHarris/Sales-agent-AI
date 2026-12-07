import type { Tables } from "@/types/db"

export type Doc = Tables<"documents">
export type Gap = Tables<"kb_gaps">
export type ExamQuestion = Tables<"kb_exam_questions">
export type Product = Tables<"products">

/* ---------- status ---------- */

export type StatusKey = "queued" | "reading" | "learning" | "ready" | "attention"

export const STATUS: Record<StatusKey, { label: string }> = {
  queued: { label: "Queued" },
  reading: { label: "Reading" },
  learning: { label: "Learning" },
  ready: { label: "Ready" },
  attention: { label: "Needs attention" },
}

export function statusOf(doc: Pick<Doc, "status">): StatusKey {
  switch (doc.status) {
    case "reading":
      return "reading"
    case "learning":
      return "learning"
    case "indexed":
      return "ready"
    case "failed":
    case "awaiting_review":
      return "attention"
    default:
      return "queued"
  }
}

export const isBusy = (d: Doc) => ["pending", "reading", "learning"].includes(d.status)
export const needsAttention = (d: Doc) => d.status === "failed" || d.status === "awaiting_review"

export function statusHint(d: Doc): string | null {
  if (d.status === "awaiting_review") return "Pick which pages your agent should learn."
  if (d.status === "failed") return d.error || "Something went wrong. Try learning it again."
  return null
}

/* ---------- source types ---------- */

export const TYPE_LABEL: Record<string, string> = {
  file: "File",
  url: "Web page",
  crawl: "Website",
  sitemap: "Sitemap",
  text: "Text",
  qa: "Q&A",
  template: "Guided",
  csv: "CSV",
  inbox_reply: "Team reply",
  gap: "Answer",
}

/* ---------- topics ---------- */

export type TopicKey = string

export type Topic = { key: TopicKey; title: string; why: string }

export const BUSINESS_TOPICS: Topic[] = [
  { key: "about", title: "About the business", why: "Visitors want to know who you are before they trust you." },
  { key: "contact_hours", title: "Contact and opening hours", why: "Ready buyers ask how and when they can reach you." },
  { key: "policies", title: "Policies: refunds, guarantees, delivery", why: "Risk worries stop more sales than price does." },
  { key: "customer_stories", title: "Customer stories and results", why: "Proof from real customers makes the agent far more convincing." },
  { key: "competitors", title: "Competitors and how you compare", why: "Buyers compare. The agent should answer fairly and confidently." },
]

export const PRODUCT_TOPICS: Topic[] = [
  { key: "pricing", title: "Pricing and plans", why: "Visitors ask about price in most sales chats." },
  { key: "included", title: "What's included", why: "Clear scope avoids surprises and wasted questions." },
  { key: "audience", title: "Who it's for (and who it's not)", why: "Helps the agent recommend the right thing." },
  { key: "how_it_works", title: "How it works or how to get started", why: "Removes the fear of a hard first step." },
  { key: "faqs", title: "FAQs", why: "The questions you answer every week, answered once." },
  { key: "objections", title: "Objections and answers", why: "Lets the agent handle 'too expensive' or 'not sure' well." },
]

export const topicTitle = (key: string) => [...BUSINESS_TOPICS, ...PRODUCT_TOPICS].find((t) => t.key === key)?.title ?? key

/* ---------- guided templates ---------- */

export type TemplateField = { key: string; label: string; placeholder: string; long?: boolean }

export const TEMPLATES: Record<TopicKey, { heading: string; fields: TemplateField[] }> = {
  about: {
    heading: "About",
    fields: [
      { key: "what", label: "What does the business do?", placeholder: "We design and install rooftop solar for homes in Austin.", long: true },
      { key: "who", label: "Who do you serve?", placeholder: "Homeowners and small landlords." },
      { key: "story", label: "Your story or what makes you different", placeholder: "Founded in 2014 by two electricians. We never use subcontractors.", long: true },
    ],
  },
  contact_hours: {
    heading: "Contact and opening hours",
    fields: [
      { key: "hours", label: "Opening hours", placeholder: "Mon to Fri 9am to 6pm, Sat 10am to 2pm" },
      { key: "phone", label: "Phone or WhatsApp", placeholder: "+1 512 555 0100" },
      { key: "email", label: "Email", placeholder: "hello@example.com" },
      { key: "address", label: "Address or service area", placeholder: "12 Main St, Austin. We cover Travis County." },
    ],
  },
  policies: {
    heading: "Policies",
    fields: [
      { key: "refunds", label: "Refunds and cancellations", placeholder: "Full refund within 30 days, no questions asked.", long: true },
      { key: "guarantee", label: "Guarantees and warranty", placeholder: "25-year panel warranty, 10-year workmanship.", long: true },
      { key: "delivery", label: "Delivery or onboarding terms", placeholder: "Installation within 3 weeks of signing.", long: true },
    ],
  },
  customer_stories: {
    heading: "Customer stories and results",
    fields: [
      { key: "story1", label: "Customer story 1", placeholder: "The Rivera family cut their bill by 70% in the first year.", long: true },
      { key: "story2", label: "Customer story 2", placeholder: "A 12-unit building paid back its system in 4 years.", long: true },
      { key: "numbers", label: "Headline results", placeholder: "500+ installs, 4.9 stars from 320 reviews." },
    ],
  },
  competitors: {
    heading: "Competitors and how we compare",
    fields: [
      { key: "who", label: "Who do buyers compare you with?", placeholder: "SunNova, local installers, DIY kits." },
      { key: "better", label: "Where you are stronger", placeholder: "Longer warranty, in-house installers, no pushy sales.", long: true },
      { key: "honest", label: "Where they may be stronger (be honest)", placeholder: "Big national brands may be cheaper on very large systems.", long: true },
    ],
  },
  pricing: {
    heading: "Pricing",
    fields: [
      { key: "plans", label: "Plans and prices", placeholder: "Starter $49/mo, Pro $149/mo, Business $399/mo", long: true },
      { key: "billing", label: "Billing period", placeholder: "Monthly or yearly, yearly saves 20%." },
      { key: "included", label: "What each plan includes", placeholder: "Starter: 1 user. Pro: 5 users and reports.", long: true },
      { key: "discounts", label: "Discounts", placeholder: "Non-profits get 30% off." },
      { key: "trial", label: "Free trial", placeholder: "14 days, no card needed." },
      { key: "payment", label: "Payment methods", placeholder: "Card, bank transfer, financing." },
    ],
  },
  included: {
    heading: "What's included",
    fields: [
      { key: "includes", label: "What the customer gets", placeholder: "Design, permits, installation, monitoring app.", long: true },
      { key: "excludes", label: "What is not included", placeholder: "Roof repairs, battery storage (sold separately).", long: true },
      { key: "extras", label: "Optional extras", placeholder: "Battery, EV charger.", long: true },
    ],
  },
  audience: {
    heading: "Who it's for",
    fields: [
      { key: "ideal", label: "Best for", placeholder: "Homes with a south-facing roof and a bill over $120/mo.", long: true },
      { key: "notfor", label: "Not a good fit for", placeholder: "Heavily shaded roofs, renters.", long: true },
    ],
  },
  how_it_works: {
    heading: "How it works",
    fields: [
      { key: "steps", label: "Steps from first contact to done", placeholder: "1. Free survey. 2. Design and quote. 3. Install in one day.", long: true },
      { key: "time", label: "How long it takes", placeholder: "About 3 weeks from signing." },
      { key: "start", label: "How to get started", placeholder: "Book a free survey on our website.", long: true },
    ],
  },
  faqs: {
    heading: "FAQs",
    fields: [
      { key: "q1", label: "Question and answer 1", placeholder: "Do you offer financing? Yes, 0% for 12 months.", long: true },
      { key: "q2", label: "Question and answer 2", placeholder: "Is installation messy? No, it takes one day and we clean up.", long: true },
      { key: "q3", label: "Question and answer 3", placeholder: "What if I move? The system adds value and the warranty transfers.", long: true },
    ],
  },
  objections: {
    heading: "Objections and answers",
    fields: [
      { key: "o1", label: "Objection 1 and how to answer", placeholder: "'Too expensive': show the payback period and monthly savings.", long: true },
      { key: "o2", label: "Objection 2 and how to answer", placeholder: "'I need to think': offer a no-pressure written quote.", long: true },
      { key: "o3", label: "Objection 3 and how to answer", placeholder: "'Is it reliable?': 25-year warranty, 500+ installs.", long: true },
    ],
  },
}

/** Composes template answers into one clean document. Empty fields are left out. */
export function composeTemplate(topic: TopicKey, values: Record<string, string>, productName: string | null): { title: string; content: string } {
  const t = TEMPLATES[topic]
  const lines = t.fields
    .filter((f) => values[f.key]?.trim())
    .map((f) => `${f.label}\n${values[f.key].trim()}`)
  const scope = productName ?? "Business"
  const title = productName ? `${productName} ${t.heading.toLowerCase()}` : t.heading
  return { title, content: `# ${scope}: ${t.heading}\n\n${lines.join("\n\n")}` }
}

/* ---------- coverage ---------- */

type Scope = string | null // product id or null for whole business

const warnings = (d: Doc): string[] => {
  const q = d.quality as { warnings?: unknown } | null
  return Array.isArray(q?.warnings) ? (q.warnings as string[]) : []
}
export const docWarnings = warnings

const WEBSITE_TYPES = ["url", "crawl", "sitemap"]
export const isWebsite = (d: Doc) => WEBSITE_TYPES.includes(d.source_type)

// Business topics count wherever they were learned: a product's pages often say who the business is.
// A product's topics count from its own sources and from whole-business ones, which the agent also uses for it.
export function coveringDocs(docs: Doc[], scope: Scope, topic: TopicKey): Doc[] {
  return docs.filter((d) => {
    if (d.status !== "indexed") return false
    if (scope !== null && d.product_id !== scope && d.product_id !== null) return false
    if (d.topics.includes(topic)) return true
    return scope === null && topic === "about" && isWebsite(d) && !d.parent_id
  })
}

/** What the product's own fields already answer. Filled on the product form, or read from its page. */
function productFieldState(product: Product | undefined, topic: TopicKey): TopicState {
  if (!product) return "none"
  const faqs = Array.isArray(product.faqs) ? product.faqs.length : 0
  switch (topic) {
    case "pricing":
      return product.price_text?.trim() ? "done" : "none"
    case "audience":
      return product.audience?.trim() ? "done" : "none"
    case "faqs":
      return faqs >= 3 ? "done" : faqs > 0 ? "partial" : "none"
    case "included":
      return (product.description?.trim().length ?? 0) >= 120 ? "done" : product.description?.trim() ? "partial" : "none"
    default:
      return "none"
  }
}

export type TopicState = "done" | "partial" | "none"

export function topicState(docs: Doc[], scope: Scope, topic: TopicKey, product?: Product): TopicState {
  const covering = coveringDocs(docs, scope, topic)
  const fromDocs: TopicState = covering.length === 0 ? "none" : covering.every((d) => warnings(d).includes("too_short")) ? "partial" : "done"
  const fromFields = productFieldState(product, topic)
  return fromDocs === "done" || fromFields === "done" ? "done" : fromDocs === "partial" || fromFields === "partial" ? "partial" : "none"
}

export type Coverage = { done: number; total: number }

export function scopeCoverage(docs: Doc[], scope: Scope, product?: Product): Coverage {
  const topics = scope === null ? BUSINESS_TOPICS : PRODUCT_TOPICS
  let done = 0
  for (const t of topics) {
    const s = topicState(docs, scope, t.key, product)
    if (s === "done") done += 1
    else if (s === "partial") done += 0.5
  }
  return { done, total: topics.length }
}

/* ---------- readiness ---------- */

export type Level = { label: string; min: number }
export const LEVELS: Level[] = [
  { label: "Getting started", min: 0 },
  { label: "Ready to go live", min: 40 },
  { label: "Sales expert", min: 80 },
]
export const levelOf = (score: number) => [...LEVELS].reverse().find((l) => score >= l.min) ?? LEVELS[0]

export type Readiness = {
  score: number
  level: Level
  checklist: Coverage
  health: number
  suggestionsOpen: number
  examScore: number | null
  next: NextStep
}

export type NextStep = {
  label: string
  action: "review_pages" | "review" | "website" | "topic" | "suggestion" | "exam_add" | "exam_run"
  topic?: TopicKey
  docId?: string
  productId?: string | null
}

export function computeReadiness(docs: Doc[], products: Product[], gaps: Gap[], exam: ExamQuestion[]): Readiness {
  const active = products.filter((p) => p.active)
  const roots = docs.filter((d) => !d.parent_id)

  const scopes: Scope[] = [null, ...active.map((p) => p.id)]
  const checklist = scopes.map((s) => scopeCoverage(docs, s, active.find((p) => p.id === s))).reduce((a, c) => ({ done: a.done + c.done, total: a.total + c.total }), { done: 0, total: 0 })
  const checklistRatio = checklist.total ? checklist.done / checklist.total : 0

  const failed = roots.filter((d) => d.status === "failed").length
  const health = roots.length ? 1 - failed / roots.length : 1

  const suggestionsOpen = gaps.filter((g) => g.status === "open").length
  const suggestionRatio = 1 - Math.min(suggestionsOpen, 10) / 10

  const graded = exam.filter((q) => q.last_result)
  const examScore = graded.length ? graded.filter((q) => q.last_result === "pass").length / graded.length : null
  const examRatio = examScore ?? 0.5

  // With no sources at all there is nothing to be healthy or answered, so only the checklist counts.
  const score = Math.round(50 * checklistRatio + (roots.length ? 20 * health + 15 * suggestionRatio + 15 * examRatio : 0))
  return { score, level: levelOf(score), checklist, health, suggestionsOpen, examScore, next: nextBestStep(docs, active, gaps, exam, failed) }
}

function nextBestStep(docs: Doc[], active: Product[], gaps: Gap[], exam: ExamQuestion[], failed: number): NextStep {
  const waiting = docs.find((d) => !d.parent_id && d.status === "awaiting_review")
  if (waiting) return { action: "review_pages", docId: waiting.id, label: `Choose the pages to learn from ${waiting.title}` }
  const attention = docs.filter((d) => !d.parent_id && needsAttention(d)).length
  if (failed || attention) return { action: "review", label: `Fix ${failed || attention} source${(failed || attention) > 1 ? "s" : ""} that need${(failed || attention) > 1 ? "" : "s"} attention` }
  if (!docs.some((d) => isWebsite(d) && !d.parent_id)) return { action: "website", label: "Import your website" }
  const missing = (scope: Scope, key: TopicKey) => topicState(docs, scope, key, active.find((p) => p.id === scope)) === "none"
  const first = active[0]
  if (first && missing(first.id, "pricing")) return { action: "topic", topic: "pricing", productId: first.id, label: `Add pricing for ${first.name}` }
  for (const key of ["policies", "contact_hours", "customer_stories", "competitors"]) {
    if (missing(null, key)) return { action: "topic", topic: key, productId: null, label: `Add ${topicTitle(key).toLowerCase()}` }
  }
  for (const key of ["included", "audience", "faqs", "objections", "how_it_works"]) {
    for (const p of active) {
      if (missing(p.id, key)) return { action: "topic", topic: key, productId: p.id, label: `Add ${topicTitle(key).toLowerCase()} for ${p.name}` }
    }
  }
  if (gaps.some((g) => g.status === "open")) return { action: "suggestion", label: "Answer the most asked question" }
  if (exam.length === 0) return { action: "exam_add", label: "Add 3 exam questions" }
  return { action: "exam_run", label: "Run the exam" }
}

/** Plain-language sentence about the next gain. */
export function nextGainSentence(r: Readiness): string {
  const upcoming = LEVELS.find((l) => l.min > r.score)
  if (r.next.action === "review_pages") return "Your website's pages are ready. Pick the ones your agent should learn."
  if (!upcoming) return r.next.action === "exam_run" ? "Run the exam to keep your agent sharp." : "Your agent is well trained. Keep answering new questions."
  return `${r.next.label} to move toward ${upcoming.label}.`
}
