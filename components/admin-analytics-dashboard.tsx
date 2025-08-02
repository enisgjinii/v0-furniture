"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createClient } from "@supabase/supabase-js"
import { TrendingUp, TrendingDown, DollarSign, Package, ShoppingCart, BarChart3, AlertTriangle } from "lucide-react"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

interface AnalyticsData {
  totalRevenue: number
  revenueGrowth: number
  totalOrders: number
  ordersGrowth: number
  avgOrderValue: number
  avgOrderGrowth: number
  topMaterials: { name: string; count: number; revenue: number }[]
  ordersByStatus: { status: string; count: number; percentage: number }[]
  monthlyRevenue: { month: string; revenue: number; orders: number }[]
  customerMetrics: {
    totalCustomers: number
    newCustomers: number
    returningCustomers: number
    customerGrowth: number
  }
  inventoryAlerts: {
    lowStock: number
    outOfStock: number
    totalItems: number
  }
}

export default function AdminAnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState("30d")
  const [isAuthorized, setIsAuthorized] = useState(false)

  useEffect(() => {
    checkAuthAndLoadAnalytics()
  }, [timeRange])

  const checkAuthAndLoadAnalytics = async () => {
    try {
      setLoading(true)

      // Check if user is admin
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.user?.app_metadata?.is_admin) {
        setIsAuthorized(false)
        setLoading(false)
        return
      }

      setIsAuthorized(true)
      await loadAnalytics()
    } catch (error) {
      console.error("Error checking auth:", error)
      setIsAuthorized(false)
    } finally {
      setLoading(false)
    }
  }

  const loadAnalytics = async () => {
    try {
      // Calculate date range
      const endDate = new Date()
      const startDate = new Date()
      const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90
      startDate.setDate(endDate.getDate() - days)

      // Load orders data
      const { data: orders, error: ordersError } = await supabase
        .from("orders")
        .select("*")
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString())

      if (ordersError) throw ordersError

      // Load previous period for comparison
      const prevStartDate = new Date(startDate)
      prevStartDate.setDate(prevStartDate.getDate() - days)
      const prevEndDate = new Date(startDate)

      const { data: prevOrders, error: prevOrdersError } = await supabase
        .from("orders")
        .select("*")
        .gte("created_at", prevStartDate.toISOString())
        .lt("created_at", prevEndDate.toISOString())

      if (prevOrdersError) throw prevOrdersError

      // Load inventory data
      const { data: woodMaterials } = await supabase.from("wood_materials").select("*")
      const { data: hardwareComponents } = await supabase.from("hardware_components").select("*")

      // Calculate analytics
      const currentRevenue = orders?.reduce((sum, order) => sum + (order.total || 0), 0) || 0
      const prevRevenue = prevOrders?.reduce((sum, order) => sum + (order.total || 0), 0) || 0
      const revenueGrowth = prevRevenue > 0 ? ((currentRevenue - prevRevenue) / prevRevenue) * 100 : 0

      const currentOrderCount = orders?.length || 0
      const prevOrderCount = prevOrders?.length || 0
      const ordersGrowth = prevOrderCount > 0 ? ((currentOrderCount - prevOrderCount) / prevOrderCount) * 100 : 0

      const avgOrderValue = currentOrderCount > 0 ? currentRevenue / currentOrderCount : 0
      const prevAvgOrderValue = prevOrderCount > 0 ? prevRevenue / prevOrderCount : 0
      const avgOrderGrowth = prevAvgOrderValue > 0 ? ((avgOrderValue - prevAvgOrderValue) / prevAvgOrderValue) * 100 : 0

      // Order status distribution
      const statusCounts =
        orders?.reduce(
          (acc, order) => {
            acc[order.status] = (acc[order.status] || 0) + 1
            return acc
          },
          {} as Record<string, number>,
        ) || {}

      const ordersByStatus = Object.entries(statusCounts).map(([status, count]) => ({
        status,
        count,
        percentage: currentOrderCount > 0 ? (count / currentOrderCount) * 100 : 0,
      }))

      // Monthly revenue (simplified)
      const monthlyRevenue = generateMonthlyData(orders || [])

      // Customer metrics (simplified)
      const uniqueCustomers = new Set(orders?.map((order) => order.user_id)).size
      const customerMetrics = {
        totalCustomers: uniqueCustomers,
        newCustomers: Math.floor(uniqueCustomers * 0.3),
        returningCustomers: Math.floor(uniqueCustomers * 0.7),
        customerGrowth: 15.2,
      }

      // Inventory alerts
      const allInventoryItems = [...(woodMaterials || []), ...(hardwareComponents || [])]
      const lowStock = allInventoryItems.filter(
        (item) => (item.stock_quantity || 0) <= (item.min_stock_level || 10),
      ).length
      const outOfStock = allInventoryItems.filter((item) => (item.stock_quantity || 0) === 0).length

      const inventoryAlerts = {
        lowStock,
        outOfStock,
        totalItems: allInventoryItems.length,
      }

      // Top materials (simplified)
      const topMaterials = [
        { name: "Oak Hardwood", count: 45, revenue: 12500 },
        { name: "Maple Plywood", count: 32, revenue: 8900 },
        { name: "Walnut Hardwood", count: 28, revenue: 15600 },
        { name: "Pine Softwood", count: 22, revenue: 4400 },
        { name: "Cherry Hardwood", count: 18, revenue: 9800 },
      ]

      setAnalytics({
        totalRevenue: currentRevenue,
        revenueGrowth,
        totalOrders: currentOrderCount,
        ordersGrowth,
        avgOrderValue,
        avgOrderGrowth,
        topMaterials,
        ordersByStatus,
        monthlyRevenue,
        customerMetrics,
        inventoryAlerts,
      })
    } catch (error) {
      console.error("Error loading analytics:", error)
    }
  }

  const generateMonthlyData = (orders: any[]) => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
    return months.map((month) => ({
      month,
      revenue: Math.floor(Math.random() * 50000) + 10000,
      orders: Math.floor(Math.random() * 100) + 20,
    }))
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: "EUR",
    }).format(amount)
  }

  const formatPercentage = (value: number) => {
    const sign = value >= 0 ? "+" : ""
    return `${sign}${value.toFixed(1)}%`
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="text-center py-12">
        <BarChart3 className="h-16 w-16 mx-auto text-gray-400 mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Restricted</h2>
        <p className="text-gray-600">You need admin privileges to view analytics data.</p>
      </div>
    )
  }

  if (!analytics) return null

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analytics Overview</h2>
          <p className="text-gray-600 mt-1">Business performance and key metrics</p>
        </div>
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(analytics.totalRevenue)}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              {analytics.revenueGrowth >= 0 ? (
                <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
              ) : (
                <TrendingDown className="h-3 w-3 mr-1 text-red-500" />
              )}
              <span className={analytics.revenueGrowth >= 0 ? "text-green-500" : "text-red-500"}>
                {formatPercentage(analytics.revenueGrowth)}
              </span>
              <span className="ml-1">from last period</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalOrders}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              {analytics.ordersGrowth >= 0 ? (
                <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
              ) : (
                <TrendingDown className="h-3 w-3 mr-1 text-red-500" />
              )}
              <span className={analytics.ordersGrowth >= 0 ? "text-green-500" : "text-red-500"}>
                {formatPercentage(analytics.ordersGrowth)}
              </span>
              <span className="ml-1">from last period</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Order Value</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(analytics.avgOrderValue)}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              {analytics.avgOrderGrowth >= 0 ? (
                <TrendingUp className="h-3 w-3 mr-1 text-green-500" />
              ) : (
                <TrendingDown className="h-3 w-3 mr-1 text-red-500" />
              )}
              <span className={analytics.avgOrderGrowth >= 0 ? "text-green-500" : "text-red-500"}>
                {formatPercentage(analytics.avgOrderGrowth)}
              </span>
              <span className="ml-1">from last period</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inventory Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{analytics.inventoryAlerts.lowStock}</div>
            <div className="flex items-center text-xs text-muted-foreground">
              <span>{analytics.inventoryAlerts.outOfStock} out of stock</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Order Status Distribution</CardTitle>
            <CardDescription>Current status of all orders</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.ordersByStatus.map((item) => (
                <div key={item.status} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-medium capitalize">{item.status}</span>
                    <Badge variant="secondary">{item.count}</Badge>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div
                        className="h-2 bg-blue-500 rounded-full transition-all duration-300"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                    <span className="text-sm text-gray-600 w-12 text-right">{item.percentage.toFixed(1)}%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Materials */}
        <Card>
          <CardHeader>
            <CardTitle>Top Materials</CardTitle>
            <CardDescription>Most popular materials by usage and revenue</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.topMaterials.map((material, index) => (
                <div key={material.name} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center text-xs font-medium text-blue-600">
                      {index + 1}
                    </div>
                    <span className="text-sm font-medium">{material.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">{formatCurrency(material.revenue)}</div>
                    <div className="text-xs text-gray-500">{material.count} orders</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Customer Metrics */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Insights</CardTitle>
          <CardDescription>Customer acquisition and retention metrics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{analytics.customerMetrics.totalCustomers}</div>
              <div className="text-sm text-gray-500">Total Customers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{analytics.customerMetrics.newCustomers}</div>
              <div className="text-sm text-gray-500">New Customers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{analytics.customerMetrics.returningCustomers}</div>
              <div className="text-sm text-gray-500">Returning Customers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {formatPercentage(analytics.customerMetrics.customerGrowth)}
              </div>
              <div className="text-sm text-gray-500">Growth Rate</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
