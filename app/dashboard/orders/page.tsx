"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { createClient } from "@supabase/supabase-js"
import { Search, Eye, Download, Package, Clock, CheckCircle, XCircle, TruckIcon } from "lucide-react"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

interface Order {
  id: string
  customer_name?: string
  email?: string
  phone?: string
  furniture_type?: string
  dimensions?: Record<string, any>
  materials?: Record<string, any>
  total?: number
  status: string
  created_at: string
  updated_at: string
  notes?: string
}

const STATUS_COLORS = {
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  in_progress: "bg-blue-100 text-blue-800",
  ready: "bg-green-100 text-green-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-purple-100 text-purple-800",
  cancelled: "bg-red-100 text-red-800",
}

const STATUS_ICONS = {
  pending: <Clock className="h-4 w-4 mr-1" />,
  processing: <Package className="h-4 w-4 mr-1" />,
  in_progress: <Package className="h-4 w-4 mr-1" />,
  ready: <CheckCircle className="h-4 w-4 mr-1" />,
  shipped: <TruckIcon className="h-4 w-4 mr-1" />,
  delivered: <Package className="h-4 w-4 mr-1" />,
  cancelled: <XCircle className="h-4 w-4 mr-1" />,
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [userRole, setUserRole] = useState<string>("user")

  useEffect(() => {
    loadOrders()
  }, [])

  const loadOrders = async () => {
    try {
      setLoading(true)

      // Check user role
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user) {
        // Check if user is admin
        if (session.user.app_metadata?.is_admin) {
          setUserRole("admin")
          // Load all orders for admin
          const { data: allOrders, error } = await supabase
            .from("orders")
            .select("*")
            .order("created_at", { ascending: false })

          if (error) throw error
          setOrders(allOrders || [])
        } else {
          setUserRole("user")
          // Load only user's orders
          const { data: userOrders, error } = await supabase
            .from("orders")
            .select("*")
            .eq("user_id", session.user.id)
            .order("created_at", { ascending: false })

          if (error) throw error
          setOrders(userOrders || [])
        }
      }
    } catch (error) {
      console.error("Error loading orders:", error)
    } finally {
      setLoading(false)
    }
  }

  const filteredOrders = orders.filter((order) => {
    // Filter by status tab
    if (activeTab !== "all" && order.status !== activeTab) {
      return false
    }

    // Filter by search term
    if (searchTerm) {
      const query = searchTerm.toLowerCase()
      return (
        order.id.toLowerCase().includes(query) ||
        (order.customer_name && order.customer_name.toLowerCase().includes(query)) ||
        (order.email && order.email.toLowerCase().includes(query)) ||
        (order.furniture_type && order.furniture_type.toLowerCase().includes(query))
      )
    }

    return true
  })

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: "EUR",
    }).format(amount)
  }

  const formatDimensions = (dimensions: Record<string, any> | undefined) => {
    if (!dimensions || typeof dimensions !== "object") {
      return "Dimensions unavailable"
    }

    const width = dimensions.width || 0
    const height = dimensions.height || 0
    const depth = dimensions.depth || 0

    return `${width}W × ${height}H × ${depth}D cm`
  }

  const getOrderCounts = () => {
    return {
      all: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      processing: orders.filter((o) => o.status === "processing" || o.status === "in_progress").length,
      ready: orders.filter((o) => o.status === "ready").length,
      shipped: orders.filter((o) => o.status === "shipped").length,
      delivered: orders.filter((o) => o.status === "delivered").length,
      cancelled: orders.filter((o) => o.status === "cancelled").length,
    }
  }

  const orderCounts = getOrderCounts()

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">{userRole === "admin" ? "All Orders" : "My Orders"}</h1>
        <p className="text-gray-600 mt-2">
          {userRole === "admin" ? "Manage all customer orders" : "Track your furniture orders"}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{orderCounts.all}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{orderCounts.pending}</div>
            <p className="text-xs text-muted-foreground">Awaiting processing</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{orderCounts.processing}</div>
            <p className="text-xs text-muted-foreground">Being manufactured</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{orderCounts.delivered + orderCounts.shipped}</div>
            <p className="text-xs text-muted-foreground">Shipped or delivered</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search orders by ID, customer, or furniture type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="all">All ({orderCounts.all})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({orderCounts.pending})</TabsTrigger>
          <TabsTrigger value="processing">Processing ({orderCounts.processing})</TabsTrigger>
          <TabsTrigger value="ready">Ready ({orderCounts.ready})</TabsTrigger>
          <TabsTrigger value="shipped">Shipped ({orderCounts.shipped})</TabsTrigger>
          <TabsTrigger value="delivered">Delivered ({orderCounts.delivered})</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab}>
          <Card>
            <CardHeader>
              <CardTitle>Orders</CardTitle>
              <CardDescription>
                {filteredOrders.length} order{filteredOrders.length !== 1 ? "s" : ""} found
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    {userRole === "admin" && <TableHead>Customer</TableHead>}
                    <TableHead>Date</TableHead>
                    <TableHead>Furniture</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.length > 0 ? (
                    filteredOrders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.id.substring(0, 8)}</TableCell>
                        {userRole === "admin" && (
                          <TableCell>
                            <div>
                              <div>{order.customer_name || "Unknown"}</div>
                              <div className="text-sm text-gray-500">{order.email || "No email"}</div>
                            </div>
                          </TableCell>
                        )}
                        <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div>
                            <div>{order.furniture_type || "Custom Furniture"}</div>
                            <div className="text-sm text-gray-500">{formatDimensions(order.dimensions)}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              STATUS_COLORS[order.status as keyof typeof STATUS_COLORS] || "bg-gray-100 text-gray-800"
                            }
                          >
                            {STATUS_ICONS[order.status as keyof typeof STATUS_ICONS] || (
                              <Clock className="h-4 w-4 mr-1" />
                            )}
                            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatCurrency(Number(order.total || 0))}</TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button variant="outline" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm">
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={userRole === "admin" ? 7 : 6} className="text-center py-8">
                        <div className="flex flex-col items-center">
                          <Package className="h-8 w-8 text-gray-400 mb-2" />
                          <h3 className="text-lg font-medium">No orders found</h3>
                          <p className="text-gray-500">
                            {searchTerm ? `No orders matching "${searchTerm}"` : "No orders with the selected status"}
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
