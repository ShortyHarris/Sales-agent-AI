import { Menu, X } from "@/components/icons"
import { AnimatePresence, m, useReducedMotion } from "framer-motion"
import { useEffect, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { Link } from "react-router-dom"
import { brand } from "@/config/brand"
import { useSession } from "@/features/auth/AuthProvider"
import { CONTAINER, CTA_BTN, CTA_LABEL, CTA_PATH, H2 } from "./marketing"
import { EASE_OUT, Reveal } from "./motion"

// Header, footer, FAQ list and closing call to action for the public home page.

const SECTIONS = [
  { label: "How it works", id: "how" },
  { label: "What it does", id: "features" },
  { label: "FAQ", id: "faq" },
]

function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView() // each section's scroll-margin clears the header
  window.history.replaceState(null, "", `/#${id}`)
}

/** Logo and name, both from config/brand.ts. */
export function PublicBrand({ light = false }: { light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-heading text-[22px] font-normal leading-none tracking-[-0.045em] lg:text-[23px] ${light ? "text-white" : "text-ink-strong"}`}>
      <img src={light ? brand.logoLight : brand.logo} alt="" aria-hidden className="size-[30px]" />
      {brand.name}
    </span>
  )
}

export function PublicNav({ overlay = false }: { overlay?: boolean }) {
  const signedIn = !!useSession()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [active, setActive] = useState("")

  useEffect(() => {
    const fn = () => {
      setScrolled(window.scrollY > 24)
      // The section crossing the upper middle of the screen is the one being read.
      const line = window.innerHeight * 0.4
      const here = SECTIONS.find((s) => {
        const box = document.getElementById(s.id)?.getBoundingClientRect()
        return box && box.top <= line && box.bottom > line
      })
      setActive(here?.id ?? "")
    }
    fn()
    window.addEventListener("scroll", fn, { passive: true })
    return () => window.removeEventListener("scroll", fn)
  }, [])
  useEffect(() => {
    if (!menuOpen) return
    document.body.style.overflow = "hidden"
    // Close on Escape, and when the window grows past the phone layout, so scrolling is never left locked.
    const wide = window.matchMedia("(min-width: 768px)")
    const onWide = () => wide.matches && setMenuOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false)
    wide.addEventListener("change", onWide)
    window.addEventListener("keydown", onKey)
    return () => {
      wide.removeEventListener("change", onWide)
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [menuOpen])

  // See-through over the hero photo only while nothing is scrolled or open.
  const clear = overlay && !scrolled && !menuOpen
  const link = `inline-flex h-11 items-center whitespace-nowrap text-[15px] font-medium no-underline transition-colors ${clear ? "text-white hover:text-white/75" : "text-ink-muted hover:text-ink-strong"}`
  const go = (id: string) => {
    setMenuOpen(false)
    scrollToSection(id)
  }

  return (
    <header
      className={`${overlay ? "fixed inset-x-0" : "sticky"} top-0 z-50 font-inter transition-[background-color,box-shadow] duration-200 ${
        clear ? "bg-transparent" : `bg-white/95 backdrop-blur-xl ${scrolled ? "shadow-[0_1px_0_#dae1ed]" : ""}`
      }`}
    >
      <div className={`${CONTAINER} flex h-[68px] items-center gap-6 lg:h-[72px]`}>
        <div className="flex flex-1 items-center">
          <a
            href="/"
            aria-label={`${brand.name} home`}
            onClick={(e) => {
              e.preventDefault()
              setMenuOpen(false)
              window.scrollTo({ top: 0 })
              window.history.replaceState(null, "", "/")
            }}
            className="select-none rounded-lg no-underline"
          >
            <PublicBrand light={clear} />
          </a>
        </div>
        <nav aria-label="Main" className="hidden items-center gap-5 md:flex lg:gap-8">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`/#${s.id}`}
              onClick={(e) => {
                e.preventDefault()
                go(s.id)
              }}
              aria-current={active === s.id ? "location" : undefined}
              // An underline draws in on hover and stays under the section on screen.
              className={`${link} relative after:absolute after:inset-x-0 after:bottom-2 after:h-0.5 after:origin-left after:rounded-full after:bg-current after:transition-transform after:duration-200 motion-reduce:after:transition-none ${
                active === s.id ? `after:scale-x-100 ${clear ? "" : "!text-ink-strong"}` : "after:scale-x-0 hover:after:scale-x-100"
              }`}
            >
              {s.label}
            </a>
          ))}
          {signedIn ? (
            <Link
              to="/overview"
              className={`inline-flex h-11 items-center whitespace-nowrap rounded-full px-5 text-[15px] font-semibold no-underline transition-[color,background-color,transform] active:scale-[0.97] motion-reduce:active:scale-100 ${
                clear ? "bg-white text-ink-strong hover:bg-white/85" : "bg-brand text-white hover:bg-brand-deep"
              }`}
            >
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className={link}>
                Log in
              </Link>
              <Link to={CTA_PATH} className={`${CTA_BTN} h-11 px-5 text-[15px]`}>
                {CTA_LABEL}
              </Link>
            </>
          )}
        </nav>
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          className={`relative -mr-2 flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent transition-colors md:hidden ${
            clear ? "text-white hover:bg-white/10" : "text-ink-strong hover:bg-mist"
          }`}
        >
          {/* Both icons stay in place and trade over, so the button never blinks. */}
          <Menu className={`absolute size-6 transition-[opacity,transform] duration-200 motion-reduce:transition-none ${menuOpen ? "rotate-90 opacity-0" : ""}`} />
          <X className={`absolute size-6 transition-[opacity,transform] duration-200 motion-reduce:transition-none ${menuOpen ? "" : "-rotate-90 opacity-0"}`} />
        </button>
      </div>
      {createPortal(
        <AnimatePresence>
          {menuOpen && (
            <m.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.15, ease: EASE_OUT } }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="home-editorial fixed inset-0 top-[68px] z-40 flex flex-col bg-white font-inter md:hidden"
            >
              <nav aria-label="Main" className="flex flex-col px-5 pt-2">
                {SECTIONS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => go(s.id)}
                    className="flex h-16 cursor-pointer items-center border-0 border-b border-solid border-hairline bg-transparent px-0 text-left font-heading text-[22px] font-normal tracking-[-0.035em] text-ink-strong transition-colors active:text-brand"
                  >
                    {s.label}
                  </button>
                ))}
              </nav>
              <div className="mt-auto flex flex-col gap-3 p-5 pb-[max(20px,env(safe-area-inset-bottom))]">
                {signedIn ? (
                  <Link to="/overview" className={`${CTA_BTN} h-14 text-[16px]`}>
                    Go to dashboard
                  </Link>
                ) : (
                  <>
                    <Link to={CTA_PATH} className={`${CTA_BTN} h-14 text-[16px]`}>
                      {CTA_LABEL}
                    </Link>
                    <Link
                      to="/login"
                      className="flex h-14 items-center justify-center rounded-full border border-solid border-ink-strong bg-white text-[16px] font-semibold text-ink-strong no-underline transition-colors hover:bg-mist"
                    >
                      Log in
                    </Link>
                  </>
                )}
              </div>
            </m.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </header>
  )
}

const linkCls = "text-[15px] text-ink-muted no-underline transition-colors hover:text-ink-strong"

export function PublicFooter() {
  return (
    <footer className="mt-auto border-0 border-t border-solid border-hairline bg-white font-inter">
      <div className={`${CONTAINER} pb-8 pt-14`}>
        <div className="flex flex-wrap justify-between gap-12 pb-10">
          <div className="max-w-[380px] flex-[1_1_320px]">
            <PublicBrand />
            <p className="m-0 mt-4 text-[15px] leading-[1.6] text-ink-muted">
              An AI sales agent for outbound and inbound. It finds businesses that fit you, answers your website visitors and sends you the ones ready to talk.
            </p>
            <Link to={CTA_PATH} className={`${CTA_BTN} mt-5 h-12 px-6 text-[15px]`}>
              {CTA_LABEL}
            </Link>
          </div>
          <div className="flex min-w-[160px] flex-col gap-3">
            <div className="text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-strong">Product</div>
            {SECTIONS.map((s) => (
              <a key={s.id} href={`/#${s.id}`} className={linkCls}>
                {s.label}
              </a>
            ))}
            <Link to="/login" className={linkCls}>
              Log in
            </Link>
          </div>
        </div>
        <div className="border-0 border-t border-solid border-hairline pt-6 text-[14px] text-ink-muted">
          © {new Date().getFullYear()} {brand.name}. All rights reserved.
        </div>
      </div>
    </footer>
  )
}

export interface FaqItem {
  q: string
  a: ReactNode
}

/** Questions on hairline rules, a plus that turns into a minus. Each question is a real button. */
export function Faq({ items, firstOpen = true }: { items: FaqItem[]; firstOpen?: boolean }) {
  const [open, setOpen] = useState<number | null>(firstOpen ? 0 : null)
  const reduce = useReducedMotion()
  return (
    <div className="border-0 border-b border-solid border-hairline">
      {items.map((f, i) => {
        const isOpen = open === i
        const id = `faq-${i}`
        return (
          <div key={f.q} className="border-0 border-t border-solid border-hairline">
            <h3 className="m-0">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                aria-controls={id}
                className="flex w-full cursor-pointer items-start justify-between gap-6 border-0 bg-transparent px-0 py-5 text-left font-heading text-[17px] font-normal leading-[1.4] tracking-[-0.03em] text-ink-strong transition-colors hover:text-brand lg:text-[19px]"
              >
                <span>{f.q}</span>
                {/* Two bars: the upright one turns flat, so the plus becomes a minus. */}
                <span aria-hidden className="relative mt-1.5 size-3.5 shrink-0">
                  <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
                  <span
                    className={`absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current transition-transform duration-200 motion-reduce:transition-none ${isOpen ? "rotate-0" : "rotate-90"}`}
                  />
                </span>
              </button>
            </h3>
            <div id={id}>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <m.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: EASE_OUT, height: { duration: reduce ? 0 : 0.22, ease: EASE_OUT } }}
                    className="overflow-hidden"
                  >
                    <div className="max-w-[640px] pb-6 text-[16px] leading-[1.65] text-ink-muted">{f.a}</div>
                  </m.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Closing call to action over a full-bleed photo. */
export function CtaPhoto() {
  return (
    <section className="relative flex min-h-[440px] items-center justify-center overflow-hidden bg-night py-16 text-center text-white lg:min-h-[540px]">
      <img
        src="/images/landing/cta.webp"
        alt=""
        aria-hidden
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: "50% 40%" }}
      />
      <div className="cta-shade absolute inset-0" aria-hidden />
      <Reveal className="relative px-6">
        <h2 className={`${H2} mx-auto max-w-[920px] lg:text-[length:clamp(42px,3.8vw,52px)]`}>
          Your next customer is out there.{" "}<br className="hidden sm:block" /><span className="text-brand-soft">Or already on your site.</span>
        </h2>
        <Link to={CTA_PATH} className={`${CTA_BTN} mt-8 h-[52px] px-8 text-[16px]`}>
          {CTA_LABEL}
        </Link>
      </Reveal>
    </section>
  )
}
