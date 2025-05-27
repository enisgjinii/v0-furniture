"use client"

import { useState, useEffect } from "react"
import { hasRole } from "@/utils/role-utils"
import { useRouter } from "next/navigation"

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true)
  const [hasAccess, setHasAccess] = useState(false)
  const router = useRouter()

  useEffect(() => {
    let mounted = true

    const checkAccess = async () => {
      try {
        const isAdmin = await hasRole("admin")

        if (!mounted) return

        if (!isAdmin) {
          router.push("/")
          return
        }

        setHasAccess(true)
      } catch (error) {
        console.error("Error checking admin access:", error)
        if (mounted) {
          router.push("/")
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    checkAccess()

    return () => {
      mounted = false
    }
  }, [router])

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!hasAccess) {
    return null // Will redirect
  }

  // ... rest of admin dashboard content
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>
      {/* Add your admin dashboard content here */}
    </div>
  )
}
