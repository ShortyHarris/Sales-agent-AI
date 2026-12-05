import { Plus } from "lucide-react"
import { useState } from "react"
import { Note } from "@/components/FormBits"
import { EmptyState, QueryView } from "@/components/states"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Dialog } from "@/components/ui/dialog"
import type { Tables } from "@/types/db"
import { ProductForm } from "./ProductForm"
import { ProductRow } from "./ProductRow"
import { MAX_ACTIVE_PRODUCTS, useProducts } from "./useProducts"

export function ProductsTab() {
  const query = useProducts()
  const [editing, setEditing] = useState<Tables<"products"> | "new" | null>(null)
  const activeCount = query.data?.filter((p) => p.active).length ?? 0
  const room = activeCount < MAX_ACTIVE_PRODUCTS
  const add = (
    <Button size="sm" disabled={!query.data} onClick={() => setEditing("new")}>
      <Plus />
      Add product
    </Button>
  )
  return (
    <div className="space-y-3">
      {!room && <Note>You have {activeCount} active products. The limit is {MAX_ACTIVE_PRODUCTS}. Turn one off to activate another.</Note>}
      <Card>
        <CardHeader title="Products" action={add} />
        <QueryView
          query={query}
          isEmpty={(d) => d.length === 0}
          empty={<EmptyState title="No products yet" hint="Add what you sell so the agent can recommend it." action={add} />}
        >
          {(products) => (
            <ul className="divide-y">
              {products.map((p) => (
                <ProductRow key={p.id} product={p} canActivate={room} onEdit={() => setEditing(p)} />
              ))}
            </ul>
          )}
        </QueryView>
      </Card>
      <Dialog title={editing === "new" ? "Add product" : "Edit product"} open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <ProductForm
            product={editing === "new" ? null : editing}
            canActivate={room || (editing !== "new" && editing.active)}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>
    </div>
  )
}
