import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { FormError } from "@/components/FormBits"
import { MoreHorizontal, Package } from "@/components/icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { useAccount } from "@/features/auth/AccountProvider"
import { cn } from "@/lib/utils"
import type { Tables } from "@/types/db"
import { Ring } from "./knowledge/bits"
import { availabilityLabel, goalLabel } from "./labels"
import { useDeleteProduct, useUpdateProduct } from "./useProducts"

type Props = { product: Tables<"products">; canActivate: boolean; onEdit: () => void; coverage?: { done: number; total: number } }

export function ProductRow({ product, canActivate, onEdit, coverage }: Props) {
  const { account } = useAccount()
  const navigate = useNavigate()
  const update = useUpdateProduct()
  const remove = useDeleteProduct()
  const [confirming, setConfirming] = useState(false)
  const train = `/agent/knowledge?product=${product.id}&view=sources`
  // What would stop the agent selling it, in the owner's words.
  const missing = [
    !product.price_text && "a price",
    !product.audience && "who it is for",
    (product.next_step ?? account.sales_goal) === "checkout" && !product.checkout_url && "a buy link",
  ].filter(Boolean)

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span aria-hidden className="hidden size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-muted sm:flex">
        <Package className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={onEdit} className={cn("block w-full rounded text-left transition-opacity duration-150 hover:underline", !product.active && "opacity-60")}>
          <span className="block break-words font-medium">{product.name}</span>
          <span className="block truncate text-muted">{[product.price_text, product.audience, product.description].filter(Boolean).join(" · ") || "No details yet"}</span>
        </button>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 empty:hidden">
          <Badge variant={product.active ? "success" : "default"}>{product.active ? "Active" : "Inactive"}</Badge>
          {product.availability !== "available" && <Badge variant={product.availability === "unavailable" ? "danger" : product.availability === "limited" ? "warning" : "info"}>{availabilityLabel(product.availability)}</Badge>}
          {product.next_step && <Badge variant="outline">{goalLabel(product.next_step)}</Badge>}
          {product.active && missing.length > 0 && (
            <button type="button" onClick={onEdit} className="rounded text-[13px] font-medium text-warning underline-offset-4 hover:underline">
              Add {new Intl.ListFormat("en-GB").format(missing as string[])}
            </button>
          )}
        </div>
        <FormError error={update.error ?? remove.error} />
      </div>
      {coverage && product.active && (
        <button type="button" onClick={() => navigate(train)} className="hidden items-center gap-2 rounded-lg p-1 text-xs text-muted transition-colors duration-150 hover:text-brand md:flex">
          <Ring value={coverage.total ? coverage.done / coverage.total : 0} size={28} stroke={4}>
            <span className="sr-only">Train {product.name}: </span>
          </Ring>
          <span className="tabular-nums">{Math.round(coverage.done)} of {coverage.total} topics</span>
        </button>
      )}
      <span className="mt-2 flex">
        <Switch
          aria-label={`${product.name} active`}
          checked={product.active}
          disabled={update.isPending || (!product.active && !canActivate)}
          onCheckedChange={(active) => update.mutate({ id: product.id, changes: { active } })}
        />
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Actions for ${product.name}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onSelect={onEdit}>Edit</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => navigate(train)}>Train this product</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-danger" disabled={remove.isPending} onSelect={() => setConfirming(true)}>
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete ${product.name}?`}
        description="The agent will stop recommending it. Pages and files you added for it stay and then count for your whole business, so check them for old prices. This cannot be undone."
        confirmLabel="Delete"
        onConfirm={() => remove.mutate(product.id)}
      />
    </li>
  )
}
