"use client"

import type React from "react"
import "./globals.css"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { Toaster } from "@/components/ui/sonner"

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      <div className="min-h-screen flex flex-col">
        <div className="builder-hide-nav">
          <Navbar />
        </div>
        <main className="flex-1">{children}</main>
        <div className="builder-hide-nav">
          <Footer />
        </div>
      </div>
      <Toaster />
      <style jsx global>{`
        .builder-page .builder-hide-nav {
          display: none;
        }
      `}</style>
    </>
  )
}
