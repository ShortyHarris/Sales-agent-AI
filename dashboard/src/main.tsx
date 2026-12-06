import "@fontsource-variable/bricolage-grotesque/opsz.css"
import "@fontsource-variable/geist"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import { EmptyState } from "./components/states"
import "./index.css"
import { isConfigured } from "./lib/supabase"

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: 1 } } })

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isConfigured ? (
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    ) : (
      <EmptyState title="Setup needed" hint="Copy dashboard/.env.example to dashboard/.env, fill in both values, then restart the dev server." />
    )}
  </StrictMode>,
)
