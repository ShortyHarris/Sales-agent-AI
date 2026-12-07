import { cn } from "@/lib/utils"

/**
 * Classes for a label that folds away when the sidebar becomes an icon rail.
 * It stays mounted so width, margin and opacity can ease together instead of popping.
 */
export const railLabel = (compact?: boolean, margin = "ml-2.5") =>
  cn(
    "overflow-hidden whitespace-nowrap transition-[max-width,margin,opacity] duration-300 ease-drawer motion-reduce:transition-none",
    compact ? "ml-0 max-w-0 opacity-0" : cn(margin, "max-w-[180px] opacity-100"),
  )
