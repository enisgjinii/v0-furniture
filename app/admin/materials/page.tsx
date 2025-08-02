"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Trash2,
  Eye,
  EyeOff,
  Package,
  Euro,
  Ruler,
  AlertTriangle,
  Database,
  CheckCircle,
  HardDrive,
  Hash,
} from "lucide-react"
import { toast } from "@/components/ui/use-toast"
import MaterialCreator from "./material-creator"
import MaterialEditor from "./material-editor"
import {
  getAllWoodMaterials,
  toggleWoodMaterialStatus,
  deleteWoodMaterial,
  getStorageStatus,
  type WoodMaterial,
} from "@/utils/wood-materials-service"

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [storageStatus, setStorageStatus] = useState<any>(null)

  // Load materials from database
  const loadMaterials = async () => {
    try {
      setLoading(true)
      setError(null)
      console.log("MaterialsPage: Loading materials...")

      const data = await getAllWoodMaterials(true) // Include inactive materials
      console.log("MaterialsPage: Loaded materials:", data)

      setMaterials(data)
    } catch (err: any) {
      console.error("MaterialsPage: Error loading materials:", err)
      setError(err.message || "Failed to load materials")
      toast({
        title: "Loading Failed",
        description: err.message || "Failed to load materials",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Load storage status
  const loadStorageStatus = async () => {
    try {
      const status = await getStorageStatus()
      setStorageStatus(status)
    } catch (err) {
      console.error("Failed to load storage status:", err)
    }
  }

  // Toggle material active status
  const handleToggleStatus = async (materialId: string, currentStatus: boolean) => {
    try {
      setActionLoading(materialId)
      console.log(`MaterialsPage: Toggling status for ${materialId} to ${!currentStatus}`)

      await toggleWoodMaterialStatus(materialId, !currentStatus)

      toast({
        title: "Status Updated",
        description: `Material ${!currentStatus ? "activated" : "deactivated"} successfully`,
        variant: "default",
      })

      // Reload materials to reflect changes
      await loadMaterials()
    } catch (err: any) {
      console.error("MaterialsPage: Error toggling status:", err)
      toast({
        title: "Update Failed",
        description: err.message || "Failed to update material status",
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  // Delete material
  const handleDelete = async (materialId: string, materialName: string) => {
    if (!confirm(`Are you sure you want to delete "${materialName}"? This action cannot be undone.`)) {
      return
    }

    try {
      setActionLoading(materialId)
      console.log(`MaterialsPage: Deleting material ${materialId}`)

      await deleteWoodMaterial(materialId)

      toast({
        title: "Material Deleted",
        description: `"${materialName}" has been deleted successfully`,
        variant: "default",
      })

      // Reload materials to reflect changes
      await loadMaterials()
    } catch (err: any) {
      console.error("MaterialsPage: Error deleting material:", err)
      toast({
        title: "Deletion Failed",
        description: err.message || "Failed to delete material",
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  // Format price for display
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-EU", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
    }).format(price)
  }

  // Format dimensions for display
  const formatDimensions = (dimensions: any[]) => {
    if (!dimensions || dimensions.length === 0) return "No dimensions"

    return dimensions
      .slice(0, 2)
      .map((dim) => `${dim.width}×${dim.height}×${dim.thickness}mm`)
      .join(", ")
  }

  // Load materials and storage status on component mount
  useEffect(() => {
    loadMaterials()
    loadStorageStatus()
  }, [])

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Materials Management</h1>
          <p className="text-gray-600 mt-2">
            Manage wood materials, pricing, and availability for the furniture builder
          </p>
        </div>
        <MaterialCreator onMaterialCreated={loadMaterials} />
      </div>

      <Separator />

      {/* Storage Configuration Status */}
      {storageStatus && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Alert>
            <HardDrive className="h-4 w-4" />
            <AlertDescription>
              <strong>Storage Status:</strong> {storageStatus.recommendedAction}
              <div className="mt-2 space-y-1">
                {storageStatus.buckets.map((bucket: any) => (
                  <div key={bucket.name} className="flex items-center gap-2 text-sm">
                    {bucket.accessible ? (
                      <CheckCircle className="h-3 w-3 text-green-600" />
                    ) : (
                      <AlertTriangle className="h-3 w-3 text-red-600" />
                    )}
                    <span className="font-mono">{bucket.name}</span>
                    <span className="text-gray-500">- {bucket.status}</span>
                  </div>
                ))}
              </div>
            </AlertDescription>
          </Alert>

          {storageStatus.hasAccessibleBucket ? (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Upload Ready:</strong> File uploads are working properly. You can upload texture images for
                materials.
              </AlertDescription>
            </Alert>
          ) : (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Upload Issues:</strong> Storage buckets exist but may have permission issues. Materials can
                still be created without textures.
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Materials</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{materials.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Materials</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{materials.filter((m) => m.active).length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Base Price</CardTitle>
            <Euro className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {materials.length > 0
                ? formatPrice(materials.reduce((sum, m) => sum + m.base_price, 0) / materials.length)
                : "€0.00"}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Material Types</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{new Set(materials.map((m) => m.material_type)).size}</div>
          </CardContent>
        </Card>
      </div>

      {/* Error State */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Error:</strong> {error}
            <Button variant="outline" size="sm" className="ml-4 bg-transparent" onClick={loadMaterials}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full mb-4" />
                <div className="space-y-2">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Materials Grid */}
      {!loading && !error && (
        <>
          {materials.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Package className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No Materials Found</h3>
                <p className="text-gray-500 text-center mb-4">
                  Get started by creating your first wood material for the furniture builder.
                </p>
                <MaterialCreator onMaterialCreated={loadMaterials} />
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {materials.map((material) => (
                <Card key={material.id} className={`relative ${!material.active ? "opacity-60" : ""}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{material.name}</CardTitle>
                        <CardDescription className="capitalize">
                          {material.material_type.replace("_", " ")}
                        </CardDescription>
                        {/* Material ID Display */}
                        {material.material_id && (
                          <div className="flex items-center gap-1 mt-1">
                            <Hash className="h-3 w-3 text-gray-400" />
                            <span className="text-xs text-gray-500 font-mono">{material.material_id}</span>
                          </div>
                        )}
                      </div>
                      <Badge variant={material.active ? "default" : "secondary"}>
                        {material.active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Texture Preview */}
                    {material.texture_url ? (
                      <div className="w-full h-32 bg-gray-100 rounded-md overflow-hidden">
                        <img
                          src={material.texture_url || "/placeholder.svg"}
                          alt={`${material.name} texture`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.style.display = "none"
                            target.nextElementSibling?.classList.remove("hidden")
                          }}
                        />
                        <div className="hidden w-full h-full flex items-center justify-center text-gray-400">
                          <Package className="h-8 w-8" />
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-32 bg-gray-100 rounded-md flex items-center justify-center">
                        <Package className="h-8 w-8 text-gray-400" />
                      </div>
                    )}

                    {/* Description */}
                    {material.description && (
                      <p className="text-sm text-gray-600 line-clamp-2">{material.description}</p>
                    )}

                    {/* Pricing */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Base Price:</span>
                        <div className="font-semibold">{formatPrice(material.base_price)}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">Per m²:</span>
                        <div className="font-semibold">{formatPrice(material.price_per_sqm)}</div>
                      </div>
                    </div>

                    {/* Dimensions */}
                    <div className="text-sm">
                      <span className="text-gray-500 flex items-center gap-1">
                        <Ruler className="h-3 w-3" />
                        Dimensions:
                      </span>
                      <div className="text-xs text-gray-600 mt-1">
                        {formatDimensions(material.available_dimensions)}
                      </div>
                    </div>

                    {/* Wait Time */}
                    <div className="text-sm">
                      <span className="text-gray-500">Wait Time:</span>
                      <span className="ml-2">{material.wait_time_days} days</span>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      <MaterialEditor material={material} onMaterialUpdated={loadMaterials} />

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleStatus(material.id, material.active)}
                        disabled={actionLoading === material.id}
                        className="flex-1"
                      >
                        {actionLoading === material.id ? (
                          "Updating..."
                        ) : material.active ? (
                          <>
                            <EyeOff className="h-3 w-3 mr-1" />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3 mr-1" />
                            Activate
                          </>
                        )}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(material.id, material.name)}
                        disabled={actionLoading === material.id}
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
        </>
      )}
    </div>
  )
}
