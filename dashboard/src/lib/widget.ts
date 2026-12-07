export const WIDGET_BASE_URL = "https://agent.shortyharris.com/webhook/widget"

export function widgetSnippet(widgetKey: string) {
  return `<script src="${WIDGET_BASE_URL}?key=${widgetKey}" async></script>`
}

/** A ready-written email asking whoever looks after the website to add the code. */
export function installEmail(business: string, snippet: string) {
  const subject = `Add the chat to ${business}'s website`
  const body = `Please paste this before the closing </body> tag on every page:\n\n${snippet}\n`
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
