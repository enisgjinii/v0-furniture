"use client"

import { Suspense, useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Loading from "./loading"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/use-toast"
import { AlertCircle, Edit, Trash2, Package, Hash, ImageIcon } from "lucide-react"
import EdgeCreator from "./edge-creator"
import EdgeEditor from "./edge-editor"
import { isAdmin } from "@/utils/admin-utils"
import {
  getAllEdgeOptions,
  deleteEdgeOption,
  toggleEdgeOptionStatus,
  type EdgeOption,
} from "@/utils/edge-options-service"
import { getAllWoodMaterials, type WoodMaterial } from "@/utils/wood-materials-service"

const EdgesContent = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [edges, setEdges] = useState<EdgeOption[]>([])
  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [editingEdge, setEditingEdge] = useState<EdgeOption | null>(null)

  // Load edge options and materials
  const loadData = async () => {
    try {
      setLoading(true)
      console.log("EdgesPage: Loading edge options and materials...")

      const [edgeData, materialData] = await Promise.all([
        getAllEdgeOptions(true), // Include inactive options
        getAllWoodMaterials(),
      ])

      console.log("EdgesPage: Loaded edge options:", edgeData)
      console.log("EdgesPage: Loaded materials:", materialData)

      setEdges(edgeData)
      setMaterials(materialData)
    } catch (error: any) {
      console.error("EdgesPage: Error loading data:", error)
      toast({
        title: "Loading Failed",
        description: error.message || "Failed to load edge options",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Check admin access
  useEffect(() => {
    async function checkAccess() {
      const adminCheck = await isAdmin()
      setIsAuthorized(adminCheck)
      if (adminCheck) {
        loadData()
      } else {
        setLoading(false)
      }
    }

    checkAccess()
  }, [])

  // Toggle edge option status
  const handleToggleStatus = async (edgeId: string, currentStatus: boolean) => {
    try {
      setActionLoading(edgeId)
      console.log(`EdgesPage: Toggling status for ${edgeId} to ${!currentStatus}`)

      const success = await toggleEdgeOptionStatus(edgeId, !currentStatus)

      if (success) {
        toast({
          title: "Status Updated",
          description: `Edge option ${!currentStatus ? "activated" : "deactivated"} successfully`,
          variant: "default",
        })
        await loadData() // Reload data
      } else {
        throw new Error("Failed to update status")
      }
    } catch (err: any) {
      console.error("EdgesPage: Error toggling status:", err)
      toast({
        title: "Update Failed",
        description: err.message || "Failed to update edge option status",
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  // Delete edge option
  const handleDelete = async (edgeId: string, edgeName: string) => {
    if (!confirm(`Are you sure you want to delete "${edgeName}"? This action cannot be undone.`)) {
      return
    }

    try {
      setActionLoading(edgeId)
      console.log(`EdgesPage: Deleting edge option ${edgeId}`)

      const success = await deleteEdgeOption(edgeId)

      if (success) {
        toast({
          title: "Edge Option Deleted",
          description: `"${edgeName}" has been deleted successfully`,
          variant: "default",
        })
        await loadData() // Reload data
      } else {
        throw new Error("Failed to delete edge option")
      }
    } catch (err: any) {
      console.error("EdgesPage: Error deleting edge option:", err)
      toast({
        title: "Deletion Failed",
        description: err.message || "Failed to delete edge option",
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  // Handle filter changes
  const handleFilterChange = (filter: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (filter === "all") {
      params.delete("filter")
    } else {
      params.set("filter", filter)
    }
    router.push(`/admin/edges?${params.toString()}`)
  }

  // Get material name by ID
  const getMaterialName = (materialId?: string) => {
    if (!materialId) return "No material connection"
    const material = materials.find((m) => m.material_id === materialId)
    return material ? material.name : `Material ID: ${materialId}`
  }

  // Format price for display
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-EU", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
    }).format(price)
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
      <div className="bg-red-50 border-l-4 border-red-500 p-4 my-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <AlertCircle className="h-5 w-5 text-red-500" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">You do not have permission to access this page.</p>
          </div>
        </div>
      </div>
    )
  }

  // Filter logic using searchParams
  const filter = searchParams.get("filter") || "all"
  const filteredEdges =
    filter === "all"
      ? edges
      : filter === "active"
        ? edges.filter((edge) => edge.active)
        : edges.filter((edge) => !edge.active)

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Edge Options Management</h1>
          <p className="text-gray-600 mt-2">Manage edge banding options and connect them to materials</p>
        </div>
        <EdgeCreator materials={materials} onEdgeCreated={loadData} />
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Edge Options</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{edges.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Options</CardTitle>
            <Package className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{edges.filter((e) => e.active).length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Connected to Materials</CardTitle>
            <Hash className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{edges.filter((e) => e.material_id).length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Price/Meter</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {edges.length > 0
                ? formatPrice(edges.reduce((sum, e) => sum + e.price_per_meter, 0) / edges.length)
                : "€0.00"}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-4 mb-6">
        <Button variant={filter === "all" ? "default" : "outline"} onClick={() => handleFilterChange("all")}>
          All Edge Options ({edges.length})
        </Button>
        <Button variant={filter === "active" ? "default" : "outline"} onClick={() => handleFilterChange("active")}>
          Active Only ({edges.filter((e) => e.active).length})
        </Button>
        <Button variant={filter === "inactive" ? "default" : "outline"} onClick={() => handleFilterChange("inactive")}>
          Inactive Only ({edges.filter((e) => !e.active).length})
        </Button>
      </div>

      {/* Edge Options Grid */}
      {filteredEdges.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Package className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-600 mb-2">
              {filter === "all" ? "No Edge Options Found" : `No ${filter} Edge Options Found`}
            </h3>
            <p className="text-gray-500 text-center mb-4">
              {filter === "all"
                ? "Get started by creating your first edge option for materials."
                : `There are no ${filter} edge options at the moment.`}
            </p>
            {filter === "all" && <EdgeCreator materials={materials} onEdgeCreated={loadData} />}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEdges.map((edge) => (
            <Card key={edge.id} className={`relative ${!edge.active ? "opacity-60" : ""}`}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{edge.name}</CardTitle>
                    <CardDescription>
                      {edge.material && `${edge.material}`}
                      {edge.thickness && ` • ${edge.thickness}mm`}
                    </CardDescription>
                    {/* Material Connection Display */}
                    {edge.material_id && (
                      <div className="flex items-center gap-1 mt-1">
                        <Hash className="h-3 w-3 text-blue-400" />
                        <span className="text-xs text-blue-600 font-mono">{edge.material_id}</span>
                        <span className="text-xs text-gray-500">→ {getMaterialName(edge.material_id)}</span>
                      </div>
                    )}
                  </div>
                  <Badge variant={edge.active ? "default" : "secondary"}>{edge.active ? "Active" : "Inactive"}</Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Edge Image Preview */}
                {edge.image_url ? (
                  <div className="w-full h-32 bg-gray-100 rounded-md overflow-hidden">
                    <img
                      src={edge.image_url || "/placeholder.svg"}
                      alt={`${edge.name} edge`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement
                        target.style.display = "none"
                        const nextElement = target.nextElementSibling as HTMLElement
                        if (nextElement) {
                          nextElement.classList.remove("hidden")
                        }
                      }}
                    />
                    <div className="hidden w-full h-full flex items-center justify-center text-gray-400">
                      <ImageIcon className="h-8 w-8" />
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-32 bg-gray-100 rounded-md flex items-center justify-center">
                    <ImageIcon className="h-8 w-8 text-gray-400" />
                  </div>
                )}

                {/* Description */}
                {edge.description && <p className="text-sm text-gray-600 line-clamp-2">{edge.description}</p>}

                {/* Price */}
                <div className="text-sm">
                  <span className="text-gray-500">Price per meter:</span>
                  <div className="font-semibold text-lg">{formatPrice(edge.price_per_meter)}</div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 bg-transparent"
                    onClick={() => setEditingEdge(edge)}
                    disabled={actionLoading === edge.id}
                  >
                    <Edit className="h-3 w-3 mr-1" />
                    Edit
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleStatus(edge.id, edge.active)}
                    disabled={actionLoading === edge.id}
                    className="flex-1"
                  >
                    {actionLoading === edge.id ? "Updating..." : edge.active ? "Deactivate" : "Activate"}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(edge.id, edge.name)}
                    disabled={actionLoading === edge.id}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edge Editor Modal */}
      {editingEdge && (
        <EdgeEditor
          edge={editingEdge}
          materials={materials}
          onClose={() => setEditingEdge(null)}
          onEdgeUpdated={loadData}
        />
      )}
    </div>
  )
}

const EdgesPage = () => {
  return (
    <Suspense fallback={<Loading />}>
      <EdgesContent />
    </Suspense>
  )
}

export default EdgesPage
