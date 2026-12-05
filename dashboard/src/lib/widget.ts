export const WIDGET_BASE_URL = "https://agent.shortyharris.com/webhook/widget"

export function widgetSnippet(widgetKey: string) {
  return `<script src="${WIDGET_BASE_URL}?key=${widgetKey}" async></script>`
}
