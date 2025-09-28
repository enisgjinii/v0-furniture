"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
  ClipboardList,
  PackageCheck,
  AlertCircle,
} from "lucide-react"
import { getOrderWithDetails, updateOrderStatus, type OrderWithDetails, type OrderStatus } from "@/utils/orders-service"
import { hasRole } from "@/utils/role-utils"
import { Textarea } from "@/components/ui/textarea"
import { getSupabaseClient } from "@/utils/supabase-client"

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

interface CuttingListItem {
  id: string
  order_id: string
  material_name: string
  quantity: number
  length_mm: number
  width_mm: number
  grain_direction: number
  front_edge_selected: boolean
  back_edge_selected: boolean
  left_edge_selected: boolean
  right_edge_selected: boolean
  front_edge_name?: string
  back_edge_name?: string
  left_edge_name?: string
  right_edge_name?: string
  plate_number?: string
  plate_notes?: string
}

export default function OperatorOrderDetailPage({ params }: { params: { id: string } }) {
  const { id: orderId } = params
  const [order, setOrder] = useState<OrderWithDetails | null>(null)
  const [cuttingListItems, setCuttingListItems] = useState<CuttingListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingCuttingList, setLoadingCuttingList] = useState(false)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [processingAction, setProcessingAction] = useState(false)
  const [statusNote, setStatusNote] = useState("")
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    async function checkAccessAndLoadOrder() {
      console.log(`[v0] Loading details for order ${orderId}`)
      setLoading(true)

      // Check if user is operator or admin
      const isOperator = await hasRole("operator")
      const isAdmin = await hasRole("admin")
      const authorized = isOperator || isAdmin

      console.log(`[v0] Authorization check - Operator: ${isOperator}, Admin: ${isAdmin}`)
      setIsAuthorized(authorized)

      if (authorized) {
        console.log("[v0] User is authorized - loading order details")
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

      // Load cutting list items if available
      if (orderData?.cutting_list_generated) {
        await loadCuttingListItems()
      }
    } catch (error) {
      console.error("[v0] Error loading order:", error)
      setActionError("Could not load order details. Please try again.")
    }
  }

  const loadCuttingListItems = async () => {
    try {
      setLoadingCuttingList(true)
      console.log(`[v0] Loading cutting list items for order: ${orderId}`)

      const supabase = getSupabaseClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session?.access_token) {
        console.log("[v0] No access token available")
        setCuttingListItems([])
        return
      }

      const response = await fetch(`/api/orders/${orderId}/cutting-list`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
      })

      if (response.ok) {
        const result = await response.json()
        setCuttingListItems(result.items || [])
        console.log(`[v0] Loaded ${result.items?.length || 0} cutting list items`)
      } else {
        console.log("[v0] No cutting list items found or error loading")
        setCuttingListItems([])
      }
    } catch (error) {
      console.error("[v0] Error loading cutting list items:", error)
      setCuttingListItems([])
    } finally {
      setLoadingCuttingList(false)
    }
  }

  const handleUpdateStatus = async (newStatus: OrderStatus) => {
    if (!order) return

    try {
      setProcessingAction(true)
      setActionSuccess(null)
      setActionError(null)
      console.log(`[v0] Updating order ${orderId} status to ${newStatus}`)

      const success = await updateOrderStatus(
        orderId,
        newStatus,
        statusNote || `Status updated to ${newStatus} by operator`,
      )

      if (success) {
        console.log("[v0] Order status updated successfully")
        setActionSuccess(`Order status changed to ${newStatus}`)

        // Reload order to get the latest data
        await loadOrderDetails()
        setStatusNote("")
      } else {
        console.error("[v0] Failed to update order status")
        setActionError("Failed to update order status")
      }
    } catch (error) {
      console.error("[v0] Error updating order status:", error)
      setActionError("An error occurred while updating the order status")
    } finally {
      setProcessingAction(false)
    }
  }

  const handleDownloadCuttingList = async () => {
    if (!order) return

    try {
      console.log("[v0] Starting cutting list download for order:", orderId)

      const response = await fetch(`/api/orders/${orderId}/cutting-list/download`)
      console.log("[v0] Download response status:", response.status)

      if (response.ok) {
        const blob = await response.blob()
        console.log("[v0] Blob size:", blob.size)

        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `Order_${orderId.slice(0, 8)}_CuttingList.xlsx`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)

        setActionSuccess("Cutting list downloaded successfully")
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

  // Helper function to parse and format address
  const formatAddress = (addressData: string | object | undefined) => {
    if (!addressData) return "N/A"

    try {
      let address
      if (typeof addressData === "string") {
        address = JSON.parse(addressData)
      } else {
        address = addressData
      }

      if (address && typeof address === "object") {
        const parts = []
        if (address.fullName) parts.push(address.fullName)
        if (address.address) parts.push(address.address)
        if (address.city) parts.push(address.city)
        if (address.postalCode) parts.push(address.postalCode)
        if (address.country) parts.push(address.country)

        return parts.length > 0 ? parts.join(", ") : "N/A"
      }
    } catch (error) {
      console.log("[v0] Error parsing address:", error)
    }

    return typeof addressData === "string" ? addressData : "N/A"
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
    <div className="max-w-7xl mx-auto">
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

      {actionSuccess && (
        <Alert className="mb-6 bg-green-50 border-green-600 text-green-700">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>{actionSuccess}</AlertDescription>
        </Alert>
      )}

      {actionError && (
        <Alert className="mb-6 bg-red-50 border-red-600 text-red-700">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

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
                <dd className="font-medium">{formatAddress(order.shipping_address || order.address)}</dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">Delivery Method</dt>
                <dd className="font-medium">{order.delivery_method || "Standard"}</dd>
              </div>
              {order.estimated_completion_date && (
                <div>
                  <dt className="text-sm text-gray-500">Estimated Delivery</dt>
                  <dd className="font-medium">{formatDate(order.estimated_completion_date)}</dd>
                </div>
              )}
              <div>
                <dt className="text-sm text-gray-500">Payment Status</dt>
                <dd className="font-medium">
                  <Badge variant="outline">{order.payment_status || "Unknown"}</Badge>
                </dd>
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
                <dt className="text-sm text-gray-500">Priority</dt>
                <dd className="font-medium">
                  <Badge variant="outline">{order.priority || "Normal"}</Badge>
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
          {order.furniture_type ? (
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
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Plate Orders</h3>
                <Badge variant="outline">
                  {cuttingListItems.length} {cuttingListItems.length === 1 ? "plate" : "plates"}
                </Badge>
              </div>

              {cuttingListItems.length > 0 ? (
                <div className="grid gap-4">
                  {cuttingListItems.map((item, index) => (
                    <div key={item.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{item.material_name}</h4>
                        <Badge variant="secondary">Qty: {item.quantity}</Badge>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-gray-600">
                        <div>
                          <span className="font-medium">Dimensions:</span>
                          <br />
                          {item.length_mm} × {item.width_mm} mm
                        </div>
                        <div>
                          <span className="font-medium">Grain:</span>
                          <br />
                          {item.grain_direction === 0 ? "Horizontal" : "Vertical"}
                        </div>
                        <div>
                          <span className="font-medium">Plate #:</span>
                          <br />
                          {item.plate_number || `P${index + 1}`}
                        </div>
                        <div>
                          <span className="font-medium">Edges:</span>
                          <br />
                          <div className="text-xs">
                            {item.front_edge_selected && <div>F: {item.front_edge_name || "Edge"}</div>}
                            {item.back_edge_selected && <div>B: {item.back_edge_name || "Edge"}</div>}
                            {item.left_edge_selected && <div>L: {item.left_edge_name || "Edge"}</div>}
                            {item.right_edge_selected && <div>R: {item.right_edge_name || "Edge"}</div>}
                            {!item.front_edge_selected &&
                              !item.back_edge_selected &&
                              !item.left_edge_selected &&
                              !item.right_edge_selected && <span className="text-gray-400">No edges</span>}
                          </div>
                        </div>
                      </div>
                      {item.plate_notes && (
                        <div className="mt-2 text-sm text-gray-600">
                          <span className="font-medium">Notes:</span> {item.plate_notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No order items found.</p>
                  <p className="text-sm mt-2">Order details may still be processing.</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center">
              <ClipboardList className="h-5 w-5 mr-2" />
              Cutting List & Plates ({cuttingListItems.length})
            </div>
            <div className="flex gap-2">
              {order.cutting_list_generated && (
                <Button onClick={handleDownloadCuttingList} size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Download Excel
                </Button>
              )}
              {!order.cutting_list_generated && (
                <Badge variant="outline" className="text-gray-500">
                  No cutting list generated
                </Badge>
              )}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingCuttingList ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Loading cutting list...</span>
            </div>
          ) : cuttingListItems.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plate #</TableHead>
                    <TableHead>Material</TableHead>
                    <TableHead>Dimensions (mm)</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Grain</TableHead>
                    <TableHead>Edges</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cuttingListItems.map((item, index) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono">{item.plate_number || `P${index + 1}`}</TableCell>
                      <TableCell className="font-medium">{item.material_name}</TableCell>
                      <TableCell>
                        {item.length_mm} × {item.width_mm}
                      </TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.grain_direction === 0 ? "Horizontal" : "Vertical"}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs space-y-1">
                          {item.front_edge_selected && (
                            <div className="flex items-center">
                              <span className="w-4 text-gray-500">F:</span>
                              <span>{item.front_edge_name || "Edge"}</span>
                            </div>
                          )}
                          {item.back_edge_selected && (
                            <div className="flex items-center">
                              <span className="w-4 text-gray-500">B:</span>
                              <span>{item.back_edge_name || "Edge"}</span>
                            </div>
                          )}
                          {item.left_edge_selected && (
                            <div className="flex items-center">
                              <span className="w-4 text-gray-500">L:</span>
                              <span>{item.left_edge_name || "Edge"}</span>
                            </div>
                          )}
                          {item.right_edge_selected && (
                            <div className="flex items-center">
                              <span className="w-4 text-gray-500">R:</span>
                              <span>{item.right_edge_name || "Edge"}</span>
                            </div>
                          )}
                          {!item.front_edge_selected &&
                            !item.back_edge_selected &&
                            !item.left_edge_selected &&
                            !item.right_edge_selected && <span className="text-gray-400">No edges</span>}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">{item.plate_notes || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <ClipboardList className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No cutting list items found for this order.</p>
              {!order.cutting_list_generated && (
                <p className="text-sm mt-2">The cutting list has not been generated yet.</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Update Order Status</CardTitle>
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
                  <PackageCheck className="h-4 w-4 mr-2" />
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

        {order.cutting_list_generated && (
          <Button onClick={handleDownloadCuttingList}>
            <Download className="h-4 w-4 mr-2" />
            Download Cutting List
          </Button>
        )}
      </div>
    </div>
  )
}
