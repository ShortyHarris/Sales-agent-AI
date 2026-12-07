import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { CtaPhoto, Faq, type FaqItem, PublicFooter, PublicNav } from "./PublicParts"
import { CTA_BTN, CTA_LABEL, CTA_PATH } from "./marketing"
import { brand } from "@/config/brand"
import "./home.css"

// The public home page. Layout, type and photography come from the editorial landing redesign;
// the words and the features section are written for the sales agent.

const IMG = "/images/landing"

/* Hero slides: the kinds of local businesses whose websites the agent works on. */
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
    document.title = `${brand.name} - The sales agent on your website`
    return () => {
      document.title = previous
    }
  }, [])

  return (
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
    <section className="relative flex min-h-[760px] flex-col bg-night lg:min-h-[940px]">
      {SLIDES.map((s, k) =>
        k === 0 || loadRest ? (
          <img
            key={s.src}
            src={s.src}
            alt=""
            aria-hidden
            fetchPriority={k === 0 ? "high" : undefined}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-[1200ms] ease-in-out"
            style={{ objectPosition: s.pos, opacity: k === i ? 1 : 0 }}
          />
        ) : null,
      )}
      {/* Darker on the left (desktop) and at the bottom, so white text always reads. */}
      <div className="hero-shade absolute inset-0" aria-hidden />

      <div className="relative flex flex-1 flex-wrap items-end justify-between gap-10 px-5 pb-7 pt-[96px] text-white lg:px-12 lg:pb-[72px]">
        <div className="min-w-0 flex-[1_1_620px]">
          <h1 className="m-0 font-serif font-normal leading-[0.98] tracking-[-0.03em]" style={{ fontSize: "clamp(52px, 7.8vw, 112px)" }}>
            Every visitor answered.
            <br />
            <i>Talk to hot leads.</i>
          </h1>
          <p className="m-0 mt-5 max-w-[540px] text-[17px] leading-[1.5] text-white/90 lg:mt-7 lg:text-[21px]">
            A sales agent on your website that answers questions from your own knowledge, finds out who is ready to buy and sends them to you.
          </p>
          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6 lg:mt-9">
            <Link to={CTA_PATH} className={`${CTA_BTN} h-14 px-8 text-[17px] lg:h-[60px] lg:px-[34px]`}>
              {CTA_LABEL}
            </Link>
            <a
              href="#how"
              className="self-center border-0 border-b border-solid border-white/60 pb-[3px] text-[17px] font-medium text-white no-underline hover:border-white sm:self-auto"
            >
              See how it works
            </a>
          </div>
        </div>

        <figure className="m-0 hidden flex-[0_1_340px] rounded-[20px] border border-solid border-white/30 bg-white/15 px-6 py-[22px] backdrop-blur-[18px] lg:block">
          <div className="text-[12px] font-semibold tracking-[0.12em] text-[#9bf0bf]">
            <span aria-hidden>● </span>NEW HOT LEAD · EXAMPLE
          </div>
          <div className="mt-2.5 font-serif text-[24px]">Office manager, two locations</div>
          <blockquote className="m-0 mt-2.5 text-[15px] leading-[1.5] text-white/90">
            “We need this for both offices. Can someone call me Thursday about pricing?”
          </blockquote>
          <div className="mt-3 text-[13px] text-white/70">Fit 85 · Interest 90 · asked on your pricing page</div>
        </figure>
      </div>
    </section>
  )
}

// ── How it works ─────────────────────────────────────────────────────────────

const STEPS = [
  {
    n: "01",
    numColor: "#f4c9a4",
    title: "Add it to your website",
    body: "Paste one line on your site and point it at your pages and documents. It learns your products, prices and policies.",
    img: `${IMG}/step-1.webp`,
    pos: "50% 0",
    bg: "#ffffff",
    shade: "linear-gradient(180deg,rgba(0,0,0,0) 38%,rgba(0,0,0,.72) 60%,rgba(0,0,0,.94) 100%)",
    bordered: true,
  },
  {
    n: "02",
    numColor: "#cdbfff",
    title: "It talks to every visitor",
    body: "Day or night, it answers from what you taught it, asks a few questions to understand what they need and never makes up a price.",
    img: null,
    pos: "50% 50%",
    bg: "#e8575a",
    shade: "linear-gradient(180deg,rgba(0,0,0,0) 35%,rgba(0,0,0,.55) 62%,rgba(0,0,0,.92) 100%)",
  },
  {
    n: "03",
    numColor: "#a9ebcb",
    title: "You get hot leads",
    body: "Every chat is scored for fit and interest. The ready ones reach you with their details, what they asked and what to do next.",
    img: `${IMG}/step-3.webp`,
    pos: "50% 0",
    bg: "#14210f",
    shade: "linear-gradient(180deg,rgba(0,0,0,0) 22%,rgba(0,0,0,.72) 52%,rgba(0,0,0,.95) 100%)",
  },
]

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 px-5 pb-8 pt-[72px] lg:px-12 lg:pb-10 lg:pt-28">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 lg:mb-12">
        <h2 className="m-0 font-serif font-normal leading-none tracking-[-0.03em]" style={{ fontSize: "clamp(46px, 5vw, 72px)" }}>
          How it works
        </h2>
        <p className="m-0 max-w-[340px] text-[17px] leading-[1.5] text-ink-muted lg:text-[19px]">You teach it once. It works every visitor.</p>
      </div>
      <ol className="m-0 grid list-none grid-cols-1 gap-3.5 p-0 md:grid-cols-3 lg:gap-5">
        {STEPS.map((s) => (
          <li
            key={s.n}
            className={`relative h-[540px] overflow-hidden rounded-3xl lg:h-[620px] lg:rounded-[28px] ${s.bordered ? "border border-solid border-hairline" : ""}`}
            style={{ background: s.bg }}
          >
            {s.img ? (
              <img src={s.img} alt="" aria-hidden loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: s.pos }} />
            ) : (
              <ChatMock />
            )}
            <div className="absolute inset-0" style={{ background: s.shade }} aria-hidden />
            <div className="absolute inset-x-[22px] bottom-[22px] text-white lg:inset-x-7 lg:bottom-7">
              <div className="text-[13px] font-semibold tracking-[0.12em] lg:text-[14px]" style={{ color: s.numColor }}>
                {s.n}
              </div>
              <h3 className="m-0 mt-1.5 font-serif text-[30px] font-normal leading-[1.1] lg:mt-2 lg:text-[34px]">{s.title}</h3>
              <p className="m-0 mt-2.5 text-[15px] leading-[1.5] text-white/85 lg:mt-3 lg:text-[16px]">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* Step 02: a small chat window in place of a photo, so the card shows the product itself. */
function ChatMock() {
  const bubble = "max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-[1.45]"
  return (
    <div aria-hidden className="absolute inset-x-5 top-6 rounded-[22px] bg-white p-4 shadow-[0_24px_60px_rgba(0,0,0,0.25)] lg:inset-x-7 lg:top-8">
      <div className="mb-3 flex items-center gap-2 border-0 border-b border-solid border-[#eee] pb-3">
        <span className="size-2 rounded-full bg-[#22c55e]" />
        <span className="text-[13px] font-semibold text-ink-strong">Sales assistant</span>
        <span className="ml-auto text-[12px] text-ink-muted">on /pricing</span>
      </div>
      <div className="flex flex-col gap-2">
        <div className={`${bubble} self-start bg-[#f1f2f4] text-ink-strong`}>Hi! Comparing plans? I can help you pick the right one.</div>
        <div className={`${bubble} self-end bg-brand text-white`}>We have two offices and about 40 staff. Which plan fits?</div>
        <div className={`${bubble} self-start bg-[#f1f2f4] text-ink-strong`}>The Team plan covers up to 50 people for $149 a month. Want someone to call you about both offices?</div>
      </div>
    </div>
  )
}

// ── What a hot lead looks like ───────────────────────────────────────────────
// Clearly marked as an example: this is not a customer quote.

function HotLeadExample() {
  return (
    <section className="flex flex-wrap items-stretch gap-8 px-5 pb-[72px] pt-14 lg:gap-14 lg:px-12 lg:py-28">
      <div className="relative min-h-[420px] flex-[1_1_460px] overflow-hidden rounded-3xl bg-[#e4e6e3] lg:min-h-[640px] lg:rounded-[28px]">
        <img
          src={`${IMG}/hot-lead.webp`}
          alt="A business owner reading a message on their phone"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ objectPosition: "50% 55%" }}
        />
      </div>
      <div className="flex flex-[1_1_460px] flex-col justify-center">
        <div className="text-[13px] font-semibold tracking-[0.14em] text-brand lg:text-[14px]">WHAT A HOT LEAD LOOKS LIKE</div>
        <h2 className="m-0 mt-3.5 font-serif font-normal leading-[1.08] tracking-[-0.02em] lg:mt-5" style={{ fontSize: "clamp(42px, 4vw, 58px)" }}>
          A visitor who is ready to talk.
        </h2>
        <p className="m-0 mt-[18px] max-w-[520px] text-[17px] leading-[1.55] text-ink-muted lg:mt-6 lg:text-[20px]">
          They match who you serve and they are asking about price, availability or a call. You get the whole chat, a one-line reason and
          a suggested next step. People just browsing, job seekers and spam are scored cold, so they never take your time.
        </p>
        <figure className="m-0 mt-7 max-w-[540px] border-0 border-t border-solid border-hairline pt-[22px] lg:mt-9 lg:pt-7">
          <blockquote className="m-0 font-serif text-[22px] italic leading-[1.4] lg:text-[26px]">
            “We need this for both offices. Can someone call me Thursday about pricing?”
          </blockquote>
          <figcaption className="mt-3 text-[13px] text-ink-muted lg:mt-3.5 lg:text-[14px]">Office manager, two locations · example</figcaption>
        </figure>
      </div>
    </section>
  )
}

// ── Features ─────────────────────────────────────────────────────────────────
// Sits where the pricing band was on the redesign, in the same dark band and ruled grid.

const FEATURES = [
  {
    title: "Answers from your knowledge",
    body: "Learns from your website, documents and the answers you write. When two sources disagree, it asks you which one is right.",
  },
  {
    title: "Qualifies like your best rep",
    body: "Uses your own rules: who you serve, the minimum size you take on and who you turn away. One question at a time, never a form.",
  },
  {
    title: "Scores every conversation",
    body: "Hot, warm or cold, with fit and interest and a reason you can read in a second. Hot leads raise an alert.",
  },
  {
    title: "Shows your products",
    body: "Recommends the right product and shows it as a card in the chat, with the price and your own buy or details button.",
  },
  {
    title: "Hands off to your team",
    body: "When a visitor wants a person, or asks something it does not know, it takes their details and tells them your team will be in touch.",
  },
  {
    title: "Starts the right conversation",
    body: "Opens with a question that fits the page the visitor is on, so the first message feels helpful, not generic.",
  },
]

function Features() {
  return (
    <section id="features" className="scroll-mt-20 bg-ink-strong px-5 py-[72px] text-white lg:px-12 lg:py-28">
      <div className="mx-auto max-w-[1200px]">
        <h2 className="m-0 font-serif font-normal leading-none tracking-[-0.03em]" style={{ fontSize: "clamp(50px, 5.8vw, 84px)" }}>
          Everything a good rep does.
          <br />
          <i>On every page.</i>
        </h2>
        <p className="m-0 mt-4 max-w-[520px] text-[17px] leading-[1.5] text-hairline lg:mt-6 lg:text-[20px]">
          Set it up in an afternoon. You stay in control of what it says and who it sends you.
        </p>

        <ul className="m-0 mt-8 grid list-none grid-cols-1 border-0 border-t border-solid border-ink-muted p-0 md:grid-cols-3 lg:mt-16">
          {FEATURES.map((f, k) => (
            <li
              key={f.title}
              className={`border-0 border-b border-solid border-ink-muted py-[22px] md:py-10 ${k % 3 < 2 ? "md:border-r md:pr-8" : ""} ${k % 3 > 0 ? "md:pl-8" : ""}`}
            >
              <div className="text-[13px] font-semibold tracking-[0.12em] text-[#f4c9a4]">{String(k + 1).padStart(2, "0")}</div>
              <h3 className="m-0 mt-2 font-serif text-[28px] font-normal leading-[1.15] lg:text-[32px]">{f.title}</h3>
              <p className="m-0 mt-3 text-[15px] leading-[1.6] text-hairline lg:text-[16px]">{f.body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
          <Link to={CTA_PATH} className={`${CTA_BTN} h-14 px-8 text-[17px]`}>
            {CTA_LABEL}
          </Link>
        </div>
      </div>
    </section>
  )
}

// ── FAQ ──────────────────────────────────────────────────────────────────────
// Answers the worries people have before they put an AI on their website.

const FAQS: FaqItem[] = [
  {
    q: "Will it make things up?",
    a: "It answers only from what you teach it. When something is not covered, it says so honestly and offers to have your team get in touch. Your own written answers always win over text pulled from your website, and when two sources disagree you are asked to choose.",
  },
  {
    q: "How do I add it to my website?",
    a: "Paste one line of code before the closing body tag. It works on any site, including WordPress, Shopify, Webflow and custom builds. You can hide it on pages where you do not want it.",
  },
  {
    q: "What can it learn from?",
    a: "Single pages, your whole site or a sitemap, PDF and Word files, plain text, question and answer lists and anything you type in. Website pages are read again every week so it stays up to date.",
  },
  {
    q: "How does it decide who is a hot lead?",
    a: "You describe your lead types: who they are, what makes a good one and who is not a fit. Each chat gets a fit score and an interest score. Hot means both are high. You can mark leads as good or a waste of time to keep an eye on it.",
  },
  {
    q: "Will it be pushy with my visitors?",
    a: "No. It helps first, asks at most one question at a time and never hides a price to force a sign-up. When a visitor is ready, it makes the next step easy: your pricing page, a booking link or a call from your team.",
  },
  {
    q: "What happens to the conversations?",
    a: "Every chat lands in your inbox with the visitor's details, the score and a summary. Nothing is sent to a visitor's email or phone without them choosing to share it.",
  },
]

function HomeFaq() {
  return (
    <section id="faq" className="mx-auto w-full max-w-[900px] scroll-mt-24 px-5 pb-16 pt-[72px] lg:px-12 lg:pb-24 lg:pt-28">
      <h2 className="m-0 mb-7 font-serif font-normal leading-none tracking-[-0.03em] lg:mb-10" style={{ fontSize: "clamp(42px, 4.5vw, 64px)" }}>
        Questions, answered
      </h2>
      <Faq items={FAQS} />
    </section>
  )
}
