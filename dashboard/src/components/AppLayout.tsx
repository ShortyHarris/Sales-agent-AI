import { Menu } from "lucide-react"
import { useState } from "react"
import { Outlet } from "react-router-dom"
import { useAccount } from "@/features/auth/AccountProvider"
import { useInboxRealtime } from "@/features/inbox/useInboxRealtime"
import { BrandMark } from "./BrandMark"
import { Sidebar } from "./Sidebar"
import { Button } from "./ui/button"
import { Dialog } from "./ui/dialog"

export function AppLayout() {
  const { account } = useAccount()
  const [menuOpen, setMenuOpen] = useState(false)
  useInboxRealtime()

  return (
    <div className="flex h-dvh">
      <aside className="hidden w-[240px] shrink-0 border-r lg:block">
        <Sidebar />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b px-3 py-2 lg:hidden">
          <Button variant="ghost" size="icon" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
            <Menu />
          </Button>
          <BrandMark />
        </header>
        {/* Keyed by account so no form or filter state carries across businesses. */}
        <main key={account.id} className="min-h-0 flex-1">
          <Outlet />
        </main>
      </div>
      <Dialog side="left" title="Menu" open={menuOpen} onOpenChange={setMenuOpen}>
        <Sidebar onNavigate={() => setMenuOpen(false)} />
      </Dialog>
    </div>
  )
}
