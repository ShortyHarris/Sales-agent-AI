import type { ReactNode } from "react"
import { BrandMark } from "@/components/BrandMark"
import { Card } from "@/components/ui/card"

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-surface px-4 py-16">
      <BrandMark />
      <Card className="mt-6 w-full max-w-md rounded-2xl p-6">
        <h1 className="mb-4 text-lg font-semibold">{title}</h1>
        {children}
      </Card>
    </div>
  )
}
