"use client"

import { Suspense } from "react"
import AdminAnalyticsDashboard from "@/components/admin-analytics-dashboard"

export default function AdminAnalyticsPage() {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
        <p className="text-gray-600 mt-2">Monitor system performance and user activity</p>
      </div>

      <Suspense
        fallback={
          <div className="animate-pulse space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        }
      >
        <AdminAnalyticsDashboard />
      </Suspense>
    </div>
  )
}
