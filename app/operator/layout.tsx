import type React from "react"
import { OperatorNav } from "@/components/operator/nav"

export default function OperatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex">
      <OperatorNav />
      <main className="flex-1 p-4">{children}</main>
    </div>
  )
}
