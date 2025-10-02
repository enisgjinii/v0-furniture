"use client"

import type React from "react"
import { Inter } from "next/font/google"
import "./globals.css"
import { Navbar } from "@/components/navbar"
import { Footer } from "@/components/footer"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { CartProvider } from "@/contexts/cart-context"
import { I18nProvider } from "@/contexts/i18n-context"
import { usePathname } from "next/navigation"

const inter = Inter({ subsets: ["latin"] })

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const isBuilderPage = pathname === "/builder"

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <I18nProvider>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            <CartProvider>
              <div className="min-h-screen flex flex-col">
                {!isBuilderPage && <Navbar />}
                <main className={isBuilderPage ? "h-screen" : "flex-1"}>{children}</main>
                {!isBuilderPage && <Footer />}
              </div>
              <Toaster />
            </CartProvider>
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  )
}

export { ClientLayout }
