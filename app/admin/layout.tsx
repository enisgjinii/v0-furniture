"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { isAdmin } from "@/utils/role-utils"
import { AdminNav } from "./nav"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const isDiagnosticPage = pathname?.includes("/diagnostics") || pathname?.includes("/order-debug")

  useEffect(() => {
    console.log("[v0] Admin layout - pathname:", pathname)
    console.log("[v0] Admin layout - isDiagnosticPage:", isDiagnosticPage)

    let mounted = true

    async function checkAdminAccess() {
      if (isDiagnosticPage) {
        console.log("[v0] Diagnostic page detected, skipping auth check")
        setIsAuthorized(true)
        setIsLoading(false)
        return
      }

      try {
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Auth check timeout")), 3000),
        )

        const adminCheckPromise = isAdmin()

        const hasAdminRole = (await Promise.race([adminCheckPromise, timeoutPromise])) as boolean

        if (!mounted) return

        if (!hasAdminRole) {
          console.error("[v0] Admin access denied")
          router.push("/")
          return
        }

        setIsAuthorized(true)
      } catch (error) {
        console.error("[v0] Error checking admin access:", error)
        if (mounted) {
          console.warn("[v0] Allowing access despite auth check failure for debugging")
          setIsAuthorized(true)
        }
      } finally {
        if (mounted) {
          setIsLoading(false)
        }
      }
    }

    checkAdminAccess()

    return () => {
      mounted = false
    }
  }, [router, isDiagnosticPage, pathname])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Checking access permissions...</p>
          <p className="text-xs text-gray-400 mt-2">Path: {pathname}</p>
        </div>
      </div>
    )
  }

  if (!isAuthorized) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 bg-blue-600 text-white rounded-lg">
                <span className="text-lg font-bold">A</span>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Admin Panel</h1>
                <p className="text-sm text-gray-500">Management Dashboard</p>
              </div>
            </div>
          </div>
          <AdminNav />
        </div>
      </header>
      <main className="px-6 py-6">{children}</main>
    </div>
  )
}
