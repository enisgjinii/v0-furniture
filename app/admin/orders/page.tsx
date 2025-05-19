"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { FileText, Download, Filter, Search, CheckCircle, XCircle, Clock, Package, Loader2, Truck } from "lucide-react"
import { getAllOrders, updateOrderStatus, assignOrder, OrderWithDetails, OrderStatus } from "@/utils/orders-service"
import { hasRole } from "@/utils/role-utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

// Order status badge colors
const STATUS_COLORS = {
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  in_progress: "bg-blue-100 text-blue-800",
  ready: "bg-green-100 text-green-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-purple-100 text-purple-800",
  cancelled: "bg-red-100 text-red-800",
  not_started: "bg-gray-100 text-gray-800"
}

// Order status icons
const STATUS_ICONS = {
  pending: <Clock className="h-4 w-4 mr-1" />,
  processing: <FileText className="h-4 w-4 mr-1" />,
  in_progress: <FileText className="h-4 w-4 mr-1" />,
  ready: <CheckCircle className="h-4 w-4 mr-1" />,
  shipped: <Truck className="h-4 w-4 mr-1" />,
  delivered: <Package className="h-4 w-4 mr-1" />,
  cancelled: <XCircle className="h-4 w-4 mr-1" />,
  not_started: <Clock className="h-4 w-4 mr-1" />
}

// Status progression map
const NEXT_STATUS: Record<OrderStatus, OrderStatus> = {
  not_started: "pending",
  pending: "processing",
  processing: "ready",
  in_progress: "ready",
  ready: "shipped",
  shipped: "delivered",
  delivered: "delivered",
  cancelled: "pending"
}

export default function OrdersManagement() {
  const [selectedTab, setSelectedTab] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [orders, setOrders] = useState<OrderWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [processingAction, setProcessingAction] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    async function checkAccess() {
      console.log("Orders page mounted - beginning admin check")
      setLoading(true)
      
      // Check if user is admin
      const isAdmin = await hasRole('admin')
      console.log("Admin check result:", isAdmin)
      setIsAuthorized(isAdmin)

      if (isAdmin) {
        console.log("User is admin - loading orders")
        await loadOrders()
      }
      
      setLoading(false)
    }

    checkAccess()
  }, [])
  
  const loadOrders = async () => {
    try {
      console.log("Loading orders data")
        const ordersData = await getAllOrders()
        setOrders(ordersData)
      console.log(`Loaded ${ordersData.length} orders`)
      } catch (error) {
        console.error("Error loading orders:", error)
    }
  }
  
  // Filter orders based on selected tab and search query
  const filteredOrders = orders.filter(order => {
    // Filter by status tab
    if (selectedTab !== "all" && order.status !== selectedTab) {
      return false
    }
    
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      return (
        order.id.toLowerCase().includes(query) ||
        (order.customer_name && order.customer_name.toLowerCase().includes(query)) ||
        (order.email && order.email.toLowerCase().includes(query)) ||
        (order.furniture_type && order.furniture_type.toLowerCase().includes(query))
      )
    }
    
    return true
  })
  
  // Helper function to format dimensions safely
  const formatDimensions = (dimensions: Record<string, any> | undefined) => {
    if (!dimensions || typeof dimensions !== 'object') {
      return 'Dimensions unavailable'
    }
    
    const width = dimensions.width || 0
    const height = dimensions.height || 0
    const depth = dimensions.depth || 0
    
    return `${width}W × ${height}H × ${depth}D cm`
  }
  
  // Generate PDF for an order
  const handleDownloadPDF = (orderId: string) => {
    console.log(`Downloading PDF for order ${orderId}`)
    // In a real application, this would generate and download a PDF
    alert(`PDF for order ${orderId} would be downloaded`)
  }
  
  // Update an order's status
  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus) => {
    try {
      setProcessingAction(orderId)
      console.log(`Updating order ${orderId} status to ${newStatus}`)
      
      const success = await updateOrderStatus(
        orderId, 
        newStatus, 
        `Status updated to ${newStatus} by admin`
      )

      if (success) {
        console.log("Order status updated successfully")
        // Reload orders to get the latest data
        await loadOrders()
      } else {
        console.error("Failed to update order status")
        alert('Failed to update order status')
      }
    } catch (error) {
      console.error('Error updating order status:', error)
      alert('An error occurred while updating the order status')
    } finally {
      setProcessingAction(null)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 sm:p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-500" />
          <p>Loading orders...</p>
        </div>
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <div className="bg-red-50 border-l-4 border-red-500 p-4 my-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <XCircle className="h-5 w-5 text-red-500" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">
                You do not have permission to access this page.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 sm:p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Orders Management</h1>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search orders..."
              className="pl-8 max-w-[300px]"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Button variant="outline" size="sm" onClick={loadOrders}>
            Refresh
          </Button>
        </div>
      </div>
      
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>All Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{orders.length}</div>
            <p className="text-sm text-gray-500 mt-1">Total orders</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Pending</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-600">
              {orders.filter(o => o.status === 'pending').length}
            </div>
            <p className="text-sm text-gray-500 mt-1">Awaiting processing</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>In Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">
              {orders.filter(o => o.status === 'processing' || o.status === 'in_progress').length}
            </div>
            <p className="text-sm text-gray-500 mt-1">Being manufactured</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {orders.filter(o => o.status === 'delivered' || o.status === 'shipped').length}
            </div>
            <p className="text-sm text-gray-500 mt-1">Shipped or delivered</p>
          </CardContent>
        </Card>
      </div>
      
      <Tabs defaultValue="all" onValueChange={setSelectedTab} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="all">All Orders</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="processing">Processing</TabsTrigger>
          <TabsTrigger value="ready">Ready</TabsTrigger>
          <TabsTrigger value="shipped">Shipped</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>
        
        <TabsContent value={selectedTab}>
          <div className="bg-white rounded-lg shadow">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Customer</TableHead>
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
                      <TableCell>
                        <div>
                          <div>{order.customer_name || 'Unknown'}</div>
                          <div className="text-sm text-gray-500">{order.email || 'No email'}</div>
                        </div>
                      </TableCell>
                    <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                        <div>
                          <div>{order.furniture_type || 'Custom Furniture'}</div>
                          <div className="text-sm text-gray-500">
                            {formatDimensions(order.dimensions)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={STATUS_COLORS[order.status as keyof typeof STATUS_COLORS] || "bg-gray-100 text-gray-800"}>
                          {STATUS_ICONS[order.status as keyof typeof STATUS_ICONS] || <Clock className="h-4 w-4 mr-1" />}
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>${Number(order.total || 0).toFixed(2)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownloadPDF(order.id)}
                            disabled={processingAction === order.id}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const nextStatus = NEXT_STATUS[order.status as OrderStatus] || "pending"
                              handleUpdateStatus(order.id, nextStatus)
                            }}
                            disabled={processingAction === order.id}
                          >
                            {processingAction === order.id ? (
                              <span className="h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                            ) : (
                              "Update Status"
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/admin/orders/${order.id}`)}
                            disabled={processingAction === order.id}
                          >
                            View
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex flex-col items-center">
                        <FileText className="h-8 w-8 text-gray-400 mb-2" />
                        <h3 className="text-lg font-medium">No orders found</h3>
                        <p className="text-gray-500">
                          {searchQuery
                            ? `No orders matching "${searchQuery}"`
                            : "No orders with the selected status"}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            </div>
        </TabsContent>
      </Tabs>
    </div>
  )
} 