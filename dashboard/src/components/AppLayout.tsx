import { Menu } from "@/components/icons"
import { useState } from "react"
import { Outlet, useLocation } from "react-router-dom"
import { cn } from "@/lib/utils"
import { useAccount } from "@/features/auth/AccountProvider"
import { useInboxRealtime } from "@/features/inbox/useInboxRealtime"
// import { SetupBanner } from "@/features/setup/SetupBanner"
import { BrandMark } from "./BrandMark"
import { Sidebar } from "./Sidebar"
import { Button } from "./ui/button"
import { Dialog } from "./ui/dialog"

export function AppLayout() {
  const { account } = useAccount()
  const [menuOpen, setMenuOpen] = useState(false)
  const rail = useLocation().pathname.startsWith("/inbox")
  useInboxRealtime()

  return (
    <div className="flex h-dvh flex-col">
      {/* Above everything, sidebar included. */}
      {/* Hidden for the closer redesign: its steps are about installing the website chat. A closer setup replaces it later. */}
      {/* <SetupBanner key={account.id} /> */}
      <div className="flex min-h-0 flex-1">
      {/* The inbox is three panes deep, so its nav shrinks to an icon rail to give the conversation room. */}
      <aside className={cn("hidden shrink-0 overflow-hidden transition-[width] duration-300 ease-drawer motion-reduce:transition-none lg:block", rail ? "w-[68px]" : "w-[232px]")}>
        <Sidebar compact={rail} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:py-2 lg:pr-2">
        <header className="flex items-center gap-2 border-b bg-panel px-3 py-2 lg:hidden">
          <Button variant="ghost" size="icon" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Menu />
          </Button>
          <BrandMark />
        </header>
        {/* Keyed by account so no form or filter state carries across businesses. */}
        <main key={account.id} className="min-h-0 flex-1 overflow-hidden bg-panel lg:rounded-2xl lg:border">
          <Outlet />
        </main>
      </div>
      </div>
      <Dialog side="left" className="w-full border-r-0 bg-canvas sm:w-[240px] sm:border-r"title="Menu" open={menuOpen} onOpenChange={setMenuOpen}>
        <Sidebar onNavigate={() => setMenuOpen(false)} />
      </Dialog>
    </div>
  )
}
