import { Package, Plus, Upload } from "@/components/icons"
import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Note } from "@/components/FormBits"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Dialog } from "@/components/ui/dialog"
import type { Tables } from "@/types/db"
import { ImportProducts } from "./ImportProducts"
import { ProductForm } from "./ProductForm"
import { ProductRow } from "./ProductRow"
import { useDocs } from "./knowledge/hooks"
import { scopeCoverage } from "./knowledge/model"
import { MAX_ACTIVE_PRODUCTS, useProducts } from "./useProducts"

export function ProductsTab() {
  const query = useProducts()
  const docs = useDocs().data ?? []
  // The target outlives `open`, so the form stays put while the dialog animates out.
  const [editing, setEditing] = useState<Tables<"products"> | "new">("new")
  const [open, setOpen] = useState(false)
  const [importing, setImporting] = useState(false)
  const edit = (target: Tables<"products"> | "new") => {
    setEditing(target)
    setOpen(true)
  }
  // "?add=1" (from the setup list) opens the form straight away, once the products are known.
  const [params, setParams] = useSearchParams()
  const asked = params.has("add") && Boolean(query.data)
  useEffect(() => {
    if (!asked) return
    setEditing("new")
    setOpen(true)
    setParams({}, { replace: true })
  }, [asked, setParams])
  const activeCount = query.data?.filter((p) => p.active).length ?? 0
  const room = activeCount < MAX_ACTIVE_PRODUCTS
  // With nothing listed, the empty state holds the buttons, so the header does not repeat them.
  const none = query.data?.length === 0
  const add = !none && (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" disabled={!query.data} onClick={() => setImporting(true)}>
        <Upload />
        Import
      </Button>
      <Button size="sm" disabled={!query.data} onClick={() => edit("new")}>
        <Plus />
        Add product
      </Button>
    </div>
  )
  return (
    <div className="max-w-[960px] space-y-3">
        {!room && <Note>You have {activeCount} active products. The limit is {MAX_ACTIVE_PRODUCTS}. Turn one off to activate another.</Note>}
        <Card>
          <CardHeader title={query.data && !none ? `${activeCount} of ${MAX_ACTIVE_PRODUCTS} active` : "Your products"} action={add} />
          <QueryView
            query={query}
            isEmpty={(d) => d.length === 0}
            empty={
              <EmptyState
                icon={Package}
                title="Add the first thing you sell"
                hint="Your agent uses your products to recommend the right one and quote its price."
                action={
                  <>
                    <Button size="sm" onClick={() => edit("new")}>Add product</Button>
                    <Button size="sm" variant="outline" onClick={() => setImporting(true)}>Import from website or CSV</Button>
                  </>
                }
              />
            }
          >
            {(products) => (
              <ul className="divide-y">
                {products.map((p) => (
                  <ProductRow key={p.id} product={p} canActivate={room} onEdit={() => edit(p)} coverage={scopeCoverage(docs, p.id, p)} />
                ))}
              </ul>
            )}
          </QueryView>
        </Card>
      <Dialog title={editing === "new" ? "Add product" : "Edit product"} open={open} onOpenChange={setOpen} keepOpen>
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? null : editing}
          canActivate={room || (editing !== "new" && editing.active)}
          onDone={() => setOpen(false)}
        />
      </Dialog>
      <Dialog title="Import products" description="Find products on your website, or upload a CSV file. You review them before anything is added." open={importing} onOpenChange={setImporting}>
        {importing && <ImportProducts room={Math.max(0, MAX_ACTIVE_PRODUCTS - activeCount)} onDone={() => setImporting(false)} />}
      </Dialog>
    </div>
  )
}
