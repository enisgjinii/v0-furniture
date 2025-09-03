"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TreePine, Sparkles, AlertTriangle, Layers, Star } from "lucide-react"
import { getAllWoodMaterials, type WoodMaterial } from "@/utils/wood-materials-service-simple"
import { MaterialCard } from "@/components/material-card"
import { cn } from "@/lib/utils"

interface ColorConfig {
  bodyMaterial: string
  bodyColor: string
  frontMaterial: string
  frontColor: string
  backMaterial: string
  backColor: string
}

interface ColorsTabProps {
  colorConfig?: ColorConfig
  onColorConfigChange: (config: ColorConfig) => void
}

const DEFAULT_COLOR_CONFIG: ColorConfig = {
  bodyMaterial: "",
  bodyColor: "#DEB887", // Natural oak color
  frontMaterial: "",
  frontColor: "#DEB887", // Natural oak color
  backMaterial: "",
  backColor: "#F5F5DC", // Light beige for back panel
}

export function ColorsTab({ colorConfig, onColorConfigChange }: ColorsTabProps) {
  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<string>("body")
  const [materialTypeFilter, setMaterialTypeFilter] = useState<string>("all")

  const safeColorConfig = colorConfig || DEFAULT_COLOR_CONFIG

  useEffect(() => {
    const loadMaterials = async () => {
      try {
        setLoading(true)
        setError(null)
        console.log("[v0] Loading realistic wood materials...")

        const materials = await getAllWoodMaterials(false) // Only active materials
        console.log("[v0] Loaded materials:", materials.length)

        setMaterials(materials)

        // Auto-select default materials if none selected
        if (!safeColorConfig.bodyMaterial && materials.length > 0) {
          const defaultMaterial = materials.find(m => m.id === "oak-natural") || materials[0]
          handleMaterialChange("bodyMaterial", defaultMaterial.id)
        }

      } catch (error) {
        console.error("[v0] Error loading materials:", error)
        setError(error instanceof Error ? error.message : "Failed to load materials")
      } finally {
        setLoading(false)
      }
    }

    loadMaterials()
  }, [])

  const getFilteredMaterials = (componentType: "body" | "front" | "back") => {
    const requiredThickness = componentType === "back" ? 8 : 18 // Back: 8mm, Body/Front: 18mm

    let filtered = materials.filter((material) => {
      // Check thickness compatibility
      if (!material.available_dimensions || material.available_dimensions.length === 0) {
        return true
      }
      return material.available_dimensions.some((dim) => dim.thickness === requiredThickness)
    })

    // Apply material type filter
    if (materialTypeFilter !== "all") {
      filtered = filtered.filter(m => m.material_type === materialTypeFilter)
    }

    // Sort by popularity (wood materials first, then others)
    return filtered.sort((a, b) => {
      const aIsWood = a.material_type === "wood-veneer"
      const bIsWood = b.material_type === "wood-veneer"
      
      if (aIsWood && !bIsWood) return -1
      if (!aIsWood && bIsWood) return 1
      
      return (b.popularity || 0) - (a.popularity || 0)
    })
  }

  const handleMaterialChange = (part: keyof ColorConfig, materialId: string) => {
    const material = materials.find((m) => m.id === materialId)
    
    // Get the actual color from the material
    let actualColor = material?.color || "#DEB887" // Default to oak color

    console.log("[v0] Material selection:", { part, materialId, actualColor, material })

    onColorConfigChange({
      ...safeColorConfig,
      [part]: materialId,
      [`${part.replace("Material", "Color")}`]: actualColor,
    })
  }

  const getMaterialById = (materialId: string) => {
    return materials.find((m) => m.id === materialId)
  }

  const getMaterialTypeIcon = (type: string) => {
    switch (type) {
      case "wood-veneer":
        return <TreePine className="w-4 h-4" />
      case "premium-decor":
        return <Sparkles className="w-4 h-4" />
      default:
        return <Layers className="w-4 h-4" />
    }
  }

  const getMaterialTypeName = (type: string) => {
    switch (type) {
      case "wood-veneer":
        return "Wood Veneer"
      case "premium-decor":
        return "Premium Decor"
      case "high-gloss":
        return "High Gloss"
      case "matte-textured":
        return "Matte Textured"
      default:
        return type.charAt(0).toUpperCase() + type.slice(1)
    }
  }

  const materialTypes = [...new Set(materials.map(m => m.material_type))]
  const woodMaterials = materials.filter(m => m.material_type === "wood-veneer")
  const popularMaterials = materials.filter(m => (m.popularity || 0) >= 80).slice(0, 6)

  const renderMaterialSelector = (
    label: string,
    materialKey: keyof ColorConfig,
    colorKey: keyof ColorConfig,
    componentType: "body" | "front" | "back",
  ) => {
    const materialId = safeColorConfig[materialKey]
    const selectedMaterial = getMaterialById(materialId)
    const filteredMaterials = getFilteredMaterials(componentType)
    const requiredThickness = componentType === "back" ? 8 : 18

    return (
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CardTitle className="text-lg">{label}</CardTitle>
              <Badge variant="outline" className="text-xs">
                {requiredThickness}mm required
              </Badge>
            </div>
            {selectedMaterial && (
              <Badge variant="secondary">
                {selectedMaterial.name}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {/* Material Type Filter */}
          <div className="mb-4">
            <Label className="text-sm font-medium mb-2 block">Material Type</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={materialTypeFilter === "all" ? "default" : "outline"}
                onClick={() => setMaterialTypeFilter("all")}
                className="h-8"
              >
                All Materials ({materials.length})
              </Button>
              {materialTypes.map((type) => {
                const typeCount = materials.filter(m => m.material_type === type).length
                return (
                  <Button
                    key={type}
                    size="sm"
                    variant={materialTypeFilter === type ? "default" : "outline"}
                    onClick={() => setMaterialTypeFilter(type)}
                    className="h-8"
                  >
                    {getMaterialTypeIcon(type)}
                    <span className="ml-1">{getMaterialTypeName(type)} ({typeCount})</span>
                  </Button>
                )
              })}
            </div>
          </div>

          {/* Popular/Featured Materials */}
          {materialTypeFilter === "all" && popularMaterials.length > 0 && (
            <div className="mb-6">
              <Label className="text-sm font-medium mb-3 block flex items-center">
                <Star className="w-4 h-4 mr-1 text-yellow-500" />
                Popular Materials
              </Label>
              <div className="grid grid-cols-6 gap-3">
                {popularMaterials.map((material) => (
                  <MaterialCard
                    key={material.id}
                    material={material}
                    isSelected={materialId === material.id}
                    onSelect={() => handleMaterialChange(materialKey, material.id)}
                    size="small"
                  />
                ))}
              </div>
            </div>
          )}

          {/* All Materials Grid */}
          <div>
            <Label className="text-sm font-medium mb-3 block">
              {materialTypeFilter === "all" ? "All Materials" : `${getMaterialTypeName(materialTypeFilter)} Materials`}
              {filteredMaterials.length > 0 && (
                <span className="text-gray-500 ml-1">({filteredMaterials.length})</span>
              )}
            </Label>
            
            {loading ? (
              <div className="grid grid-cols-4 gap-4">
                {[...Array(8)].map((_, i) => (
                  <Skeleton key={i} className="aspect-[4/3] rounded-lg" />
                ))}
              </div>
            ) : filteredMaterials.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>No {requiredThickness}mm materials available for this filter</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-2"
                  onClick={() => setMaterialTypeFilter("all")}
                >
                  Show All Materials
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-4">
                {filteredMaterials.map((material) => (
                  <MaterialCard
                    key={material.id}
                    material={material}
                    isSelected={materialId === material.id}
                    onSelect={() => handleMaterialChange(materialKey, material.id)}
                    size="medium"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Selected Material Details */}
          {selectedMaterial && (
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h4 className="font-medium text-blue-900 mb-2">Selected Material</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-blue-700 font-medium">Material:</span> {selectedMaterial.name}
                </div>
                <div>
                  <span className="text-blue-700 font-medium">Type:</span> {getMaterialTypeName(selectedMaterial.material_type)}
                </div>
                <div>
                  <span className="text-blue-700 font-medium">Thickness:</span> {requiredThickness}mm
                </div>
                <div>
                  <span className="text-blue-700 font-medium">Price:</span> €{selectedMaterial.price_per_sqm}/m²
                </div>
                {selectedMaterial.wait_time_days && (
                  <div className="col-span-2">
                    <span className="text-blue-700 font-medium">Lead Time:</span> {selectedMaterial.wait_time_days} days
                  </div>
                )}
              </div>
              {selectedMaterial.description && (
                <p className="text-blue-700 text-sm mt-2">{selectedMaterial.description}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-red-500" />
            <h3 className="text-lg font-medium text-red-600 mb-2">Error Loading Materials</h3>
            <p className="text-red-500 mb-4">{error}</p>
            <Button 
              onClick={() => window.location.reload()}
              variant="outline"
              size="sm"
            >
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <TreePine className="w-5 h-5 mr-2 text-green-600" />
            Material Selection
          </CardTitle>
          <p className="text-sm text-gray-600">
            Choose high-quality materials for different parts of your furniture. 
            Wood veneer materials feature realistic grain patterns.
          </p>
        </CardHeader>
      </Card>

      {/* Tabs for different furniture parts */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="body" className="flex items-center">
            <Layers className="w-4 h-4 mr-1" />
            Body & Shelves
          </TabsTrigger>
          <TabsTrigger value="front" className="flex items-center">
            <TreePine className="w-4 h-4 mr-1" />
            Fronts & Doors
          </TabsTrigger>
          <TabsTrigger value="back" className="flex items-center">
            <Sparkles className="w-4 h-4 mr-1" />
            Back Panel
          </TabsTrigger>
        </TabsList>

        <TabsContent value="body">
          {renderMaterialSelector("Body & Shelves Material", "bodyMaterial", "bodyColor", "body")}
        </TabsContent>

        <TabsContent value="front">
          {renderMaterialSelector("Fronts & Doors Material", "frontMaterial", "frontColor", "front")}
        </TabsContent>

        <TabsContent value="back">
          {renderMaterialSelector("Back Panel Material", "backMaterial", "backColor", "back")}
        </TabsContent>
      </Tabs>

      {/* Summary */}
      {(safeColorConfig.bodyMaterial || safeColorConfig.frontMaterial || safeColorConfig.backMaterial) && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="text-green-800 flex items-center">
              <Star className="w-5 h-5 mr-2" />
              Material Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {safeColorConfig.bodyMaterial && (
                <div className="text-center">
                  <div className="text-sm font-medium text-green-700">Body & Shelves</div>
                  <div className="text-green-600">{getMaterialById(safeColorConfig.bodyMaterial)?.name}</div>
                </div>
              )}
              {safeColorConfig.frontMaterial && (
                <div className="text-center">
                  <div className="text-sm font-medium text-green-700">Fronts & Doors</div>
                  <div className="text-green-600">{getMaterialById(safeColorConfig.frontMaterial)?.name}</div>
                </div>
              )}
              {safeColorConfig.backMaterial && (
                <div className="text-center">
                  <div className="text-sm font-medium text-green-700">Back Panel</div>
                  <div className="text-green-600">{getMaterialById(safeColorConfig.backMaterial)?.name}</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
