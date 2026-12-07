import { Menu, X } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { Link } from "react-router-dom"
import { brand } from "@/config/brand"
import { useSession } from "@/features/auth/AuthProvider"
import { CTA_BTN, CTA_LABEL, CTA_PATH } from "./marketing"

// Header, footer, FAQ list and closing call to action for the public home page.

const SECTIONS = [
  { label: "How it works", id: "how" },
  { label: "What it does", id: "features" },
  { label: "FAQ", id: "faq" },
]
const HEADER_OFFSET = 72

function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET })
  window.history.replaceState(null, "", `/#${id}`)
}

/** Logo and name, both from config/brand.ts. */
export function PublicBrand({ light = false }: { light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-serif text-[22px] font-semibold leading-none tracking-[-0.01em] lg:text-[26px] ${light ? "text-white" : "text-ink-strong"}`}>
      <img src={brand.logo} alt="" aria-hidden className="h-[26px] w-auto lg:h-[30px]" />
      {brand.name}
    </span>
  )
}

export function PublicNav({ overlay = false }: { overlay?: boolean }) {
  const signedIn = !!useSession()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 24)
    fn()
    window.addEventListener("scroll", fn, { passive: true })
    return () => window.removeEventListener("scroll", fn)
  }, [])
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : ""
    return () => {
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
      className={`${overlay ? "fixed inset-x-0" : "sticky"} top-0 z-50 font-inter transition-[background-color,box-shadow] duration-300 ${
        clear ? "bg-transparent" : `bg-white/95 backdrop-blur-xl ${scrolled ? "shadow-[0_1px_0_#ebebeb]" : ""}`
      }`}
    >
      <div className="mx-auto flex h-[68px] w-full items-center gap-6 px-5 lg:h-[88px] lg:px-12">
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
        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`/#${s.id}`}
              onClick={(e) => {
                e.preventDefault()
                go(s.id)
              }}
              className={link}
            >
              {s.label}
            </a>
          ))}
          {signedIn ? (
            <Link
              to="/overview"
              className={`inline-flex h-11 items-center whitespace-nowrap rounded-full px-5 text-[15px] font-semibold no-underline transition-colors ${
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
          className={`-mr-2 flex size-11 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent transition-colors md:hidden ${
            clear ? "text-white hover:bg-white/10" : "text-ink-strong hover:bg-[#f5f5f5]"
          }`}
        >
          {menuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>
      {menuOpen &&
        createPortal(
          <div className="home-editorial fixed inset-0 top-[68px] z-40 flex flex-col bg-white font-inter md:hidden">
            <nav aria-label="Main" className="flex flex-col px-5 pt-2">
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go(s.id)}
                  className="flex h-16 cursor-pointer items-center border-0 border-b border-solid border-[#ebebeb] bg-transparent px-0 text-left font-serif text-[26px] text-ink-strong"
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
                    className="flex h-14 items-center justify-center rounded-full border border-solid border-ink-strong bg-white text-[16px] font-semibold text-ink-strong no-underline transition-colors hover:bg-[#f5f5f5]"
                  >
                    Log in
                  </Link>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </header>
  )
}

const linkCls = "text-[15px] text-ink-muted no-underline transition-colors hover:text-ink-strong"

export function PublicFooter() {
  return (
    <footer className="mt-auto border-0 border-t border-solid border-[#e6e6e6] bg-white font-inter">
      <div className="mx-auto w-full px-5 pb-8 pt-14 lg:px-12">
        <div className="flex flex-wrap justify-between gap-12 pb-10">
          <div className="max-w-[380px] flex-[1_1_320px]">
            <PublicBrand />
            <p className="m-0 mt-4 text-[15px] leading-[1.6] text-ink-muted">
              The sales agent on your website. It answers every visitor, qualifies them and sends you the ones ready to buy.
            </p>
            <Link to={CTA_PATH} className={`${CTA_BTN} mt-5 h-12 px-6 text-[15px]`}>
              {CTA_LABEL}
            </Link>
          </div>
          <div className="flex flex-col gap-3">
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
        <div className="text-[14px] text-ink-muted">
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

/** Serif questions on hairline rules, a plus that turns into a minus. Each question is a real button. */
export function Faq({ items, firstOpen = true }: { items: FaqItem[]; firstOpen?: boolean }) {
  const [open, setOpen] = useState<number | null>(firstOpen ? 0 : null)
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
                className="flex w-full cursor-pointer items-start justify-between gap-6 border-0 bg-transparent px-0 py-[18px] text-left font-serif text-[21px] font-normal leading-[1.3] text-ink-strong lg:py-[22px] lg:text-[26px]"
              >
                <span>{f.q}</span>
                <span aria-hidden className="mt-0.5 shrink-0 font-inter text-[22px] leading-none lg:text-[26px]">
                  {isOpen ? "−" : "+"}
                </span>
              </button>
            </h3>
            <div id={id} hidden={!isOpen} className="max-w-[640px] pb-5 text-[16px] leading-[1.6] text-ink-muted lg:pb-6 lg:text-[17px]">
              {f.a}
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
    <section className="relative flex min-h-[620px] items-center justify-center overflow-hidden bg-night text-center text-white lg:min-h-[760px]">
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
      <div className="relative px-6">
        <h2 className="m-0 mx-auto max-w-[900px] font-serif font-normal leading-none tracking-[-0.03em]" style={{ fontSize: "clamp(50px, 6.6vw, 96px)" }}>
          Your next client is already <i>on your website.</i>
        </h2>
        <Link to={CTA_PATH} className={`${CTA_BTN} mt-8 h-14 px-8 text-[17px] lg:mt-11 lg:h-[62px] lg:px-10 lg:text-[18px]`}>
          {CTA_LABEL}
        </Link>
      </div>
    </section>
  )
}
