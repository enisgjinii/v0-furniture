"use client"

import type React from "react"
import { Inter } from "next/font/google"
import "./globals.css"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"

const inter = Inter({ subsets: ["latin"] })

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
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
        </ThemeProvider>
        <style jsx global>{`
          .builder-page .builder-hide-nav {
            display: none;
          }
        `}</style>
      </body>
    </html>
  )
}
