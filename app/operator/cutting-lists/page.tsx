"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { FileText, Download, Search, Eye, Loader2, XCircle, CheckCircle } from "lucide-react"
import { getAllOrders, type OrderWithDetails } from "@/utils/orders-service"
import { hasRole } from "@/utils/role-utils"
import { toast } from "@/components/ui/use-toast"

export default function CuttingListsPage() {
  const [orders, setOrders] = useState<OrderWithDetails[]>([])
  const [filteredOrders, setFilteredOrders] = useState<OrderWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedOrder, setSelectedOrder] = useState<OrderWithDetails | null>(null)
  const [cuttingListItems, setCuttingListItems] = useState<any[]>([])

  useEffect(() => {
    async function checkAccessAndLoadOrders() {
      setLoading(true)

      // Check if user is operator or admin
      const isOperator = await hasRole("operator")
      const isAdmin = await hasRole("admin")
      const authorized = isOperator || isAdmin

      setIsAuthorized(authorized)

      if (authorized) {
        await loadOrders()
      }

      setLoading(false)
    }

    checkAccessAndLoadOrders()
  }, [])

  useEffect(() => {
    // Filter orders that have cutting lists generated
    let filtered = orders.filter((order) => order.cutting_list_generated)

    if (searchTerm) {
      filtered = filtered.filter(
        (order) =>
          order.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          order.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          order.id.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    setFilteredOrders(filtered)
  }, [orders, searchTerm])

  const loadOrders = async () => {
    try {
      console.log("[v0] Loading orders with cutting lists")
      const orderData = await getAllOrders()
      setOrders(orderData)
      console.log(`[v0] Loaded ${orderData.length} orders`)
    } catch (error) {
      console.error("[v0] Error loading orders:", error)
      toast({
        title: "Error loading orders",
        description: "Could not load orders. Please try again.",
        variant: "destructive",
      })
    }
  }

  const loadCuttingListItems = async (orderId: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/cutting-list`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("access_token")}`,
        },
      })

      if (response.ok) {
        const result = await response.json()
        setCuttingListItems(result.items || [])
      } else {
        setCuttingListItems([])
      }
    } catch (error) {
      console.error("[v0] Error loading cutting list items:", error)
      setCuttingListItems([])
    }
  }

  const handleDownloadCuttingList = async (order: OrderWithDetails) => {
    try {
      console.log("[v0] Attempting to download cutting list for order:", order.id)

      const response = await fetch(`/api/orders/${order.id}/cutting-list/download`)

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `Order_${order.id.slice(0, 8)}.xlsx`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)

        toast({
          title: "Download successful",
          description: "The cutting list has been downloaded.",
        })
      } else {
        const errorData = await response.json()
        console.error("[v0] Download error:", errorData)
        toast({
          title: "Download failed",
          description: errorData.error || "Failed to download the cutting list file.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[v0] Error downloading cutting list:", error)
      toast({
        title: "Download failed",
        description: "Failed to download the cutting list file.",
        variant: "destructive",
      })
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 sm:p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-500" />
          <p>Loading cutting lists...</p>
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

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-semibold text-gray-900">Cutting Lists</h1>
        <Button onClick={loadOrders} variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Search */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Search</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search by customer name, email, or order ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Cutting Lists Table */}
      <Card>
        <CardHeader>
          <CardTitle>Generated Cutting Lists ({filteredOrders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Generated</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-sm">#{order.id.substring(0, 8)}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{order.customer_name || "N/A"}</div>
                        <div className="text-sm text-gray-500">{order.email}</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {order.cutting_list_generated_at ? formatDate(order.cutting_list_generated_at) : "N/A"}
                    </TableCell>
                    <TableCell>
                      <Badge className="bg-green-100 text-green-800">
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Generated
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedOrder(order)
                                loadCuttingListItems(order.id)
                              }}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>Cutting List - Order #{order.id.substring(0, 8)}</DialogTitle>
                            </DialogHeader>
                            {selectedOrder && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <p className="text-sm font-medium">Customer: {selectedOrder.customer_name}</p>
                                    <p className="text-sm text-gray-500">
                                      Generated:{" "}
                                      {selectedOrder.cutting_list_generated_at
                                        ? formatDate(selectedOrder.cutting_list_generated_at)
                                        : "N/A"}
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    <Button
                                      onClick={() => handleDownloadCuttingList(selectedOrder)}
                                      disabled={!selectedOrder.production_file_url}
                                    >
                                      <Download className="h-4 w-4 mr-2" />
                                      Download Excel
                                    </Button>
                                  </div>
                                </div>

                                {cuttingListItems.length > 0 && (
                                  <div>
                                    <h4 className="font-medium mb-2">Cutting List Items</h4>
                                    <div className="overflow-x-auto">
                                      <Table>
                                        <TableHeader>
                                          <TableRow>
                                            <TableHead>Material</TableHead>
                                            <TableHead>Dimensions</TableHead>
                                            <TableHead>Qty</TableHead>
                                            <TableHead>Grain</TableHead>
                                            <TableHead>Edges</TableHead>
                                          </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                          {cuttingListItems.map((item, index) => (
                                            <TableRow key={index}>
                                              <TableCell>{item.material_name}</TableCell>
                                              <TableCell>
                                                {item.length_mm} × {item.width_mm} mm
                                              </TableCell>
                                              <TableCell>{item.quantity}</TableCell>
                                              <TableCell>{item.grain_direction}</TableCell>
                                              <TableCell>
                                                <div className="text-xs">
                                                  {item.front_edge_selected && (
                                                    <span className="block">F: {item.front_edge_name}</span>
                                                  )}
                                                  {item.back_edge_selected && (
                                                    <span className="block">B: {item.back_edge_name}</span>
                                                  )}
                                                  {item.left_edge_selected && (
                                                    <span className="block">L: {item.left_edge_name}</span>
                                                  )}
                                                  {item.right_edge_selected && (
                                                    <span className="block">R: {item.right_edge_name}</span>
                                                  )}
                                                </div>
                                              </TableCell>
                                            </TableRow>
                                          ))}
                                        </TableBody>
                                      </Table>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownloadCuttingList(order)}
                          disabled={!order.production_file_url}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredOrders.length === 0 && (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No cutting lists found.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
