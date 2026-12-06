import { Package, Pencil, Trash2 } from "lucide-react"
import { useState } from "react"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { FormError } from "@/components/FormBits"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import type { Tables } from "@/types/db"
import { goalLabel } from "./labels"
import { useDeleteProduct, useUpdateProduct } from "./useProducts"

type Props = { product: Tables<"products">; canActivate: boolean; onEdit: () => void }

export function ProductRow({ product, canActivate, onEdit }: Props) {
  const update = useUpdateProduct()
  const remove = useDeleteProduct()
  const [confirming, setConfirming] = useState(false)
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-muted">
        <Package className="size-4" />
      </span>
      <div className={cn("min-w-0 flex-1 transition-opacity duration-150", !product.active && "opacity-60")}>
        <div className="flex items-center gap-2">
          <span className="truncate font-medium">{product.name}</span>
          {product.next_step && <Badge variant="outline">{goalLabel(product.next_step)}</Badge>}
        </div>
        <p className="truncate text-muted">{[product.price_text, product.description].filter(Boolean).join(" · ") || "No details"}</p>
        <FormError error={update.error ?? remove.error} />
      </div>
      <Switch
        aria-label={`${product.name} active`}
        checked={product.active}
        disabled={update.isPending || (!product.active && !canActivate)}
        onCheckedChange={(active) => update.mutate({ id: product.id, changes: { active } })}
      />
      <Button variant="ghost" size="icon" aria-label={`Edit ${product.name}`} onClick={onEdit}>
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Delete ${product.name}`}
        disabled={remove.isPending}
        onClick={() => setConfirming(true)}
      >
        <Trash2 />
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${product.name}?`}
        description="The agent will stop recommending it. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => remove.mutate(product.id)}
      />
    </li>
  )
}
