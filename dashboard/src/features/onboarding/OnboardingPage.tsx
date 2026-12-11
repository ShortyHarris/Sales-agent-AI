// Sign-up to a working agent in five steps. Answers are saved as you go, so leaving part-way loses nothing.
import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { ErrorState, FullScreenLoader } from "@/components/states"
import { ToastProvider } from "@/components/Toast"
import { AccountProvider, useAccount } from "@/features/auth/AccountProvider"
import { useUser } from "@/features/auth/AuthProvider"
import { createAccount } from "@/features/auth/createAccount"
import { storeCurrentAccountId } from "@/features/auth/currentAccount"
import { membershipsKey, useMemberships } from "@/features/auth/useMemberships"
import { useUpdateAccount } from "@/features/auth/useUpdateAccount"
import { uploadLogo } from "@/features/settings/uploadLogo"
import { unwrap } from "@/lib/query"
import { supabase } from "@/lib/supabase"
import { BusinessStep, type Business } from "./BusinessStep"
import { CustomersStep } from "./CustomersStep"
import { LiveStep } from "./LiveStep"
import { ProductsStep, type ProductsState } from "./ProductsStep"
import { STEPS } from "./Shell"
import { TryStep, type Turn } from "./TryStep"
import { useSiteFindings } from "./useSiteFindings"
import { useSetupFill } from "./useSetupFill"
import { useSiteReading } from "./useSiteReading"

const DEFAULT_COLOR = "#111318"

export function OnboardingPage() {
  const user = useUser()
  const client = useQueryClient()
  const navigate = useNavigate()
  const memberships = useMemberships()
  const [params] = useSearchParams()
  const [creating, setCreating] = useState(false)

  if (!memberships.data) {
    return memberships.error ? <ErrorState error={memberships.error} onRetry={() => void memberships.refetch()} /> : <FullScreenLoader />
  }
  const hasBusiness = memberships.data.length > 0

  async function create({ name, website, color, logo }: Business) {
    setCreating(true)
    try {
      const { id } = await createAccount(name, website)
      storeCurrentAccountId(id)
      // The business exists now, so a failed logo or colour must not stop setup. Both can be set again in Settings.
      try {
        const widget_logo_url = logo ? await uploadLogo(id, logo) : null
        unwrap(await supabase.from("accounts").update({ widget_color: color, ...(widget_logo_url && { widget_logo_url }) }).eq("id", id).select("id").single())
      } catch (e) {
        console.warn("Logo or colour not saved", e)
      }
      await client.refetchQueries({ queryKey: membershipsKey(user.id) })
      navigate("/onboarding?step=2", { replace: true })
    } finally {
      setCreating(false)
    }
  }

  // "?new=1" is the account switcher's "Add business" entry; "?step=" resumes or moves through setup.
  // `creating` keeps this screen up while the new business appears in the list.
  if (creating || (!params.has("step") && (!hasBusiness || params.has("new")))) {
    return <BusinessStep initial={{ name: "", website: "", color: DEFAULT_COLOR, logoUrl: null }} onSubmit={create} exitTo={hasBusiness ? "/overview" : undefined} />
  }
  if (!hasBusiness) return <Navigate to="/onboarding" replace />
  if (!params.has("step")) return <Navigate to="/overview" replace />

  return (
    <AccountProvider>
      <ToastProvider>
        <Wizard />
      </ToastProvider>
    </AccountProvider>
  )
}

/** Steps for an existing business. Stays mounted between steps, so the website keeps being read. */
function Wizard() {
  const { account } = useAccount()
  const update = useUpdateAccount()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const reading = useSiteReading()
  const [products, setProducts] = useState<ProductsState>({ drafts: [], search: "idle" })
  const [turns, setTurns] = useState<Turn[]>([])
  useSiteFindings(reading, products, setProducts)

  const asked = Number(params.get("step"))
  const step = Number.isInteger(asked) && asked >= 1 && asked <= STEPS.length ? asked : 2
  // After the products and customers steps, so it fills around what the owner saved.
  useSetupFill(reading, step >= 4)
  const go = (n: number) => navigate(`/onboarding?step=${n}`)

  async function edit({ name, website, color, logo }: Business) {
    const widget_logo_url = logo ? await uploadLogo(account.id, logo) : account.widget_logo_url
    // A different website needs a fresh search.
    if (website !== account.website_url) setProducts({ drafts: [], search: "idle" })
    await update.mutateAsync({ name, website_url: website, widget_color: color, widget_logo_url })
    go(2)
  }

  if (step === 1) {
    return <BusinessStep initial={{ name: account.name, website: account.website_url ?? "", color: account.widget_color, logoUrl: account.widget_logo_url }} onSubmit={edit} exitTo="/overview" />
  }
  if (step === 2) return <ProductsStep state={products} setState={setProducts} reading={reading} onStep={go} />
  if (step === 3) {
    const finding = reading.phase === "finding" || reading.phase === "reading" || products.search === "busy"
    return <CustomersStep suggestion={products.customers} finding={finding} onStep={go} />
  }
  if (step === 4) return <TryStep turns={turns} setTurns={setTurns} reading={reading} onStep={go} />
  return <LiveStep onStep={go} onDone={() => navigate("/overview")} />
}
