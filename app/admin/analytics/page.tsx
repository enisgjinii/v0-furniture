import { hasRole } from "@/utils/role-utils"
import { redirect } from "next/navigation"
import AdminAnalyticsDashboard from "@/components/admin-analytics-dashboard"

export default async function AdminAnalyticsPage() {
  const isAdmin = await hasRole("admin")

  if (!isAdmin) {
    redirect("/")
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
        <p className="text-gray-600 mt-2">Monitor system performance and business metrics</p>
      </div>
      <AdminAnalyticsDashboard />
    </div>
  )
}
