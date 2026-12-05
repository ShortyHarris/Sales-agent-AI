import { Pencil, Trash2 } from "lucide-react"
import { FormError } from "@/components/FormBits"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import type { Tables } from "@/types/db"
import { goalLabel } from "./labels"
import { useDeleteProduct, useUpdateProduct } from "./useProducts"

type Props = { product: Tables<"products">; canActivate: boolean; onEdit: () => void }

export function ProductRow({ product, canActivate, onEdit }: Props) {
  const update = useUpdateProduct()
  const remove = useDeleteProduct()
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1 basis-48">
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
        onClick={() => window.confirm(`Delete ${product.name}?`) && remove.mutate(product.id)}
      >
        <Trash2 />
      </Button>
    </li>
  )
}
