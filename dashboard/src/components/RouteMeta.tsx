import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import { brand } from "@/config/brand"

const SITE_URL = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, "")

// Pages search engines may list. Every other route is private and marked noindex.
const PUBLIC: Record<string, string> = {
  "/": `${brand.name} - AI sales agent for outbound and inbound`,
  "/signup": `Create your account - ${brand.name}`,
}

/** Keeps the tab title, robots rule and canonical link in step with the current route. */
export function RouteMeta() {
  const { pathname } = useLocation()

  useEffect(() => {
    const path = pathname.replace(/(.)\/+$/, "$1")
    const title = PUBLIC[path]
    document.title = title ?? (path === "/login" ? `Log in - ${brand.name}` : brand.name)
    document.querySelector('meta[name="robots"]')?.setAttribute("content", title ? "index, follow, max-image-preview:large" : "noindex, nofollow")

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!title) return canonical?.remove()
    if (!canonical) {
      canonical = document.head.appendChild(document.createElement("link"))
      canonical.rel = "canonical"
    }
    canonical.href = SITE_URL + path
  }, [pathname])

  return null
}
