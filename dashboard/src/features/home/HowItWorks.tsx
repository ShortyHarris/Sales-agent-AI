import { useState } from "react"
import { ChevronRight, Globe, MessageCircle, Phone } from "@/components/icons"
import { Reveal } from "./motion"
import { ANCHOR, CONTAINER, H2, LEAD, SECTION_Y } from "./marketing"

// The steps are listed down the side; the chosen one is explained and shown beside them.
// On a phone the picture opens under the chosen step instead.

// The pictures are screenshots of the product itself, filled with made-up example data.
const STEPS = [
  {
    icon: Globe,
    title: "Tell it about your business",
    short: "Share your website, what you sell and who you want.",
    heading: "It learns your business first",
    body: "Share your website, what you sell and who you want as customers. It learns your products, prices and policies, so it can speak for you from the start.",
    img: "/images/landing/step-1.webp",
    bg: "#eef2f8",
    place: "top-1/2 -translate-y-1/2",
  },
  {
    icon: MessageCircle,
    title: "It reaches out and answers",
    short: "Emails matching businesses and chats with your visitors.",
    heading: "Outbound and inbound, handled",
    body: "Outbound, it emails businesses that match, once you approve what it wrote. Inbound, it chats with your website visitors day or night and never makes up a price.",
    img: "/images/landing/step-2.webp",
    bg: "#e3eeff",
    place: "top-1/2 -translate-y-1/2",
  },
  {
    icon: Phone,
    title: "You talk to hot leads",
    short: "See who is ready and what to do next.",
    heading: "Spend your time on people ready to buy",
    body: "Replies and chats are sorted by who is ready. You get their details, what they asked and a suggested next step.",
    img: "/images/landing/step-3.webp",
    bg: "#001233",
    place: "top-4",
  },
]

type Step = (typeof STEPS)[number]

function Picture({ step, className }: { step: Step; className: string }) {
  return (
    <div className={`relative overflow-hidden rounded-md ${className}`} style={{ background: step.bg }}>
      <img
        src={step.img}
        alt=""
        aria-hidden
        loading="lazy"
        decoding="async"
        className={`absolute inset-x-0 mx-auto h-auto w-[calc(100%-40px)] max-w-[290px] rounded-md shadow-[0_24px_60px_rgba(0,37,93,0.18)] ${step.place}`}
      />
    </div>
  )
}

export function HowItWorks() {
  const [current, setCurrent] = useState(0)

  return (
    <section id="how" className={`${ANCHOR} ${SECTION_Y}`}>
      <div className={CONTAINER}>
        <Reveal>
          <h2 className={H2}>How it works</h2>
          <p className={`${LEAD} text-ink-muted`}>Three steps from your website to a conversation worth having.</p>
        </Reveal>

        <Reveal className="mt-8 overflow-hidden rounded-md border border-solid border-hairline lg:grid lg:grid-cols-[300px_1fr]">
          <ol className="m-0 flex list-none flex-col border-0 border-solid border-hairline p-0 lg:border-r">
            {STEPS.map((s, k) => {
              const on = k === current
              return (
                // Each step takes an equal share of the height, so the list fills the column.
                <li key={s.title} className={`border-0 border-solid border-hairline transition-colors [&+li]:border-t lg:flex-1 ${on ? "bg-white" : "bg-mist"}`}>
                  <button
                    type="button"
                    onClick={() => setCurrent(k)}
                    aria-pressed={on}
                    className="flex h-full w-full cursor-pointer flex-col justify-center border-0 bg-transparent px-5 py-4 text-left font-inter text-ink-strong !-outline-offset-4"
                  >
                    <span className="flex w-full items-center gap-2.5">
                      <s.icon aria-hidden className={`size-[18px] shrink-0 transition-colors ${on ? "text-brand" : ""}`} />
                      <span className="min-w-0 flex-1 text-[15px] font-semibold leading-5">{s.title}</span>
                      <ChevronRight aria-hidden className={`size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${on ? "rotate-90 lg:rotate-0" : ""}`} />
                    </span>
                    <span className="mt-1.5 block text-[13px] leading-[1.55] text-ink-muted">{s.short}</span>
                  </button>
                  {on && (
                    <div className="px-3 pb-3 duration-300 animate-in fade-in lg:hidden">
                      <Picture step={s} className="h-[320px]" />
                    </div>
                  )}
                </li>
              )
            })}
          </ol>

          {/* All three panels share one cell, so the box keeps its height as they trade places. */}
          <div className="hidden lg:grid">
            {STEPS.map((s, k) => (
              <div
                key={s.title}
                className={`flex flex-col p-6 transition-[opacity,transform,visibility] duration-300 [grid-area:1/1] motion-reduce:transform-none ${
                  k === current ? "visible opacity-100" : "invisible translate-y-2 opacity-0"
                }`}
              >
                <h3 className="m-0 font-heading text-[20px] font-normal leading-[1.3] tracking-[-0.035em]">{s.heading}</h3>
                <p className="m-0 mt-2 max-w-[560px] text-[14px] leading-[1.6] text-ink-muted">{s.body}</p>
                <Picture step={s} className="mt-5 min-h-[320px] flex-1" />
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
