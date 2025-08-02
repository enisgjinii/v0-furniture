"use client"

import { useEffect, useState } from "react"
import { isAdmin } from "@/utils/role-utils"
import AdminAnalyticsDashboard from "@/components/admin-analytics-dashboard"

export default function AdminAnalyticsPage() {
  const [hasAccess, setHasAccess] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function checkAccess() {
      try {
        const adminAccess = await isAdmin()
        setHasAccess(adminAccess)
      } catch (error) {
        console.error("Error checking admin access:", error)
        setHasAccess(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkAccess()
  }, [])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  if (!hasAccess) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Restricted</h1>
          <p className="text-gray-600">You need admin privileges to view analytics data.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
        <p className="text-gray-600 mt-2">Monitor system performance and user activity</p>
      </div>
      <AdminAnalyticsDashboard />
    </div>
  )
}
