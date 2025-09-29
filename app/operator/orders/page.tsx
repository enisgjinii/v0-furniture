"use client"

console.log("[v0] OperatorOrdersPage component file loaded")

import { useState, useEffect } from "react"
import { getCurrentUserRoles } from "@/utils/role-utils"
import Link from "next/link"
import { getAllOrders, updateOrderStatus, type OrderWithDetails, type OrderStatus } from "@/utils/orders-service"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertCircle,
  MoreVertical,
  Search,
  Eye,
  ClipboardList,
  Clock,
  CheckCircle2,
  Truck,
  PackageCheck,
  Download,
  RefreshCw,
} from "lucide-react"

export default function OperatorOrdersPage() {
  console.log("[v0] OperatorOrdersPage component function called")

  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [orders, setOrders] = useState<OrderWithDetails[]>([])
  const [filter, setFilter] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [processingOrder, setProcessingOrder] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [userRoles, setUserRoles] = useState<string[]>([])
  const [debugInfo, setDebugInfo] = useState<{
    roleCheckTime?: number
    ordersLoadTime?: number
    apiError?: any
  }>({})

  console.log("[v0] Component state initialized")

  const loadOrders = async () => {
    const startTime = Date.now()
    try {
      console.log("[v0] loadOrders function called at", new Date().toISOString())
      console.log("[v0] About to call getAllOrders()")

      const allOrders = await getAllOrders()
      const loadTime = Date.now() - startTime

      console.log("[v0] getAllOrders returned:", allOrders.length, "orders in", loadTime, "ms")

      setOrders(allOrders)
      setDebugInfo((prev) => ({ ...prev, ordersLoadTime: loadTime }))
      console.log("[v0] Orders state updated with", allOrders.length, "orders")

      if (allOrders.length > 0) {
        setActionError(null)
        setActionSuccess(`Successfully loaded ${allOrders.length} orders`)
      } else {
        setActionError("No orders found in database. This might be normal if no orders have been placed yet.")
      }
    } catch (error) {
      const loadTime = Date.now() - startTime
      console.error("[v0] Error in loadOrders function:", error)
      console.error("[v0] Error details:", {
        message: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
        loadTime,
      })

      setOrders([])
      setDebugInfo((prev) => ({
        ...prev,
        ordersLoadTime: loadTime,
        apiError: error instanceof Error ? error.message : String(error),
      }))
      setActionError(
        `Failed to load orders: ${error instanceof Error ? error.message : "Unknown error"}. Load time: ${loadTime}ms`,
      )
    }
  }

  // Handle order status update
  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus, details?: string) => {
    try {
      setProcessingOrder(orderId)
      setActionSuccess(null)
      setActionError(null)

      const success = await updateOrderStatus(orderId, newStatus, details)

      if (success) {
        setActionSuccess(`Order ${orderId} status updated to ${newStatus}`)
        // Reload orders after update
        await loadOrders()
      } else {
        setActionError("Failed to update order status")
      }
    } catch (error) {
      console.error("Error updating order status:", error)
      setActionError("An error occurred while updating order status")
    } finally {
      setProcessingOrder(null)
    }
  }

  // Handle cutting list download
  const handleDownloadCuttingList = async (orderId: string) => {
    try {
      console.log("[v0] Starting cutting list download for order:", orderId)

      const response = await fetch(`/api/orders/${orderId}/cutting-list/download`)
      console.log("[v0] Download response status:", response.status)
      console.log("[v0] Download response ok:", response.ok)

      if (response.ok) {
        const blob = await response.blob()
        console.log("[v0] Blob size:", blob.size)

        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `Order_${orderId.slice(0, 8)}.xlsx`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        setActionSuccess(`Cutting list downloaded for order ${orderId}`)
        console.log("[v0] Download completed successfully")
      } else {
        const errorText = await response.text()
        console.log("[v0] Download error response:", errorText)
        setActionError("Failed to download cutting list")
      }
    } catch (error) {
      console.error("[v0] Error downloading cutting list:", error)
      setActionError("An error occurred while downloading the cutting list")
    }
  }

  useEffect(() => {
    console.log("[v0] useEffect hook triggered at", new Date().toISOString())

    async function checkAccess() {
      const roleCheckStart = Date.now()
      console.log("[v0] Starting role check for operator orders page")

      try {
        const rolesPromise = getCurrentUserRoles()
        const timeoutPromise = new Promise<string[]>((resolve) => {
          setTimeout(() => {
            console.log("[v0] Role check timeout after 5 seconds, using empty roles")
            resolve([])
          }, 5000)
        })

        const roles = await Promise.race([rolesPromise, timeoutPromise])
        const roleCheckTime = Date.now() - roleCheckStart

        console.log("[v0] Current user roles:", roles, "in", roleCheckTime, "ms")
        setUserRoles(roles)
        setDebugInfo((prev) => ({ ...prev, roleCheckTime }))

        const isOperator = roles.includes("operator")
        const isAdmin = roles.includes("admin")
        const canAccess = isOperator || isAdmin

        console.log("[v0] Role check results - isOperator:", isOperator, "isAdmin:", isAdmin, "canAccess:", canAccess)
        setIsAuthorized(canAccess)

        if (canAccess) {
          console.log("[v0] Access granted, calling loadOrders...")
          await loadOrders()
        } else {
          console.log("[v0] Access denied - user roles:", roles)
          setActionError(
            `Access denied. Current roles: ${roles.join(", ") || "None"}. Required: operator or admin. Role check took ${roleCheckTime}ms`,
          )
        }
      } catch (error) {
        const roleCheckTime = Date.now() - roleCheckStart
        console.error("[v0] Error during access check:", error)
        setDebugInfo((prev) => ({ ...prev, roleCheckTime }))
        setActionError(
          `Role check failed: ${error instanceof Error ? error.message : "Unknown error"}. Time: ${roleCheckTime}ms`,
        )
        setIsAuthorized(false)
      }

      console.log("[v0] Setting loading to false")
      setLoading(false)
    }

    checkAccess()
  }, [])

  // Get status badge styling
  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100">Pending</Badge>
      case "processing":
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Processing</Badge>
      case "in_progress":
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">In Progress</Badge>
      case "ready":
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Ready</Badge>
      case "shipped":
        return <Badge className="bg-indigo-100 text-indigo-800 hover:bg-indigo-100">Shipped</Badge>
      case "delivered":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Delivered</Badge>
      case "cancelled":
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Cancelled</Badge>
      default:
        return <Badge>{status}</Badge>
    }
  }

  // Get status icon
  const getStatusIcon = (status: OrderStatus) => {
    switch (status) {
      case "pending":
        return <Clock className="h-5 w-5 text-gray-500" />
      case "processing":
      case "in_progress":
        return <ClipboardList className="h-5 w-5 text-blue-500" />
      case "ready":
        return <PackageCheck className="h-5 w-5 text-yellow-500" />
      case "shipped":
        return <Truck className="h-5 w-5 text-indigo-500" />
      case "delivered":
        return <CheckCircle2 className="h-5 w-5 text-green-500" />
      case "cancelled":
        return <AlertCircle className="h-5 w-5 text-red-500" />
      default:
        return null
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <p className="font-semibold">You do not have permission to access this page.</p>
              <p className="text-sm">Current roles: {userRoles.join(", ") || "None"}</p>
              <p className="text-sm">Required roles: operator or admin</p>
              {actionError && <p className="text-sm font-medium mt-2">{actionError}</p>}
              <div className="mt-4 p-3 bg-gray-900 text-gray-100 rounded text-xs font-mono">
                <div className="font-semibold mb-2">Debug Information:</div>
                <div>Role check time: {debugInfo.roleCheckTime || "N/A"}ms</div>
                <div>Orders load time: {debugInfo.ordersLoadTime || "N/A"}ms</div>
                {debugInfo.apiError && <div className="text-red-300 mt-1">API Error: {debugInfo.apiError}</div>}
              </div>
            </div>
          </AlertDescription>
        </Alert>

        <div className="space-y-4">
          <Button onClick={() => window.location.reload()} variant="outline" className="w-full">
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry Loading
          </Button>
          <Button onClick={() => (window.location.href = "/admin/system")} variant="secondary" className="w-full">
            Go to System Debug
          </Button>
          <Button onClick={() => (window.location.href = "/")} variant="ghost" className="w-full">
            Return to Home
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-semibold text-gray-900">Operator Orders</h1>
        <Badge variant="outline" className="text-xs">
          Role check: {debugInfo.roleCheckTime}ms | Load: {debugInfo.ordersLoadTime}ms
        </Badge>
      </div>

      {userRoles.length > 0 && (
        <Alert className="mb-6 bg-blue-50 border-blue-200">
          <AlertDescription>
            Current roles: {userRoles.join(", ")} | Orders loaded: {orders.length}
          </AlertDescription>
        </Alert>
      )}

      {actionSuccess && (
        <Alert className="mb-6 bg-green-50 border-green-600 text-green-700">
          <AlertDescription>{actionSuccess}</AlertDescription>
        </Alert>
      )}

      {actionError && (
        <Alert className="mb-6 bg-red-50 border-red-600 text-red-700">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {/* Order Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="border-blue-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-blue-700">Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {orders.filter((order) => order.status === "pending").length}
            </div>
            <p className="text-sm text-gray-500 mt-1">Orders awaiting processing</p>
          </CardContent>
        </Card>

        <Card className="border-indigo-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-indigo-700">Processing</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-indigo-600">
              {orders.filter((order) => order.status === "processing").length}
            </div>
            <p className="text-sm text-gray-500 mt-1">Orders in production</p>
          </CardContent>
        </Card>

        <Card className="border-yellow-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-yellow-700">Ready</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-600">
              {orders.filter((order) => order.status === "ready").length}
            </div>
            <p className="text-sm text-gray-500 mt-1">Orders ready for shipping</p>
          </CardContent>
        </Card>

        <Card className="border-green-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-green-700">Shipped</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {orders.filter((order) => order.status === "shipped").length}
            </div>
            <p className="text-sm text-gray-500 mt-1">Orders in transit</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Action Buttons */}
      <div className="flex flex-wrap gap-4 mb-8">
        <Button
          className="bg-blue-600 hover:bg-blue-700"
          onClick={() =>
            handleUpdateStatus(
              orders.find((o) => o.status === "pending")?.id || "",
              "processing",
              "Order marked for processing",
            )
          }
          disabled={!orders.some((o) => o.status === "pending")}
        >
          Process Next Order
        </Button>
        <Button variant="outline" onClick={() => loadOrders()}>
          Refresh Orders
        </Button>
      </div>

      {/* Orders List with Tabs */}
      <div className="bg-white shadow rounded-lg">
        <div className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200">
          <div>
            <h2 className="text-lg font-medium text-gray-900">Customer Orders</h2>
            <p className="text-sm text-gray-500 mt-1">Manage and track customer orders ({orders.length} total)</p>
          </div>
          <div className="mt-4 sm:mt-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search by order ID or customer..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10 w-[300px]"
              />
            </div>
          </div>
        </div>

        <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="border-b px-6">
            <TabsList className="bg-transparent h-12">
              <TabsTrigger
                value="all"
                className="data-[state=active]:bg-background data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:text-indigo-600 rounded-none px-4 h-12"
              >
                All Orders ({orders.length})
              </TabsTrigger>
              <TabsTrigger
                value="pending"
                className="data-[state=active]:bg-background data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:text-indigo-600 rounded-none px-4 h-12"
              >
                Pending ({orders.filter((order) => order.status === "pending").length})
              </TabsTrigger>
              <TabsTrigger
                value="processing"
                className="data-[state=active]:bg-background data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:text-indigo-600 rounded-none px-4 h-12"
              >
                Processing ({orders.filter((order) => order.status === "processing").length})
              </TabsTrigger>
              <TabsTrigger
                value="ready"
                className="data-[state=active]:bg-background data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:text-indigo-600 rounded-none px-4 h-12"
              >
                Ready ({orders.filter((order) => order.status === "ready").length})
              </TabsTrigger>
              <TabsTrigger
                value="shipped"
                className="data-[state=active]:bg-background data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:text-indigo-600 rounded-none px-4 h-12"
              >
                Shipped ({orders.filter((order) => order.status === "shipped").length})
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value={activeTab} className="mt-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[150px]">Order ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders
                    .filter((order) => {
                      const matchesSearch =
                        order.id.toLowerCase().includes(filter.toLowerCase()) ||
                        order.customer_name?.toLowerCase().includes(filter.toLowerCase()) ||
                        order.email?.toLowerCase().includes(filter.toLowerCase())
                      const matchesTab = activeTab === "all" || order.status === activeTab
                      return matchesSearch && matchesTab
                    })
                    .map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.id.slice(0, 8)}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{order.customer_name || "Unknown"}</div>
                            <div className="text-sm text-gray-500">{order.email || "No email"}</div>
                          </div>
                        </TableCell>
                        <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>{order.furniture_type || "Plate Order"}</TableCell>
                        <TableCell className="font-medium">${Number(order.total || 0).toFixed(2)}</TableCell>
                        <TableCell className="text-center">
                          <div className="flex flex-col items-center gap-1">
                            {getStatusBadge(order.status as OrderStatus)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" disabled={processingOrder === order.id}>
                                {processingOrder === order.id ? (
                                  <span className="h-4 w-4 border-2 border-slate-600 border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  <MoreVertical className="h-4 w-4" />
                                )}
                                <span className="sr-only">Open menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem>
                                <Link href={`/operator/orders/${order.id}`} className="flex items-center">
                                  <Eye className="mr-2 h-4 w-4" />
                                  <span>View Details</span>
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDownloadCuttingList(order.id)}>
                                <Download className="mr-2 h-4 w-4 text-green-500" />
                                <span>Download Cutting List</span>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {order.status === "pending" && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleUpdateStatus(order.id, "processing", "Order marked for processing")
                                  }
                                >
                                  <ClipboardList className="mr-2 h-4 w-4 text-blue-500" />
                                  <span>Process Order</span>
                                </DropdownMenuItem>
                              )}
                              {(order.status === "processing" || order.status === "in_progress") && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateStatus(order.id, "ready", "Order is ready for shipping")}
                                >
                                  <PackageCheck className="mr-2 h-4 w-4 text-yellow-500" />
                                  <span>Mark as Ready</span>
                                </DropdownMenuItem>
                              )}
                              {order.status === "ready" && (
                                <DropdownMenuItem
                                  onClick={() => handleUpdateStatus(order.id, "shipped", "Order has been shipped")}
                                >
                                  <Truck className="mr-2 h-4 w-4 text-indigo-500" />
                                  <span>Ship Order</span>
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}

                  {orders.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                        No orders found. Orders will appear here once customers place them.
                      </TableCell>
                    </TableRow>
                  )}

                  {orders.length > 0 &&
                    orders.filter((order) => {
                      const matchesSearch =
                        order.id.toLowerCase().includes(filter.toLowerCase()) ||
                        order.customer_name?.toLowerCase().includes(filter.toLowerCase()) ||
                        order.email?.toLowerCase().includes(filter.toLowerCase())
                      const matchesTab = activeTab === "all" || order.status === activeTab
                      return matchesSearch && matchesTab
                    }).length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                          No orders found matching your filter criteria.
                        </TableCell>
                      </TableRow>
                    )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
