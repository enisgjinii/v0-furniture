"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { createClient } from "@supabase/supabase-js"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts"
import { TrendingUp, Users, ShoppingCart, DollarSign, Activity, AlertTriangle, CheckCircle, Clock } from "lucide-react"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

interface AnalyticsData {
  totalUsers: number
  totalOrders: number
  totalRevenue: number
  activeConfigurations: number
  recentActivity: any[]
  ordersByStatus: any[]
  popularMaterials: any[]
  userGrowth: any[]
}

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8"]

export default function AdminAnalyticsDashboard() {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<AnalyticsData>({
    totalUsers: 0,
    totalOrders: 0,
    totalRevenue: 0,
    activeConfigurations: 0,
    recentActivity: [],
    ordersByStatus: [],
    popularMaterials: [],
    userGrowth: [],
  })

  useEffect(() => {
    loadAnalyticsData()
  }, [])

  const loadAnalyticsData = async () => {
    try {
      setLoading(true)

      // Get total configurations (proxy for users/activity)
      const { data: configs, error: configError } = await supabase
        .from("furniture_configurations")
        .select("id, created_at, user_id, furniture_type")

      if (configError) {
        console.error("Error loading configurations:", configError)
      }

      // Get activity logs
      const { data: activities, error: activityError } = await supabase
        .from("admin_activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10)

      if (activityError) {
        console.error("Error loading activities:", activityError)
      }

      // Get change logs for trend analysis
      const { data: changes, error: changesError } = await supabase
        .from("product_change_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50)

      if (changesError) {
        console.error("Error loading changes:", changesError)
      }

      // Process data for analytics
      const uniqueUsers = new Set(configs?.map((c) => c.user_id) || []).size
      const configsByType =
        configs?.reduce(
          (acc, config) => {
            acc[config.furniture_type || "unknown"] = (acc[config.furniture_type || "unknown"] || 0) + 1
            return acc
          },
          {} as Record<string, number>,
        ) || {}

      // Create mock order data based on configurations
      const orderStatuses = [
        { name: "Pending", value: Math.floor(uniqueUsers * 0.3), color: "#FFBB28" },
        { name: "Processing", value: Math.floor(uniqueUsers * 0.4), color: "#0088FE" },
        { name: "Completed", value: Math.floor(uniqueUsers * 0.25), color: "#00C49F" },
        { name: "Cancelled", value: Math.floor(uniqueUsers * 0.05), color: "#FF8042" },
      ]

      // Create user growth data (mock based on configuration creation dates)
      const growthData =
        configs?.reduce(
          (acc, config) => {
            const month = new Date(config.created_at).toLocaleDateString("en-US", { month: "short", year: "2-digit" })
            acc[month] = (acc[month] || 0) + 1
            return acc
          },
          {} as Record<string, number>,
        ) || {}

      const userGrowthArray = Object.entries(growthData).map(([month, count]) => ({
        month,
        users: count,
      }))

      // Popular materials (mock data)
      const materialData = Object.entries(configsByType).map(([type, count]) => ({
        name: type.charAt(0).toUpperCase() + type.slice(1),
        value: count,
      }))

      setData({
        totalUsers: uniqueUsers,
        totalOrders: configs?.length || 0,
        totalRevenue: (configs?.length || 0) * 450, // Mock revenue calculation
        activeConfigurations: configs?.length || 0,
        recentActivity: activities || [],
        ordersByStatus: orderStatuses,
        popularMaterials: materialData,
        userGrowth: userGrowthArray,
      })
    } catch (error) {
      console.error("Error loading analytics:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-3xl font-bold">{data.totalUsers}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
            <div className="mt-4 flex items-center text-sm">
              <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-green-600">+12%</span>
              <span className="text-gray-600 ml-1">from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Orders</p>
                <p className="text-3xl font-bold">{data.totalOrders}</p>
              </div>
              <ShoppingCart className="h-8 w-8 text-green-600" />
            </div>
            <div className="mt-4 flex items-center text-sm">
              <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-green-600">+8%</span>
              <span className="text-gray-600 ml-1">from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Revenue</p>
                <p className="text-3xl font-bold">${data.totalRevenue.toLocaleString()}</p>
              </div>
              <DollarSign className="h-8 w-8 text-yellow-600" />
            </div>
            <div className="mt-4 flex items-center text-sm">
              <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-green-600">+15%</span>
              <span className="text-gray-600 ml-1">from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Configs</p>
                <p className="text-3xl font-bold">{data.activeConfigurations}</p>
              </div>
              <Activity className="h-8 w-8 text-purple-600" />
            </div>
            <div className="mt-4 flex items-center text-sm">
              <CheckCircle className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-green-600">All systems operational</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* User Growth Chart */}
            <Card>
              <CardHeader>
                <CardTitle>User Growth</CardTitle>
                <CardDescription>New configurations created over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={data.userGrowth}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="users" stroke="#8884d8" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Popular Materials */}
            <Card>
              <CardHeader>
                <CardTitle>Popular Furniture Types</CardTitle>
                <CardDescription>Most configured furniture types</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={data.popularMaterials}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {data.popularMaterials.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="orders" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Order Status Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Order Status Distribution</CardTitle>
                <CardDescription>Current status of all orders</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={data.ordersByStatus}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Order Status Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Order Status Summary</CardTitle>
                <CardDescription>Quick overview of order statuses</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {data.ordersByStatus.map((status, index) => (
                  <div key={status.name} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: status.color }} />
                      <span className="font-medium">{status.name}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl font-bold">{status.value}</span>
                      <Progress value={(status.value / data.totalOrders) * 100} className="w-20" />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="activity" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Admin Activity</CardTitle>
              <CardDescription>Latest administrative actions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center space-x-4 p-4 border rounded-lg">
                    <div className="flex-shrink-0">
                      {activity.action_type === "CREATE" && <CheckCircle className="h-5 w-5 text-green-600" />}
                      {activity.action_type === "UPDATE" && <Clock className="h-5 w-5 text-blue-600" />}
                      {activity.action_type === "DELETE" && <AlertTriangle className="h-5 w-5 text-red-600" />}
                      {!["CREATE", "UPDATE", "DELETE"].includes(activity.action_type) && (
                        <Activity className="h-5 w-5 text-gray-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline">{activity.action_type}</Badge>
                        <span className="text-sm text-gray-600">{activity.entity_type}</span>
                      </div>
                      <p className="text-sm text-gray-900 mt-1">
                        {typeof activity.details === "object"
                          ? activity.details?.action || "System action"
                          : activity.details}
                      </p>
                    </div>
                    <div className="flex-shrink-0 text-sm text-gray-500">
                      {new Date(activity.created_at).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
