import { LazyMotion, MotionConfig, domAnimation } from "framer-motion"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { CtaPhoto, Faq, type FaqItem, PublicFooter, PublicNav } from "./PublicParts"
import { ANCHOR, CONTAINER, CTA_BTN, CTA_LABEL, CTA_PATH, H2, LEAD, SECTION_Y } from "./marketing"
import { brand } from "@/config/brand"
import { HowItWorks } from "./HowItWorks"
import { Enter, Reveal } from "./motion"
import "./home.css"

// The public home page. Layout, type and photography come from the editorial landing redesign;
// the words cover both sides of the agent: outbound email and the inbound website chat.

const IMG = "/images/landing"

/* Hero slides: the kinds of local businesses the agent works for. */
const SLIDES = [
  { src: `${IMG}/hero-shops.webp`, pos: "70% 30%" },
  { src: `${IMG}/hero-laundromat.webp`, pos: "60% 35%" },
  { src: `${IMG}/hero-snow-clearing.webp`, pos: "50% 55%" },
  { src: `${IMG}/hero-bike-shop.webp`, pos: "50% 40%" },
]
const SLIDE_MS = 4500

export function HomePage() {
  useEffect(() => {
    const previous = document.title
    document.title = `${brand.name} - AI sales agent for outbound and inbound`
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className="home-editorial flex min-h-screen flex-col bg-white font-inter text-ink-strong antialiased">
          <PublicNav overlay />
          <main>
            <Hero />
            <HowItWorks />
            <HotLeadExample />
            <Features />
            <HomeFaq />
            <CtaPhoto />
          </main>
          <PublicFooter />
        </div>
      </MotionConfig>
    </LazyMotion>
  )
}

// ── Hero ─────────────────────────────────────────────────────────────────────

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    if (!mq) return
    const fn = () => setReduce(mq.matches)
    mq.addEventListener("change", fn)
    return () => mq.removeEventListener("change", fn)
  }, [])
  return reduce
}

function Hero() {
  const reduce = usePrefersReducedMotion()
  const [i, setI] = useState(0)
  // Only the first photo loads with the page; the others join once it is up.
  const [loadRest, setLoadRest] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => setLoadRest(true), 1500)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (reduce || !loadRest) return
    const t = window.setInterval(() => setI((n) => (n + 1) % SLIDES.length), SLIDE_MS)
    return () => window.clearInterval(t)
  }, [reduce, loadRest])

  return (
    <section className="relative flex min-h-[min(100svh,1080px)] flex-col bg-night">
      {SLIDES.map((s, k) =>
        k === 0 || loadRest ? (
          <img
            key={s.src}
            src={s.src}
            alt=""
            aria-hidden
            {...(k === 0 ? { fetchpriority: "high" } : null)}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out"
            style={{ objectPosition: s.pos, opacity: k === i ? 1 : 0 }}
          />
        ) : null,
      )}
      {/* Darker on the left (desktop) and at the bottom, so white text always reads. */}
      <div className="hero-shade absolute inset-0" aria-hidden />

      <div className={`${CONTAINER} relative flex flex-1 items-end pb-8 pt-[92px] text-white lg:pb-14`}>
        <div className="min-w-0 flex-1">
          <Enter>
            <h1 className="m-0 font-heading font-normal leading-[1.1] tracking-[-0.05em]" style={{ fontSize: "clamp(34px, min(9vw, 4vw + 16px, 9.5svh), 68px)" }}>
              Find new customers.
              <br />
              <span className="text-brand-soft">Answer every visitor.</span>
            </h1>
          </Enter>
          <Enter delay={0.07}>
            <p className="m-0 mt-5 max-w-[500px] text-[16px] leading-[1.55] text-white/90 lg:text-[18px]">
              Meet {brand.name}, your AI sales agent for outbound and inbound. It emails businesses that fit you, chats with people on your website and sends you the ones ready to talk.
            </p>
          </Enter>
          <Enter delay={0.12}>
            <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
              <Link to={CTA_PATH} className={`${CTA_BTN} h-[52px] px-8 text-[16px]`}>
                {CTA_LABEL}
              </Link>
              <a
                href="#how"
                className="self-center border-0 border-b border-solid border-white/60 pb-[3px] text-[16px] font-medium text-white no-underline transition-colors hover:border-white sm:self-auto"
              >
                See how it works
              </a>
            </div>
          </Enter>
        </div>
      </div>
    </section>
  )
}

// ── What a hot lead looks like ───────────────────────────────────────────────
// Clearly marked as an example: this is not a customer quote.

function HotLeadExample() {
  return (
    <section className={`${SECTION_Y} bg-mist`}>
      <div className={`${CONTAINER} grid items-center gap-10 lg:grid-cols-2 lg:gap-16`}>
        <Reveal className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-mist lg:aspect-square">
          <img
            src={`${IMG}/hot-lead.webp`}
            alt="A business owner reading a message on their phone"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: "50% 55%" }}
          />
        </Reveal>
        <Reveal delay={0.07}>
          <div className="mb-4 text-[13px] font-semibold tracking-[0.12em] text-brand">WHAT A HOT LEAD LOOKS LIKE</div>
          <h2 className={H2}>Someone who is ready to talk.</h2>
          <p className={`${LEAD} max-w-[520px] text-ink-muted`}>
            Maybe they replied to your email, maybe they started a chat on your site. Either way they fit who you serve and they are asking about
            price, timing or a call. You get what they said and a suggested next step, so your time goes to people who want to buy.
          </p>
          <figure className="m-0 mt-8 max-w-[520px] border-0 border-t border-solid border-hairline pt-6">
            <blockquote className="m-0 font-heading text-[19px] font-normal leading-[1.5] tracking-[-0.035em] lg:text-[21px]">
              “We need this for both offices. Can someone call me Thursday about pricing?”
            </blockquote>
            <figcaption className="mt-3 text-[14px] text-ink-muted">Office manager, replying to an outreach email · example</figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  )
}

// ── Features ─────────────────────────────────────────────────────────────────
// One dark band, split by direction.

const FEATURES = [
  {
    group: "Outbound",
    summary: "Goes and finds them",
    items: [
      {
        title: "Finds businesses that fit",
        body: "Choose the kind of business and the area you want. It builds the list of who to contact.",
      },
      {
        title: "Writes to each one personally",
        body: "It reads up on a business before writing to it, and you approve the email before it goes out.",
      },
      {
        title: "Follows up and reads replies",
        body: "Sends follow-ups, sorts the replies, respects unsubscribes and alerts you when someone is interested.",
      },
    ],
  },
  {
    group: "Inbound",
    summary: "Catches the ones who visit",
    items: [
      {
        title: "Answers from your knowledge",
        body: "Learns from your website, documents and the answers you write. When two sources disagree, it asks you which is right.",
      },
      {
        title: "Qualifies like your best rep",
        body: "Uses your rules on who you serve and who you turn away. One question at a time, never a form.",
      },
      {
        title: "Sells, then hands off",
        body: "Shows the right product with its price in the chat. When a visitor wants a person, it takes their details for your team.",
      },
    ],
  },
]

function Features() {
  return (
    <section id="features" className={`${ANCHOR} ${SECTION_Y} bg-navy text-white`}>
      <div className={CONTAINER}>
        <Reveal>
          <h2 className={H2}>
            Outbound finds them.
            <br />
            <span className="text-brand-soft">Inbound catches them.</span>
          </h2>
          <p className={`${LEAD} max-w-[520px] text-white/75`}>Use one or both. You stay in control of what it says and who it sends you.</p>
        </Reveal>

        {FEATURES.map((g) => (
          <Reveal key={g.group} className="mt-10 lg:mt-12">
            <div className="mb-5 flex flex-wrap items-baseline gap-x-3 text-[14px]">
              <span className="font-semibold uppercase tracking-[0.12em] text-brand-soft">{g.group}</span>
              <span className="text-white/65">{g.summary}</span>
            </div>
            <ul className="m-0 grid list-none grid-cols-1 gap-x-10 p-0 md:grid-cols-3">
              {g.items.map((f) => (
                <li key={f.title} className="border-0 border-t border-solid border-white/20 py-6">
                  <h3 className="m-0 font-heading text-[19px] font-normal leading-[1.35] tracking-[-0.035em]">{f.title}</h3>
                  <p className="m-0 mt-2.5 text-[15px] leading-[1.6] text-white/75">{f.body}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
        <Link to={CTA_PATH} className={`${CTA_BTN} mt-6 h-[52px] w-full px-8 text-[16px] sm:w-auto`}>
          {CTA_LABEL}
        </Link>
      </div>
    </section>
  )
}

// ── FAQ ──────────────────────────────────────────────────────────────────────
// Answers the worries people have before they let an AI speak for their business.

const FAQS: FaqItem[] = [
  {
    q: "Is it for inbound or outbound?",
    a: "Both. Outbound finds businesses that match who you want, writes to them by email and follows up. Inbound is a chat on your website that answers and qualifies visitors. Use either one or run them together.",
  },
  {
    q: "Will it send emails without asking me?",
    a: "You see and approve emails before they go out. Every email can be unsubscribed from.",
  },
  {
    q: "Will it make things up?",
    a: "It answers only from what you teach it. When something is not covered, it says so honestly and offers to have your team get in touch. Your own written answers always win over text pulled from your website, and when two sources disagree you are asked to choose.",
  },
  {
    q: "How do I add the chat to my website?",
    a: "Paste one line of code before the closing body tag. It works on any site, including WordPress, Shopify, Webflow and custom builds. You can hide it on pages where you do not want it.",
  },
  {
    q: "What can it learn from?",
    a: "Single pages, your whole site or a sitemap, PDF and Word files, plain text, question and answer lists and anything you type in. Website pages are read again every week so it stays up to date.",
  },
  {
    q: "How does it decide who is a hot lead?",
    a: "On your website, you describe your lead types: who they are, what makes a good one and who is not a fit. Each chat gets a fit score and an interest score, and hot means both are high. By email, each reply is read to see whether the person is interested.",
  },
  {
    q: "Will it be pushy?",
    a: "No. In a chat it helps first, asks at most one question at a time and never hides a price to force a sign-up. When a visitor is ready, it makes the next step easy: your pricing page, a booking link or a call from your team.",
  },
  {
    q: "What happens to website chats?",
    a: "Every chat lands in your inbox with the visitor's details, the score and a summary. Nothing is sent to a visitor's email or phone without them choosing to share it.",
  },
]

function HomeFaq() {
  return (
    <section id="faq" className={`${ANCHOR} ${SECTION_Y}`}>
      <div className={`${CONTAINER} grid items-start gap-8 lg:grid-cols-[2fr_3fr] lg:gap-16`}>
        <h2 className={`${H2} lg:sticky lg:top-[104px]`}>Questions, answered</h2>
        <Faq items={FAQS} />
      </div>
    </section>
  )
}
