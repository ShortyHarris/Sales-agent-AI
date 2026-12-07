import { X } from "@/components/icons"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { brand } from "@/config/brand"
import { PublicBrand } from "@/features/home/PublicParts"
import "@/features/home/home.css"

type Props = {
  title: string
  subtitle?: string
  /** Where the close button goes. Leave out to hide it. */
  closeTo?: string
  children: ReactNode
}

// Photo on the left, form on the right, in the public page's colours and type.
export function AuthLayout({ title, subtitle, closeTo, children }: Props) {
  return (
    <div className="home-editorial grid min-h-[100svh] bg-white font-inter text-ink-strong [color-scheme:light] lg:grid-cols-2">
      <section className="sticky top-0 hidden h-[100svh] flex-col justify-between overflow-hidden bg-night p-12 text-white lg:flex">
        <img src="/images/landing/auth.webp" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: "50% 55%" }} />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-night/70 via-night/0 via-40% to-night/95" />
        <Link to="/" aria-label={`${brand.name} home`} className="relative self-start rounded-lg no-underline">
          <PublicBrand light />
        </Link>
        <div className="relative max-w-[520px]">
          <p className="m-0 font-heading text-[length:clamp(30px,3vw,46px)] leading-[1.15] tracking-[-0.045em]">
            Your next customer is one conversation away.
          </p>
          <p className="m-0 mt-4 max-w-[460px] text-[16px] leading-[1.6] text-white/85">
            {brand.name} emails businesses that fit you, answers your website visitors and tells you who is ready to talk.
          </p>
        </div>
      </section>

      <main className="flex min-w-0 flex-col px-5 pb-10 pt-4 lg:px-8 lg:pt-6">
        <div className="flex h-11 items-center justify-between lg:justify-end">
          <Link to="/" aria-label={`${brand.name} home`} className="rounded-lg no-underline lg:hidden">
            <PublicBrand />
          </Link>
          {closeTo && (
            <Link to={closeTo} aria-label="Close" className="-mr-2 flex size-11 items-center justify-center rounded-full text-ink-strong transition-[background-color,transform] hover:bg-mist active:scale-[0.97] motion-reduce:active:scale-100 lg:mr-0">
              <X className="size-6" />
            </Link>
          )}
        </div>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-8 duration-500 ease-out animate-in fade-in slide-in-from-bottom-2">
          <h1 className="m-0 font-heading text-[32px] font-normal leading-[1.2] tracking-[-0.045em]">{title}</h1>
          {subtitle && <p className="m-0 mt-2 text-[16px] leading-[1.5] text-ink-muted">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  )
}
