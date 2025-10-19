import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { CartProvider } from "@/contexts/cart-context"
import { I18nProvider } from "@/contexts/i18n-context"
import ClientLayout from "./clientLayout"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "MojMizar - Custom Furniture Builder",
  description: "Design and order custom furniture with MojMizar's 3D builder",
  generator: "v0.app",
  icons: {
    icon: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/logo_moj_mizar.png",
    shortcut: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/logo_moj_mizar.png",
    apple: "https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/landing/logo_moj_mizar.png",
  },
}

// Updated to use ClientLayout component for conditional rendering
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <I18nProvider>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            <CartProvider>
              <ClientLayout>{children}</ClientLayout>
              <Toaster />
            </CartProvider>
          </ThemeProvider>
        </I18nProvider>
      </body>
    </html>
  )
}
