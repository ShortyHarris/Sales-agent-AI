import path from "node:path"
import { fileURLToPath } from "node:url"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"

const root = path.dirname(fileURLToPath(import.meta.url))

/** The public address of the site. VITE_SITE_URL overrides it. */
const SITE_URL = "https://nellforsales.vercel.app"

/** Pages search engines should list. */
const PUBLIC_PATHS = ["/", "/signup"]

/** Share images, sitemap and canonical links need the public address, which comes from VITE_SITE_URL. */
function seo(siteUrl: string): Plugin {
  return {
    name: "seo",
    transformIndexHtml(html) {
      const filled = html.replaceAll("__SITE_URL__", siteUrl)
      if (!siteUrl) return filled
      return { html: filled, tags: [{ tag: "meta", attrs: { property: "og:url", content: `${siteUrl}/` }, injectTo: "head" }] }
    },
    generateBundle() {
      const robots = ["User-agent: *", "Allow: /"]
      if (siteUrl) {
        robots.push("", `Sitemap: ${siteUrl}/sitemap.xml`)
        const urls = PUBLIC_PATHS.map((p) => `  <url><loc>${siteUrl}${p}</loc></url>`).join("\n")
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        })
      } else {
        this.warn("VITE_SITE_URL is not set: link previews will have no image and no sitemap is written.")
      }
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `${robots.join("\n")}\n` })
    },
  }
}

export default defineConfig(({ mode }) => {
  const siteUrl = (loadEnv(mode, root).VITE_SITE_URL || SITE_URL).replace(/\/+$/, "")
  return {
    plugins: [react(), seo(siteUrl)],
    resolve: { alias: { "@": path.resolve(root, "./src") } },
    build: {
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ["react", "react-dom", "react-router-dom"],
            supabase: ["@supabase/supabase-js"],
            charts: ["recharts"],
          },
        },
      },
    },
  }
})
