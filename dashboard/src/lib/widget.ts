export const WIDGET_BASE_URL = "https://agent.shortyharris.com/webhook/widget"

const widgetSrc = (widgetKey: string) => `${WIDGET_BASE_URL}?key=${widgetKey}`

export function widgetSnippet(widgetKey: string) {
  return `<script src="${widgetSrc(widgetKey)}" async></script>`
}

/** For a React app: added once, from the top component. */
export function reactSnippet(widgetKey: string) {
  return `import { useEffect } from "react"

export default function App() {
  useEffect(() => {
    const src = "${widgetSrc(widgetKey)}"
    if (document.querySelector('script[src="' + src + '"]')) return
    const script = document.createElement("script")
    script.src = src
    script.async = true
    document.body.appendChild(script)
  }, [])

  return <>{/* your app */}</>
}`
}

/** For a Next.js app: added once, to the root layout. */
export function nextSnippet(widgetKey: string) {
  return `import Script from "next/script"

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Script src="${widgetSrc(widgetKey)}" strategy="afterInteractive" />
      </body>
    </html>
  )
}`
}

/** A ready-written email asking whoever looks after the website to add the code. */
export function installEmail(business: string, snippet: string) {
  const subject = `Add the chat to ${business}'s website`
  const body = `Please paste this before the closing </body> tag on every page (in a React or Next.js app, add it once to the root of the app):\n\n${snippet}\n`
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
