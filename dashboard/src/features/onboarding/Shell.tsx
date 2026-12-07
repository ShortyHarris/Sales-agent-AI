// The frame every onboarding screen sits in, in the sign-in screens' style: a photo on the left, one question on the right.
import type { FormEvent, ReactNode } from "react"
import { Link } from "react-router-dom"
import { brand } from "@/config/brand"
import { PublicBrand } from "@/features/home/PublicParts"
import { CTA_BTN } from "@/features/home/marketing"
import { errorMessage } from "@/lib/format"
import "@/features/home/home.css"

export const STEPS = [
  { image: "business", focus: "50% 40%", line: "Every good salesperson starts by learning the business." },
  { image: "products", focus: "40% 40%", line: "Know what you sell, and recommend it well." },
  { image: "customers", focus: "60% 40%", line: "Spend your time on people who want to buy." },
  { image: "try", focus: "45% 35%", line: "See the answers your visitors will get." },
  { image: "live", focus: "45% 40%", line: "Your next customer is one conversation away." },
]

type Props = {
  step: number
  /** How far through this step, from 0 to 1, for steps with more than one screen. */
  within?: number
  title: string
  subtitle: string
  children: ReactNode
  exitTo?: string
  onBack?: () => void
  onSkip?: () => void
  onNext: () => void
  nextLabel?: string
  nextDisabled?: boolean
  busy?: boolean
  error?: unknown
}

export function Shell({ step, within = 1, title, subtitle, children, exitTo, onBack, onSkip, onNext, nextLabel = "Continue", nextDisabled, busy, error }: Props) {
  const { image, focus, line } = STEPS[step - 1]!

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!busy && !nextDisabled) onNext()
  }

  return (
    <div className="home-editorial grid h-[100svh] bg-white font-inter text-ink-strong [color-scheme:light] lg:grid-cols-[35fr_65fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-night p-8 text-white lg:flex xl:p-10">
        <img key={image} src={`/images/onboarding/${image}.webp`} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover duration-500 animate-in fade-in-0" style={{ objectPosition: focus }} />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-night/70 via-night/0 via-40% to-night/95" />
        <div className="relative self-start">
          <PublicBrand light />
        </div>
        <p className="relative m-0 font-heading text-[length:clamp(26px,2.4vw,40px)] leading-[1.2] tracking-[-0.045em]">{line}</p>
      </section>

      <form onSubmit={submit} noValidate aria-label={`${brand.name} setup`} className="flex min-h-0 min-w-0 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 px-5 lg:px-8">
          <span className="lg:invisible">
            <PublicBrand />
          </span>
          {exitTo && (
            <Link to={exitTo} className="rounded-full border border-solid border-hairline px-4 py-2 text-[14px] font-medium text-ink-strong no-underline transition-colors hover:border-ink-strong">
              Finish later
            </Link>
          )}
        </header>

        <main className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-5">
          <div key={title} className="m-auto w-full max-w-[600px] py-6 duration-300 animate-in fade-in-0 slide-in-from-bottom-3">
            <h1 className="m-0 font-heading text-[28px] font-normal leading-[1.2] tracking-[-0.045em] sm:text-[32px]">{title}</h1>
            <p className="m-0 mt-2 text-[16px] leading-[1.5] text-ink-muted">{subtitle}</p>
            <div className="mt-8 space-y-4">{children}</div>
          </div>
        </main>

        <footer className="shrink-0">
          <div role="progressbar" aria-label={`Step ${step} of ${STEPS.length}`} aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={step} className="grid grid-cols-5 gap-1.5">
            {STEPS.map((s, i) => (
              <span key={s.image} className="h-1.5 overflow-hidden bg-hairline">
                <span
                  className="block h-full bg-brand transition-[width] duration-500 motion-reduce:transition-none"
                  style={{ width: `${(i + 1 < step ? 1 : i + 1 === step ? within : 0) * 100}%` }}
                />
              </span>
            ))}
          </div>
          {!!error && (
            <p role="alert" className="m-0 px-5 pt-3 text-[14px] text-[#a5150f] lg:px-8">
              {typeof error === "string" ? error : errorMessage(error)}
            </p>
          )}
          <div className="flex items-center gap-4 px-5 py-4 lg:px-8">
            {onBack && (
              <button type="button" onClick={onBack} className="cursor-pointer rounded border-0 bg-transparent p-0 text-[15px] font-semibold text-ink-strong underline underline-offset-4">
                Back
              </button>
            )}
            <span className="flex-1" />
            {onSkip && (
              <button type="button" onClick={onSkip} className="cursor-pointer rounded border-0 bg-transparent p-0 text-[15px] font-medium text-ink-muted hover:text-ink-strong">
                Skip for now
              </button>
            )}
            <button type="submit" disabled={busy || nextDisabled} className={`${CTA_BTN} h-12 min-w-32 cursor-pointer border-0 px-8 text-[15px] disabled:cursor-default disabled:opacity-50`}>
              {nextLabel}
            </button>
          </div>
        </footer>
      </form>
    </div>
  )
}
