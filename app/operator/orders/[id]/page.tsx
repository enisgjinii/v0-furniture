"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import {
  CheckCircle,
  XCircle,
  Clock,
  Package,
  TruckIcon,
  FileIcon,
  Download,
  UserIcon,
  MapPin,
  ArrowLeft,
  Loader2,
} from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { getOrderWithDetails, updateOrderStatus, type OrderWithDetails, type OrderStatus } from "@/utils/orders-service"
import { hasRole } from "@/utils/role-utils"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/use-toast"

// Order status badge colors
const STATUS_COLORS = {
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  in_progress: "bg-blue-100 text-blue-800",
  ready: "bg-green-100 text-green-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-purple-100 text-purple-800",
  cancelled: "bg-red-100 text-red-800",
}

// Order status icons
const STATUS_ICONS = {
  pending: <Clock className="h-4 w-4 mr-1" />,
  processing: <FileIcon className="h-4 w-4 mr-1" />,
  in_progress: <FileIcon className="h-4 w-4 mr-1" />,
  ready: <CheckCircle className="h-4 w-4 mr-1" />,
  shipped: <TruckIcon className="h-4 w-4 mr-1" />,
  delivered: <Package className="h-4 w-4 mr-1" />,
  cancelled: <XCircle className="h-4 w-4 mr-1" />,
}

export default function OperatorOrderDetailPage({ params }: { params: { id: string } }) {
  const { id: orderId } = params
  const [order, setOrder] = useState<OrderWithDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [processingAction, setProcessingAction] = useState(false)
  const [statusNote, setStatusNote] = useState("")
  const router = useRouter()

  useEffect(() => {
    async function checkAccessAndLoadOrder() {
      console.log(`[v0] OperatorOrderDetail: Loading details for order ${orderId}`)
      setLoading(true)

      const isOperator = await hasRole("operator")
      const isAdmin = await hasRole("admin")
      const canAccess = isOperator || isAdmin
      console.log("[v0] Access check - operator:", isOperator, "admin:", isAdmin)
      setIsAuthorized(canAccess)

      if (canAccess) {
        console.log("[v0] User has access - loading order details")
        await loadOrderDetails()
      }

      setLoading(false)
    }

    checkAccessAndLoadOrder()
  }, [orderId])

  const loadOrderDetails = async () => {
    try {
      console.log(`[v0] Fetching details for order ID: ${orderId}`)
      const orderData = await getOrderWithDetails(orderId)
      setOrder(orderData)
      console.log("[v0] Order data loaded:", orderData)
    } catch (error) {
      console.error("[v0] Error loading order:", error)
      toast({
        title: "Error loading order",
        description: "Could not load order details. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleUpdateStatus = async (newStatus: OrderStatus) => {
    if (!order) return

    try {
      setProcessingAction(true)
      console.log(`[v0] Updating order ${orderId} status to ${newStatus}`)

      const success = await updateOrderStatus(
        orderId,
        newStatus,
        statusNote || `Status updated to ${newStatus} by operator`,
      )

      if (success) {
        console.log("[v0] Order status updated successfully")
        toast({
          title: "Status updated",
          description: `Order status changed to ${newStatus}`,
          variant: "default",
        })

        // Reload order to get the latest data
        await loadOrderDetails()
        setStatusNote("")
      } else {
        console.error("[v0] Failed to update order status")
        toast({
          title: "Update failed",
          description: "Failed to update order status",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[v0] Error updating order status:", error)
      toast({
        title: "Update failed",
        description: "An error occurred while updating the order status",
        variant: "destructive",
      })
    } finally {
      setProcessingAction(false)
    }
  }

  // Handle cutting list download
  const handleDownloadCuttingList = async () => {
    if (!order) return

    try {
      console.log("[v0] Starting cutting list download for order:", orderId)

      const response = await fetch(`/api/orders/${orderId}/cutting-list/download`)
      console.log("[v0] Download response status:", response.status)

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `Order_${orderId.slice(0, 8)}.xlsx`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        toast({
          title: "Download successful",
          description: `Cutting list downloaded for order ${orderId}`,
          variant: "default",
        })
      } else {
        toast({
          title: "Download failed",
          description: "Failed to download cutting list",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[v0] Error downloading cutting list:", error)
      toast({
        title: "Download failed",
        description: "An error occurred while downloading the cutting list",
        variant: "destructive",
      })
    }
  }

  // Helper function to format dimensions safely
  const formatDimensions = (dimensions: Record<string, any> | undefined) => {
    if (!dimensions || typeof dimensions !== "object") {
      return "Dimensions unavailable"
    }

    const width = dimensions.width || 0
    const height = dimensions.height || 0
    const depth = dimensions.depth || 0

    return `${width}W × ${height}H × ${depth}D cm`
  }

  // Helper function to format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: "EUR",
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 sm:p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-500" />
          <p>Loading order details...</p>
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
              <p className="text-sm text-red-700">You do not have permission to access this page.</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={() => router.push("/operator/orders")} className="mr-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Orders
          </Button>
          <h1 className="text-2xl font-bold">Order Not Found</h1>
        </div>

        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 my-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <XCircle className="h-5 w-5 text-yellow-500" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-yellow-700">The order with ID {orderId} could not be found.</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 sm:p-6">
      <div className="flex items-center mb-6">
        <Button variant="ghost" onClick={() => router.push("/operator/orders")} className="mr-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Orders
        </Button>
        <h1 className="text-2xl font-bold">Order #{order.id.substring(0, 8)}</h1>
        <div className="ml-auto">
          <Badge className={STATUS_COLORS[order.status as keyof typeof STATUS_COLORS] || "bg-gray-100 text-gray-800"}>
            {STATUS_ICONS[order.status as keyof typeof STATUS_ICONS] || <Clock className="h-4 w-4 mr-1" />}
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <UserIcon className="h-5 w-5 mr-2" />
              Customer Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2">
              <div>
                <dt className="text-sm text-gray-500">Name</dt>
                <dd className="font-medium">{order.customer_name || "N/A"}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">Email</dt>
                <dd className="font-medium">{order.email || "N/A"}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">Phone</dt>
                <dd className="font-medium">{order.phone || "N/A"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <MapPin className="h-5 w-5 mr-2" />
              Shipping Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2">
              <div>
                <dt className="text-sm text-gray-500">Address</dt>
                <dd className="font-medium">{order.address || "N/A"}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">Billing Address</dt>
                <dd className="font-medium">{order.billing_address || "Same as shipping"}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">Delivery Method</dt>
                <dd className="font-medium">{order.delivery_method || "Standard"}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Package className="h-5 w-5 mr-2" />
              Order Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2">
              <div>
                <dt className="text-sm text-gray-500">Order Date</dt>
                <dd className="font-medium">{formatDate(order.created_at)}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">Total</dt>
                <dd className="font-medium text-xl">{formatCurrency(Number(order.total || 0))}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">Payment Status</dt>
                <dd className="font-medium">
                  <Badge variant="outline">{order.payment_status || "Unknown"}</Badge>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Order Items</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Dimensions</TableHead>
                <TableHead>Materials</TableHead>
                <TableHead className="text-right">Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">{order.furniture_type || "Custom Furniture"}</TableCell>
                <TableCell>{order.notes || "No description available"}</TableCell>
                <TableCell>{formatDimensions(order.dimensions)}</TableCell>
                <TableCell>
                  {typeof order.materials === "object"
                    ? JSON.stringify(order.materials)
                    : order.materials || "Standard materials"}
                </TableCell>
                <TableCell className="text-right">{formatCurrency(Number(order.total || 0))}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Change Order Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-medium mb-2">Current Status</h3>
                <Badge
                  className={STATUS_COLORS[order.status as keyof typeof STATUS_COLORS] || "bg-gray-100 text-gray-800"}
                >
                  {STATUS_ICONS[order.status as keyof typeof STATUS_ICONS] || <Clock className="h-4 w-4 mr-1" />}
                  {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                </Badge>
              </div>

              <div>
                <h3 className="text-sm font-medium mb-2">Add Note (Optional)</h3>
                <Textarea
                  placeholder="Add notes about this status change..."
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  className="resize-none h-20"
                />
              </div>
            </div>

            <Separator />

            <div>
              <h3 className="text-sm font-medium mb-4">Update Status</h3>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus("pending")}
                  disabled={processingAction || order.status === "pending"}
                >
                  <Clock className="h-4 w-4 mr-2" />
                  Pending
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus("processing")}
                  disabled={processingAction || order.status === "processing"}
                >
                  <FileIcon className="h-4 w-4 mr-2" />
                  Processing
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus("ready")}
                  disabled={processingAction || order.status === "ready"}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Ready
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus("shipped")}
                  disabled={processingAction || order.status === "shipped"}
                >
                  <TruckIcon className="h-4 w-4 mr-2" />
                  Shipped
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpdateStatus("delivered")}
                  disabled={processingAction || order.status === "delivered"}
                >
                  <Package className="h-4 w-4 mr-2" />
                  Delivered
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-500 hover:text-red-700 hover:bg-red-50 bg-transparent"
                  onClick={() => handleUpdateStatus("cancelled")}
                  disabled={processingAction || order.status === "cancelled"}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Cancelled
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between items-center">
        <Button variant="outline" onClick={() => router.push("/operator/orders")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Orders
        </Button>

        <div className="flex gap-2">
          <Button onClick={handleDownloadCuttingList}>
            <Download className="h-4 w-4 mr-2" />
            Download Cutting List
          </Button>
          <Button variant="outline" onClick={() => console.log("Download invoice (not implemented)")}>
            <Download className="h-4 w-4 mr-2" />
            Download Invoice
          </Button>
        </div>
      </div>
    </div>
  )
}
