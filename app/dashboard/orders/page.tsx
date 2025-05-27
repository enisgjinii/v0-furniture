"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { createClient } from "@supabase/supabase-js"
import { Search, Filter, Eye, Edit, Clock, CheckCircle, XCircle, AlertCircle } from "lucide-react"
import { Package } from "lucide-react" // Import Package icon

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

interface Order {
  id: string
  customer_name: string
  email: string
  phone?: string
  status: string
  total: number
  furniture_type: string
  created_at: string
  updated_at: string
  assigned_to?: string
  priority?: string
  estimated_completion_date?: string
}

interface OrderTimeline {
  id: string
  status: string
  details: string
  created_at: string
  created_by: string
}

const statusColors = {
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  in_progress: "bg-purple-100 text-purple-800",
  ready: "bg-green-100 text-green-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-800",
}

const statusIcons = {
  pending: Clock,
  processing: AlertCircle,
  in_progress: AlertCircle,
  ready: CheckCircle,
  shipped: CheckCircle,
  delivered: CheckCircle,
  cancelled: XCircle,
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([])
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [orderTimeline, setOrderTimeline] = useState<OrderTimeline[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [userRole, setUserRole] = useState<string>("user")

  useEffect(() => {
    loadOrders()
  }, [])

  useEffect(() => {
    filterOrders()
  }, [orders, searchTerm, statusFilter])

  const loadOrders = async () => {
    try {
      setLoading(true)

      // Check user role
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (session?.user?.app_metadata?.is_admin) {
        setUserRole("admin")
      }

      // Load orders based on user role
      let query = supabase.from("orders").select("*").order("created_at", { ascending: false })

      // If not admin, only show user's own orders
      if (userRole !== "admin") {
        query = query.eq("user_id", session?.user?.id)
      }

      const { data, error } = await query

      if (error) throw error

      setOrders(data || [])
    } catch (error) {
      console.error("Error loading orders:", error)
    } finally {
      setLoading(false)
    }
  }

  const filterOrders = () => {
    let filtered = orders

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (order) =>
          order.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          order.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          order.id.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((order) => order.status === statusFilter)
    }

    setFilteredOrders(filtered)
  }

  const loadOrderTimeline = async (orderId: string) => {
    try {
      const { data, error } = await supabase
        .from("order_timeline")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false })

      if (error) throw error

      setOrderTimeline(data || [])
    } catch (error) {
      console.error("Error loading order timeline:", error)
    }
  }

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("orders")
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)

      if (error) throw error

      // Add timeline entry
      await supabase.from("order_timeline").insert([
        {
          order_id: orderId,
          status: newStatus,
          details: `Order status updated to ${newStatus}`,
          created_by: (await supabase.auth.getSession()).data.session?.user?.id,
        },
      ])

      // Reload orders
      loadOrders()
      if (selectedOrder) {
        loadOrderTimeline(orderId)
      }
    } catch (error) {
      console.error("Error updating order status:", error)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getStatusIcon = (status: string) => {
    const Icon = statusIcons[status as keyof typeof statusIcons] || AlertCircle
    return <Icon className="h-4 w-4" />
  }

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
        <h1 className="text-3xl font-bold text-gray-900">Order Management</h1>
        <p className="text-gray-600 mt-2">Track and manage furniture orders</p>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search orders by customer, email, or order ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="ready">Ready</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>Orders ({filteredOrders.length})</CardTitle>
          <CardDescription>{userRole === "admin" ? "All orders in the system" : "Your orders"}</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Furniture Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-mono text-sm">{order.id.slice(0, 8)}...</TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{order.customer_name}</div>
                      <div className="text-sm text-gray-500">{order.email}</div>
                    </div>
                  </TableCell>
                  <TableCell className="capitalize">{order.furniture_type}</TableCell>
                  <TableCell>
                    <Badge className={statusColors[order.status as keyof typeof statusColors]}>
                      <span className="flex items-center gap-1">
                        {getStatusIcon(order.status)}
                        {order.status}
                      </span>
                    </Badge>
                  </TableCell>
                  <TableCell>{formatCurrency(order.total)}</TableCell>
                  <TableCell>{formatDate(order.created_at)}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedOrder(order)
                              loadOrderTimeline(order.id)
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-4xl">
                          <DialogHeader>
                            <DialogTitle>Order Details</DialogTitle>
                            <DialogDescription>Order #{selectedOrder?.id.slice(0, 8)}</DialogDescription>
                          </DialogHeader>
                          {selectedOrder && (
                            <OrderDetailsModal
                              order={selectedOrder}
                              timeline={orderTimeline}
                              onStatusUpdate={updateOrderStatus}
                              userRole={userRole}
                            />
                          )}
                        </DialogContent>
                      </Dialog>
                      {userRole === "admin" && (
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

interface OrderDetailsModalProps {
  order: Order
  timeline: OrderTimeline[]
  onStatusUpdate: (orderId: string, status: string) => void
  userRole: string
}

function OrderDetailsModal({ order, timeline, onStatusUpdate, userRole }: OrderDetailsModalProps) {
  return (
    <Tabs defaultValue="details" className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="details">Order Details</TabsTrigger>
        <TabsTrigger value="timeline">Timeline</TabsTrigger>
        <TabsTrigger value="items">Items</TabsTrigger>
      </TabsList>

      <TabsContent value="details" className="space-y-4">
        <div className="grid grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold mb-3">Customer Information</h3>
            <div className="space-y-2">
              <div>
                <strong>Name:</strong> {order.customer_name}
              </div>
              <div>
                <strong>Email:</strong> {order.email}
              </div>
              {order.phone && (
                <div>
                  <strong>Phone:</strong> {order.phone}
                </div>
              )}
            </div>
          </div>
          <div>
            <h3 className="font-semibold mb-3">Order Information</h3>
            <div className="space-y-2">
              <div>
                <strong>Furniture Type:</strong> {order.furniture_type}
              </div>
              <div>
                <strong>Total:</strong>{" "}
                {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(order.total)}
              </div>
              <div>
                <strong>Priority:</strong> {order.priority || "Normal"}
              </div>
              {order.estimated_completion_date && (
                <div>
                  <strong>Est. Completion:</strong> {new Date(order.estimated_completion_date).toLocaleDateString()}
                </div>
              )}
            </div>
          </div>
        </div>

        {userRole === "admin" && (
          <div className="pt-4 border-t">
            <h3 className="font-semibold mb-3">Update Status</h3>
            <Select onValueChange={(value) => onStatusUpdate(order.id, value)}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Change status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="ready">Ready</SelectItem>
                <SelectItem value="shipped">Shipped</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </TabsContent>

      <TabsContent value="timeline" className="space-y-4">
        <div className="space-y-4">
          {timeline.map((event) => (
            <div key={event.id} className="flex gap-4 p-4 border rounded-lg">
              <div className="flex-shrink-0">{getStatusIcon(event.status)}</div>
              <div className="flex-1">
                <div className="font-medium capitalize">{event.status}</div>
                <div className="text-sm text-gray-600">{event.details}</div>
                <div className="text-xs text-gray-400 mt-1">{new Date(event.created_at).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      </TabsContent>

      <TabsContent value="items" className="space-y-4">
        <OrderItemsTab orderId={order.id} userRole={userRole} />
      </TabsContent>
    </Tabs>
  )
}

function getStatusIcon(status: string) {
  const Icon = statusIcons[status as keyof typeof statusIcons] || AlertCircle
  return <Icon className="h-4 w-4" />
}

interface OrderItem {
  id: string
  order_id: string
  description: string
  quantity: number
  unit_price: number
  total_price: number
  material_type?: string
  dimensions?: string
  notes?: string
  created_at: string
}

interface OrderItemsTabProps {
  orderId: string
  userRole: string
}

function OrderItemsTab({ orderId, userRole }: OrderItemsTabProps) {
  const [items, setItems] = useState<OrderItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadOrderItems()
  }, [orderId])

  const loadOrderItems = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from("order_items")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: true })

      if (error) throw error
      setItems(data || [])
    } catch (error) {
      console.error("Error loading order items:", error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="h-16 bg-gray-200 rounded"></div>
          </div>
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p>No items found for this order</p>
        <p className="text-sm">Items may not have been added yet</p>
      </div>
    )
  }

  const totalAmount = items.reduce((sum, item) => sum + (item.total_price || item.unit_price * item.quantity), 0)

  return (
    <div className="space-y-4">
      <div className="grid gap-4">
        {items.map((item) => (
          <Card key={item.id} className="p-4">
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <h4 className="font-medium">{item.description}</h4>
                {item.material_type && <p className="text-sm text-gray-600 mt-1">Material: {item.material_type}</p>}
                {item.dimensions && <p className="text-sm text-gray-600">Dimensions: {item.dimensions}</p>}
                {item.notes && <p className="text-sm text-gray-500 mt-2">{item.notes}</p>}
              </div>
              <div className="text-right ml-4">
                <div className="font-medium">{formatCurrency(item.total_price || item.unit_price * item.quantity)}</div>
                <div className="text-sm text-gray-600">
                  {item.quantity} × {formatCurrency(item.unit_price)}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="border-t pt-4">
        <div className="flex justify-between items-center font-semibold text-lg">
          <span>Total Items: {items.length}</span>
          <span>Total Amount: {formatCurrency(totalAmount)}</span>
        </div>
      </div>
    </div>
  )
}
