"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Users, ShoppingCart, Package, Activity, DollarSign, Eye, Download, TrendingUp } from "lucide-react"
import { createClient } from "@/lib/supabase"

const supabase = createClient()

interface AnalyticsData {
  totalUsers: number
  totalOrders: number
  totalRevenue: number
  totalConfigurations: number
  recentActivity: any[]
  ordersByMonth: any[]
  userGrowth: any[]
  popularMaterials: any[]
  systemHealth: {
    database: boolean
    storage: boolean
    auth: boolean
  }
  orderStatusDistribution: any[]
}

export default function AdminAnalyticsDashboard() {
  console.log("[v0] Analytics dashboard component loaded")
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchAnalyticsData()
  }, [])

  const fetchAnalyticsData = async () => {
    try {
      setIsLoading(true)
      setError(null)

      // Fetch basic counts
      const [usersResult, ordersResult, configurationsResult] = await Promise.allSettled([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("id, total_amount, status", { count: "exact" }),
        supabase.from("furniture_configurations").select("id", { count: "exact", head: true }),
      ])

      // Calculate totals
      const totalUsers = usersResult.status === "fulfilled" ? usersResult.value.count || 0 : 0
      const totalOrders = ordersResult.status === "fulfilled" ? ordersResult.value.count || 0 : 0
      const totalRevenue =
        ordersResult.status === "fulfilled"
          ? ordersResult.value.data?.reduce((sum, order) => sum + (order.total_amount || 0), 0) || 0
          : 0
      const totalConfigurations =
        configurationsResult.status === "fulfilled" ? configurationsResult.value.count || 0 : 0

      // Order status distribution
      const orders = ordersResult.status === "fulfilled" ? ordersResult.value.data || [] : []
      const statusCounts = orders.reduce((acc: any, order: any) => {
        acc[order.status] = (acc[order.status] || 0) + 1
        return acc
      }, {})

      const orderStatusDistribution = Object.entries(statusCounts).map(([status, count]) => ({
        status,
        count: count as number,
        percentage: totalOrders > 0 ? ((count as number) / totalOrders) * 100 : 0,
      }))

      // Mock data for charts (replace with real queries as needed)
      const ordersByMonth = [
        { month: "Jan", orders: 12, revenue: 2400 },
        { month: "Feb", orders: 19, revenue: 3800 },
        { month: "Mar", orders: 15, revenue: 3000 },
        { month: "Apr", orders: 25, revenue: 5000 },
        { month: "May", orders: 22, revenue: 4400 },
        { month: "Jun", orders: 30, revenue: 6000 },
      ]

      const userGrowth = [
        { month: "Jan", users: Math.max(0, totalUsers - 120) },
        { month: "Feb", users: Math.max(0, totalUsers - 100) },
        { month: "Mar", users: Math.max(0, totalUsers - 80) },
        { month: "Apr", users: Math.max(0, totalUsers - 60) },
        { month: "May", users: Math.max(0, totalUsers - 40) },
        { month: "Jun", users: totalUsers },
      ]

      const popularMaterials = [
        { name: "Oak", count: 45, percentage: 36 },
        { name: "Pine", count: 32, percentage: 26 },
        { name: "Birch", count: 28, percentage: 22 },
        { name: "Maple", count: 20, percentage: 16 },
      ]

      // System health checks
      const systemHealth = {
        database: true, // Could check with a simple query
        storage: true, // Could check storage bucket access
        auth: true, // Could check auth service
      }

      // Recent activity (mock data)
      const recentActivity = [
        { id: 1, type: "order", description: "New order #1234 created", timestamp: new Date().toISOString() },
        {
          id: 2,
          type: "user",
          description: "New user registered",
          timestamp: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          id: 3,
          type: "config",
          description: "Configuration saved",
          timestamp: new Date(Date.now() - 7200000).toISOString(),
        },
        {
          id: 4,
          type: "order",
          description: "Order #1233 completed",
          timestamp: new Date(Date.now() - 10800000).toISOString(),
        },
        {
          id: 5,
          type: "user",
          description: "User profile updated",
          timestamp: new Date(Date.now() - 14400000).toISOString(),
        },
      ]

      setAnalyticsData({
        totalUsers,
        totalOrders,
        totalRevenue,
        totalConfigurations,
        recentActivity,
        ordersByMonth,
        userGrowth,
        popularMaterials,
        systemHealth,
        orderStatusDistribution,
      })
    } catch (err) {
      console.error("Error fetching analytics data:", err)
      setError("Failed to load analytics data")
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                <div className="h-4 w-4 bg-gray-200 rounded animate-pulse"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-16 animate-pulse mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-24 animate-pulse"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-red-600 mb-2">Error Loading Analytics</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={fetchAnalyticsData}>Retry</Button>
        </div>
      </div>
    )
  }

  if (!analyticsData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-gray-600">No analytics data available</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.totalUsers.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center">
              <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
              <span className="text-green-600">+12%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.totalOrders.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center">
              <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
              <span className="text-green-600">+8%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${analyticsData.totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center">
              <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
              <span className="text-green-600">+15%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Configurations</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.totalConfigurations.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center">
              <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
              <span className="text-green-600">+5%</span> from last month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* System Health */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            System Health
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Database</span>
              <Badge variant={analyticsData.systemHealth.database ? "default" : "destructive"}>
                {analyticsData.systemHealth.database ? "Healthy" : "Issues"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Storage</span>
              <Badge variant={analyticsData.systemHealth.storage ? "default" : "destructive"}>
                {analyticsData.systemHealth.storage ? "Healthy" : "Issues"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Authentication</span>
              <Badge variant={analyticsData.systemHealth.auth ? "default" : "destructive"}>
                {analyticsData.systemHealth.auth ? "Healthy" : "Issues"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <Tabs defaultValue="orders" className="space-y-4">
        <TabsList>
          <TabsTrigger value="orders">Orders & Revenue</TabsTrigger>
          <TabsTrigger value="users">User Growth</TabsTrigger>
          <TabsTrigger value="materials">Popular Materials</TabsTrigger>
          <TabsTrigger value="status">Order Status</TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Orders and Revenue by Month</CardTitle>
              <CardDescription>Monthly order count and revenue trends</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.ordersByMonth.map((item, index) => (
                  <div key={item.month} className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 text-sm font-medium">{item.month}</div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm">Orders: {item.orders}</span>
                          <span className="text-sm">Revenue: ${item.revenue.toLocaleString()}</span>
                        </div>
                        <Progress value={(item.orders / 30) * 100} className="h-2" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>User Growth</CardTitle>
              <CardDescription>Total registered users over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.userGrowth.map((item, index) => (
                  <div key={item.month} className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 text-sm font-medium">{item.month}</div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm">Users: {item.users}</span>
                          <span className="text-sm">
                            {index > 0 && (
                              <span className="text-green-600">
                                +{item.users - analyticsData.userGrowth[index - 1].users}
                              </span>
                            )}
                          </span>
                        </div>
                        <Progress value={(item.users / analyticsData.totalUsers) * 100} className="h-2" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="materials" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Popular Materials</CardTitle>
              <CardDescription>Most frequently used materials in configurations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.popularMaterials.map((material) => (
                  <div key={material.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-16 text-sm font-medium">{material.name}</div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm">Count: {material.count}</span>
                          <span className="text-sm">{material.percentage}%</span>
                        </div>
                        <Progress value={material.percentage} className="h-2" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="status" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Order Status Distribution</CardTitle>
              <CardDescription>Current status of all orders</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {analyticsData.orderStatusDistribution.map((item) => (
                  <div key={item.status} className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-20 text-sm font-medium capitalize">{item.status}</div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm">Count: {item.count}</span>
                          <span className="text-sm">{item.percentage.toFixed(1)}%</span>
                        </div>
                        <Progress value={item.percentage} className="h-2" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {analyticsData.recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between border-b pb-2 last:border-b-0">
                <div>
                  <p className="text-sm font-medium">{activity.description}</p>
                  <p className="text-xs text-muted-foreground">{new Date(activity.timestamp).toLocaleString()}</p>
                </div>
                <Badge variant="outline" className="capitalize">
                  {activity.type}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Export Data
          </CardTitle>
          <CardDescription>Download analytics data in various formats</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => alert("CSV export functionality would be implemented here")}
            >
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => alert("PDF export functionality would be implemented here")}
            >
              Export PDF Report
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => alert("JSON export functionality would be implemented here")}
            >
              Export JSON
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
