// Step 3, over two screens: what a good chat ends in, then who is worth your time.
import * as RadioGroup from "@radix-ui/react-radio-group"
import { useId, useState, type TextareaHTMLAttributes } from "react"
import { MessageCircle, MessageSquare, Package, UserPlus } from "@/components/icons"
import { QueryView } from "@/components/states"
import { GOALS } from "@/features/agent/labels"
import { useLeadSetup, useSaveLeadSetup, type LeadSetup } from "@/features/agent/leads/useLeadSetup"
import { useAccount } from "@/features/auth/AccountProvider"
import { AuthField } from "@/features/auth/AuthParts"
import { useUser } from "@/features/auth/AuthProvider"
import { useUpdateAccount } from "@/features/auth/useUpdateAccount"
import { errorMessage, normaliseUrl } from "@/lib/format"
import { Shell } from "./Shell"

const GOAL_ICONS = { checkout: Package, book_call: MessageCircle, signup: UserPlus, callback: MessageSquare }

type Props = { onStep: (step: number) => void }

export function CustomersStep(props: Props) {
  const query = useLeadSetup()
  // The form starts from what is saved, so it waits for it.
  if (query.data) return <CustomersForm setup={query.data} {...props} />
  return (
    <div className="mx-auto max-w-md pt-24">
      <QueryView query={query}>{() => null}</QueryView>
    </div>
  )
}

/** The text box twin of AuthField. */
function Area({ label, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const id = useId()
  return (
    <div className="rounded-xl border border-solid border-hairline bg-white px-4 py-2.5 transition-[border-color,box-shadow] focus-within:border-brand focus-within:ring-1 focus-within:ring-brand">
      <label htmlFor={id} className="block text-[12px] font-semibold text-ink-muted">
        {label}
      </label>
      <textarea id={id} rows={2} maxLength={600} className="block w-full resize-none border-0 bg-transparent p-0 text-[16px] leading-6 text-ink-strong !outline-none placeholder:text-ink-muted/60" {...props} />
    </div>
  )
}

function CustomersForm({ setup, onStep }: Props & { setup: LeadSetup }) {
  const { account } = useAccount()
  const user = useUser()
  const update = useUpdateAccount()
  const save = useSaveLeadSetup(setup.segments.flatMap((s) => (s.id ? [s.id] : [])))
  const [screen, setScreen] = useState<"goal" | "who">("goal")
  const [goal, setGoal] = useState(account.sales_goal)
  const [booking, setBooking] = useState(account.booking_link ?? "")
  const [signup, setSignup] = useState(account.signup_link ?? "")
  const [phone, setPhone] = useState(account.business_phone ?? "")
  const [serve, setServe] = useState(setup.settings.who_we_serve)
  const [turnAway, setTurnAway] = useState(setup.settings.turn_away)
  const [email, setEmail] = useState(setup.settings.alert_emails[0] ?? user.email ?? "")
  const [error, setError] = useState<string | null>(null)

  async function saveGoal() {
    setError(null)
    const bookingUrl = booking.trim() ? normaliseUrl(booking) : null
    const signupUrl = signup.trim() ? normaliseUrl(signup) : null
    if (goal === "book_call" && booking.trim() && !bookingUrl) return setError("Check the booking link.")
    if (goal === "signup" && signup.trim() && !signupUrl) return setError("Check the sign-up link.")
    try {
      await update.mutateAsync({
        sales_goal: goal,
        ...(goal === "book_call" && { booking_link: bookingUrl }),
        ...(goal === "signup" && { signup_link: signupUrl }),
        ...(goal === "callback" && { business_phone: phone.trim() || null }),
      })
      setScreen("who")
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  async function saveWho() {
    setError(null)
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Check the email address.")
    try {
      const others = setup.settings.alert_emails.slice(1)
      await save.mutateAsync({
        settings: { ...setup.settings, who_we_serve: serve, turn_away: turnAway, alert_emails: email.trim() ? [email.trim(), ...others] : others },
        segments: setup.segments,
      })
      onStep(4)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  if (screen === "goal") {
    return (
      <Shell
        key="goal"
        step={3}
        within={0.5}
        title="What should a good chat end in?"
        subtitle="Pick one. Your agent steers interested visitors towards it."
        exitTo="/overview"
        onBack={() => onStep(2)}
        onSkip={() => onStep(4)}
        onNext={() => void saveGoal()}
        busy={update.isPending}
        nextLabel={update.isPending ? "Saving" : "Continue"}
        error={error}
      >
        <RadioGroup.Root aria-label="Main goal" value={goal} onValueChange={setGoal} className="grid gap-3 sm:grid-cols-2">
          {GOALS.map((option) => {
            const Icon = GOAL_ICONS[option.value]
            return (
              <RadioGroup.Item
                key={option.value}
                value={option.value}
                className="flex w-full cursor-pointer flex-row-reverse items-center gap-4 sm:flex-col-reverse sm:items-start sm:gap-5 rounded-2xl border border-solid border-hairline bg-white p-4 text-left transition-[border-color,box-shadow,transform] hover:border-ink-strong data-[state=checked]:border-brand data-[state=checked]:bg-sky/40 data-[state=checked]:ring-1 data-[state=checked]:ring-brand motion-safe:active:scale-[0.99]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold text-ink-strong">{option.label}</span>
                  <span className="block text-[14px] text-ink-muted">{option.description}</span>
                </span>
                <Icon aria-hidden className="size-8 shrink-0 text-brand" />
              </RadioGroup.Item>
            )
          })}
        </RadioGroup.Root>
        {goal === "book_call" && <AuthField label="Booking link (optional)" inputMode="url" placeholder="calendly.com/you" value={booking} onChange={(e) => setBooking(e.target.value)} />}
        {goal === "signup" && <AuthField label="Sign-up link (optional)" inputMode="url" placeholder="example.com/signup" value={signup} onChange={(e) => setSignup(e.target.value)} />}
        {goal === "callback" && <AuthField label="Business phone (optional)" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}
        {goal === "checkout" && <p className="m-0 text-[14px] text-ink-muted">Add your pricing page under Behaviour, or a checkout link on each product, once you are in the dashboard.</p>}
      </Shell>
    )
  }

  return (
    <Shell
      key="who"
      step={3}
      title="Who are your customers?"
      subtitle="Your agent uses this to spot serious buyers and tell you about them."
      exitTo="/overview"
      onBack={() => setScreen("goal")}
      onSkip={() => onStep(4)}
      onNext={() => void saveWho()}
      busy={save.isPending}
      nextLabel={save.isPending ? "Saving" : "Continue"}
      error={error}
    >
      <Area label="Who do you serve?" placeholder="Small businesses with 5 to 50 staff in Lusaka" value={serve} onChange={(e) => setServe(e.target.value)} />
      <Area label="Who do you turn away? (optional)" placeholder="Students looking for free work" value={turnAway} onChange={(e) => setTurnAway(e.target.value)} />
      <AuthField label="Send hot leads to" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
    </Shell>
  )
}
