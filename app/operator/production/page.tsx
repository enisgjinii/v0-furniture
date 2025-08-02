"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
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
import { Progress } from "@/components/ui/progress"
import { createClient } from "@supabase/supabase-js"
import { Search, Filter, CheckCircle, XCircle, Play, Pause, Settings, User } from "lucide-react"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

interface Order {
  id: string
  customer_name: string
  email: string
  status: string
  total: number
  furniture_type: string
  created_at: string
  assigned_to?: string
  priority?: string
  estimated_completion_date?: string
}

interface OrderProcessing {
  id: string
  order_id: string
  stage: string
  status: string
  progress_percentage: number
  estimated_completion: string
  actual_start_time?: string
  actual_end_time?: string
  notes?: string
  operator_id?: string
  created_at: string
  updated_at: string
}

const stageColors = {
  design_review: "bg-blue-100 text-blue-800",
  material_prep: "bg-yellow-100 text-yellow-800",
  cutting: "bg-orange-100 text-orange-800",
  assembly: "bg-purple-100 text-purple-800",
  finishing: "bg-indigo-100 text-indigo-800",
  quality_check: "bg-green-100 text-green-800",
  packaging: "bg-gray-100 text-gray-800",
  completed: "bg-emerald-100 text-emerald-800",
}

const statusColors = {
  pending: "bg-gray-100 text-gray-800",
  in_progress: "bg-blue-100 text-blue-800",
  paused: "bg-yellow-100 text-yellow-800",
  completed: "bg-green-100 text-green-800",
  blocked: "bg-red-100 text-red-800",
}

export default function OperatorProductionPage() {
  const [assignedOrders, setAssignedOrders] = useState<Order[]>([])
  const [orderProcessing, setOrderProcessing] = useState<OrderProcessing[]>([])
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [selectedProcessing, setSelectedProcessing] = useState<OrderProcessing | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [stageFilter, setStageFilter] = useState("all")
  const [currentUser, setCurrentUser] = useState<any>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)

      // Get current user
      const {
        data: { session },
      } = await supabase.auth.getSession()
      setCurrentUser(session?.user)

      if (!session?.user) return

      // Load orders assigned to current operator
      const { data: ordersData, error: ordersError } = await supabase
        .from("orders")
        .select("*")
        .eq("assigned_to", session.user.id)
        .order("created_at", { ascending: false })

      if (ordersError) throw ordersError

      setAssignedOrders(ordersData || [])

      // Load order processing records for assigned orders
      if (ordersData && ordersData.length > 0) {
        const orderIds = ordersData.map((order) => order.id)
        const { data: processingData, error: processingError } = await supabase
          .from("order_processing")
          .select("*")
          .in("order_id", orderIds)
          .order("created_at", { ascending: false })

        if (processingError) throw processingError

        setOrderProcessing(processingData || [])
      }
    } catch (error) {
      console.error("Error loading production data:", error)
    } finally {
      setLoading(false)
    }
  }

  const updateProcessingStatus = async (processingId: string, newStatus: string, notes?: string) => {
    try {
      const updates: any = {
        status: newStatus,
        updated_at: new Date().toISOString(),
      }

      if (notes) {
        updates.notes = notes
      }

      if (newStatus === "in_progress" && !selectedProcessing?.actual_start_time) {
        updates.actual_start_time = new Date().toISOString()
      }

      if (newStatus === "completed") {
        updates.actual_end_time = new Date().toISOString()
        updates.progress_percentage = 100
      }

      const { error } = await supabase.from("order_processing").update(updates).eq("id", processingId)

      if (error) throw error

      // Reload data
      loadData()
    } catch (error) {
      console.error("Error updating processing status:", error)
    }
  }

  const updateProgress = async (processingId: string, progress: number) => {
    try {
      const { error } = await supabase
        .from("order_processing")
        .update({
          progress_percentage: progress,
          updated_at: new Date().toISOString(),
        })
        .eq("id", processingId)

      if (error) throw error

      // Update local state
      setOrderProcessing((prev) =>
        prev.map((p) => (p.id === processingId ? { ...p, progress_percentage: progress } : p)),
      )
    } catch (error) {
      console.error("Error updating progress:", error)
    }
  }

  const createProcessingStage = async (orderId: string, stage: string) => {
    try {
      const { error } = await supabase.from("order_processing").insert([
        {
          order_id: orderId,
          stage,
          status: "pending",
          progress_percentage: 0,
          estimated_completion: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours from now
          operator_id: currentUser?.id,
        },
      ])

      if (error) throw error

      loadData()
    } catch (error) {
      console.error("Error creating processing stage:", error)
    }
  }

  const filteredProcessing = orderProcessing.filter((processing) => {
    const order = assignedOrders.find((o) => o.id === processing.order_id)
    const matchesSearch =
      !searchTerm ||
      order?.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      processing.stage.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStage = stageFilter === "all" || processing.stage === stageFilter

    return matchesSearch && matchesStage
  })

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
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
        <h1 className="text-3xl font-bold text-gray-900">Operator Production</h1>
        <p className="text-gray-600 mt-2">Manage your assigned orders and production stages</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Assigned Orders</p>
                <p className="text-2xl font-bold">{assignedOrders.length}</p>
              </div>
              <User className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">In Progress</p>
                <p className="text-2xl font-bold">{orderProcessing.filter((p) => p.status === "in_progress").length}</p>
              </div>
              <Play className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Completed Today</p>
                <p className="text-2xl font-bold">
                  {
                    orderProcessing.filter(
                      (p) =>
                        p.status === "completed" && new Date(p.updated_at).toDateString() === new Date().toDateString(),
                    ).length
                  }
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-emerald-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Blocked</p>
                <p className="text-2xl font-bold">{orderProcessing.filter((p) => p.status === "blocked").length}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by customer or stage..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={stageFilter} onValueChange={setStageFilter}>
              <SelectTrigger className="w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by stage" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stages</SelectItem>
                <SelectItem value="design_review">Design Review</SelectItem>
                <SelectItem value="material_prep">Material Prep</SelectItem>
                <SelectItem value="cutting">Cutting</SelectItem>
                <SelectItem value="assembly">Assembly</SelectItem>
                <SelectItem value="finishing">Finishing</SelectItem>
                <SelectItem value="quality_check">Quality Check</SelectItem>
                <SelectItem value="packaging">Packaging</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Production Stages Table */}
      <Card>
        <CardHeader>
          <CardTitle>Production Stages ({filteredProcessing.length})</CardTitle>
          <CardDescription>Manage production stages for your assigned orders</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Est. Completion</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProcessing.map((processing) => {
                const order = assignedOrders.find((o) => o.id === processing.order_id)
                return (
                  <TableRow key={processing.id}>
                    <TableCell className="font-mono text-sm">{processing.order_id.slice(0, 8)}...</TableCell>
                    <TableCell>{order?.customer_name || "Unknown"}</TableCell>
                    <TableCell>
                      <Badge className={stageColors[processing.stage as keyof typeof stageColors]}>
                        {processing.stage.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={statusColors[processing.status as keyof typeof statusColors]}>
                        {processing.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={processing.progress_percentage} className="w-16" />
                        <span className="text-sm">{processing.progress_percentage}%</span>
                      </div>
                    </TableCell>
                    <TableCell>{formatDate(processing.estimated_completion)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedProcessing(processing)
                                setSelectedOrder(order || null)
                              }}
                            >
                              <Settings className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Manage Production Stage</DialogTitle>
                              <DialogDescription>
                                {processing.stage.replace("_", " ")} - {order?.customer_name}
                              </DialogDescription>
                            </DialogHeader>
                            {selectedProcessing && (
                              <ProductionStageModal
                                processing={selectedProcessing}
                                order={selectedOrder}
                                onStatusUpdate={updateProcessingStatus}
                                onProgressUpdate={updateProgress}
                              />
                            )}
                          </DialogContent>
                        </Dialog>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

interface ProductionStageModalProps {
  processing: OrderProcessing
  order: Order | null
  onStatusUpdate: (processingId: string, status: string, notes?: string) => void
  onProgressUpdate: (processingId: string, progress: number) => void
}

function ProductionStageModal({ processing, order, onStatusUpdate, onProgressUpdate }: ProductionStageModalProps) {
  const [notes, setNotes] = useState(processing.notes || "")
  const [progress, setProgress] = useState(processing.progress_percentage)

  const handleStatusUpdate = (newStatus: string) => {
    onStatusUpdate(processing.id, newStatus, notes)
  }

  const handleProgressUpdate = () => {
    onProgressUpdate(processing.id, progress)
  }

  return (
    <div className="space-y-6">
      {/* Order Info */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h3 className="font-semibold mb-2">Order Information</h3>
          <div className="space-y-1 text-sm">
            <div>
              <strong>Customer:</strong> {order?.customer_name}
            </div>
            <div>
              <strong>Type:</strong> {order?.furniture_type}
            </div>
            <div>
              <strong>Order ID:</strong> {processing.order_id.slice(0, 8)}...
            </div>
          </div>
        </div>
        <div>
          <h3 className="font-semibold mb-2">Stage Information</h3>
          <div className="space-y-1 text-sm">
            <div>
              <strong>Stage:</strong> {processing.stage.replace("_", " ")}
            </div>
            <div>
              <strong>Status:</strong> {processing.status}
            </div>
            <div>
              <strong>Progress:</strong> {processing.progress_percentage}%
            </div>
          </div>
        </div>
      </div>

      {/* Progress Update */}
      <div>
        <h3 className="font-semibold mb-2">Update Progress</h3>
        <div className="flex items-center gap-4">
          <Input
            type="number"
            min="0"
            max="100"
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            className="w-20"
          />
          <span>%</span>
          <Button onClick={handleProgressUpdate} size="sm">
            Update Progress
          </Button>
        </div>
        <Progress value={progress} className="mt-2" />
      </div>

      {/* Status Actions */}
      <div>
        <h3 className="font-semibold mb-2">Status Actions</h3>
        <div className="flex gap-2 flex-wrap">
          <Button
            onClick={() => handleStatusUpdate("in_progress")}
            disabled={processing.status === "in_progress"}
            size="sm"
          >
            <Play className="h-4 w-4 mr-1" />
            Start
          </Button>
          <Button
            onClick={() => handleStatusUpdate("paused")}
            disabled={processing.status === "paused"}
            variant="outline"
            size="sm"
          >
            <Pause className="h-4 w-4 mr-1" />
            Pause
          </Button>
          <Button
            onClick={() => handleStatusUpdate("completed")}
            disabled={processing.status === "completed"}
            variant="outline"
            size="sm"
          >
            <CheckCircle className="h-4 w-4 mr-1" />
            Complete
          </Button>
          <Button
            onClick={() => handleStatusUpdate("blocked")}
            disabled={processing.status === "blocked"}
            variant="destructive"
            size="sm"
          >
            <XCircle className="h-4 w-4 mr-1" />
            Block
          </Button>
        </div>
      </div>

      {/* Notes */}
      <div>
        <h3 className="font-semibold mb-2">Notes</h3>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add notes about this production stage..."
          rows={3}
        />
      </div>

      {/* Timestamps */}
      {(processing.actual_start_time || processing.actual_end_time) && (
        <div>
          <h3 className="font-semibold mb-2">Timestamps</h3>
          <div className="space-y-1 text-sm">
            {processing.actual_start_time && (
              <div>
                <strong>Started:</strong> {new Date(processing.actual_start_time).toLocaleString()}
              </div>
            )}
            {processing.actual_end_time && (
              <div>
                <strong>Completed:</strong> {new Date(processing.actual_end_time).toLocaleString()}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
