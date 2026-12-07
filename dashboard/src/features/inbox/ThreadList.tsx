import { Check, Inbox, Search } from "@/components/icons"
import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { ThreadRow } from "./ThreadRow"
import { useDebounced } from "./useDebounced"
import { useHasConversations } from "./useHasConversations"
import { useThreads, type InboxTab } from "./useThreads"

const tabs: { id: InboxTab; label: string; empty: string; hint: string }[] = [
  { id: "all", label: "All", empty: "No conversations yet", hint: "Every chat with a visitor is listed here." },
  { id: "leads", label: "Leads", empty: "No leads yet", hint: "Visitors who share an email or phone number are listed here." },
  { id: "hot", label: "Hot", empty: "No hot leads yet", hint: "Hot leads are people who fit and are ready to talk." },
  { id: "warm", label: "Warm", empty: "No warm leads yet", hint: "Warm leads fit but are still deciding." },
  { id: "cold", label: "Cold", empty: "No cold conversations", hint: "Cold means a weak fit or just browsing." },
  { id: "human", label: "Needs human", empty: "Nothing needs you", hint: "Chats your agent hands over to you will show up here." },
  { id: "closed", label: "Closed", empty: "No closed conversations", hint: "Conversations you close are kept here." },
]

const PAGE = 50

export function ThreadList({ selectedId }: { selectedId: string | undefined }) {
  const [params] = useSearchParams()
  // A link such as /inbox?tab=hot opens on that filter.
  const [tab, setTab] = useState<InboxTab>(() => tabs.find((t) => t.id === params.get("tab"))?.id ?? "all")
  const [search, setSearch] = useState("")
  const [limit, setLimit] = useState(PAGE)
  const term = useDebounced(search.trim(), 300)
  const query = useThreads(tab, term, limit)
  const hasAny = useHasConversations()
  const active = tabs.find((t) => t.id === tab) ?? tabs[0]!

  const showTab = (next: InboxTab) => {
    setTab(next)
    setLimit(PAGE)
  }

  function emptyList() {
    if (term)
      return (
        <EmptyState
          icon={Search}
          title="No matches"
          hint={tab === "all" ? `No name, email or phone matches “${term}”.` : `Nothing under ${active.label} matches “${term}”.`}
          action={
            <>
              {tab !== "all" && (
                <Button size="sm" onClick={() => showTab("all")}>
                  Search all
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => setSearch("")}>
                Clear search
              </Button>
            </>
          }
        />
      )
    // On a wide screen the empty pane beside the list carries the way forward.
    if (hasAny === false)
      return (
        <EmptyState
          title={active.empty}
          hint={active.hint}
          action={
            <Button asChild size="sm" className="md:hidden">
              <Link to="/settings/install">Install widget</Link>
            </Button>
          }
        />
      )
    return (
      <EmptyState
        icon={tab === "human" ? Check : Inbox}
        tone={tab === "human" ? "done" : "neutral"}
        title={active.empty}
        hint={active.hint}
        action={
          tab !== "all" && (
            <Button size="sm" variant="outline" onClick={() => showTab("all")}>
              Show all conversations
            </Button>
          )
        }
      />
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-2.5 border-b p-3">
        <h1 className="type-heading">Inbox</h1>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input type="search" className="pl-9" aria-label="Search by name, email or phone" placeholder="Search name, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              onClick={() => showTab(t.id)}
              className={cn("rounded-full px-2.5 py-1 text-xs font-medium transition-[transform,background-color,color] duration-150 motion-safe:active:scale-[0.97]", tab === t.id ? "bg-accent text-accent-fg" : "text-muted hover:bg-surface")}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <QueryView
          query={query}
          rows={6}
          isEmpty={(d) => d.length === 0}
          empty={emptyList()}
        >
          {(threads) => (
            <>
              <ul className="space-y-0.5 p-2">
                {threads.map((thread) => (
                  <ThreadRow key={thread.id} thread={thread} selected={thread.id === selectedId} />
                ))}
              </ul>
              {threads.length >= limit && (
                <div className="p-3 text-center">
                  <Button variant="outline" size="sm" onClick={() => setLimit(limit + PAGE)}>
                    Load more
                  </Button>
                </div>
              )}
            </>
          )}
        </QueryView>
      </div>
    </div>
  )
}
