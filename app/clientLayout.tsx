"use client"

import type React from "react"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { usePathname } from "next/navigation"

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const isBuilderPage = pathname === "/builder"

  return (
    <div className="min-h-screen flex flex-col">
      {!isBuilderPage && <Navbar />}
      <main className={isBuilderPage ? "h-screen" : "flex-1"}>{children}</main>
      {!isBuilderPage && <Footer />}
    </div>
  )
}

export { ClientLayout }
