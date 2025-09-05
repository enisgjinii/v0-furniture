"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TreePine, Sparkles, AlertTriangle, Layers, Search, Grid3X3, List, Eye, Copy, Shuffle, Settings } from "lucide-react"
import { getAllWoodMaterials, type WoodMaterial } from "@/utils/wood-materials-service"
import { MaterialCard } from "@/components/material-card"
import { cn } from "@/lib/utils"

interface ColorConfig {
  bodyMaterial: string
  bodyColor: string
  frontMaterial: string
  frontColor: string
  backMaterial: string
  backColor: string
  customTexture?: string
  bodyCustomTexture?: string
  frontCustomTexture?: string
  backCustomTexture?: string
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
  bodyCustomTexture: undefined,
  frontCustomTexture: undefined,
  backCustomTexture: undefined,
}

export function ColorsTab({ colorConfig, onColorConfigChange }: ColorsTabProps) {
  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<string>("body")
  const [materialTypeFilter, setMaterialTypeFilter] = useState<string>("all")
  const [viewMode, setViewMode] = useState<"grid" | "compact" | "list">("compact")
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  // Custom texture upload removed per product decision

  const safeColorConfig = colorConfig || DEFAULT_COLOR_CONFIG

  // Custom texture sync removed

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

      const hasRequiredThickness = material.available_dimensions.some((dim) => dim.thickness === requiredThickness)
      if (!hasRequiredThickness) return false

      // Apply material type filter
      if (materialTypeFilter !== "all") {
        // More flexible matching for material types
        const materialType = material.material_type || material.category || "unknown"
        if (materialTypeFilter === "wood-veneer" && !materialType.includes("wood")) {
          return false
        } else if (materialTypeFilter !== "wood-veneer" && materialType !== materialTypeFilter) {
          return false
        }
      }

      // Apply search filter
      if (searchTerm.trim()) {
        const searchLower = searchTerm.toLowerCase()
        return (
          material.name.toLowerCase().includes(searchLower) ||
          material.description?.toLowerCase().includes(searchLower) ||
          material.material_type.toLowerCase().includes(searchLower) ||
          material.subcategory?.toLowerCase().includes(searchLower)
        )
      }

      return true
    })

    // Advanced sorting logic
    return filtered.sort((a, b) => {
      // First: prioritize wood materials (more flexible matching)
      const aMaterialType = a.material_type || a.category || "unknown"
      const bMaterialType = b.material_type || b.category || "unknown"
      const aIsWood = aMaterialType.includes("wood")
      const bIsWood = bMaterialType.includes("wood")
      
      if (aIsWood && !bIsWood) return -1
      if (!aIsWood && bIsWood) return 1
      
      // Second: prioritize popularity
      const popularityDiff = (b.popularity || 0) - (a.popularity || 0)
      if (popularityDiff !== 0) return popularityDiff
      
      // Third: prioritize price (lower first)
      return (a.price_per_sqm || 0) - (b.price_per_sqm || 0)
    })
  }



  const handleMaterialChange = (part: keyof ColorConfig, materialId: string) => {
    const material = materials.find((m) => m.id === materialId)
    
    // Get the actual color from the material
    let actualColor = material?.color || "#DEB887" // Default to oak color

    console.log("[v0] Material selection:", {
      part,
      materialId,
      actualColor,
      material: {
        id: material?.id,
        name: material?.name,
        texture_url: material?.texture_url,
        thumbnail_url: material?.thumbnail_url,
        color: material?.color
      }
    })

    const newColorConfig = {
      ...safeColorConfig,
      [part]: materialId,
      [`${part.replace("Material", "Color")}`]: actualColor,
    }
    console.log("[v0] Updating colorConfig:", newColorConfig)
    console.log("[v0] Material selected - ID:", materialId, "Name:", material?.name, "Texture URL:", material?.texture_url)
    onColorConfigChange(newColorConfig)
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

  // Custom texture handlers removed

  const materialTypes = [...new Set(materials.map(m => m.material_type))]
  const woodMaterials = materials.filter(m => m.material_type === "wood-veneer")
  const popularMaterials = materials.filter(m => (m.popularity || 0) >= 80).slice(0, 6)

  // Compact material selector with advanced features
  const renderCompactMaterialSelector = (
    componentType: "body" | "front" | "back",
  ) => {
    const materialKey = `${componentType}Material` as keyof ColorConfig
    const materialId = safeColorConfig[materialKey]
    const selectedMaterial = getMaterialById(materialId || "")
    const filteredMaterials = getFilteredMaterials(componentType)


    const renderMaterialGrid = () => {
      if (loading) {
        return (
          <div className={`grid gap-3 ${viewMode === "compact" ? "grid-cols-4" : viewMode === "grid" ? "grid-cols-4" : "grid-cols-1"}`}>
            {[...Array(viewMode === "compact" ? 4 : viewMode === "grid" ? 4 : 3)].map((_, i) => (
              <Skeleton key={i} className={viewMode === "compact" ? "aspect-[3/2]" : viewMode === "grid" ? "aspect-[4/3]" : "h-16"} />
            ))}
          </div>
        )
      }

      if (filteredMaterials.length === 0) {
    return (
          <div className="text-center py-6">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p className="text-sm text-gray-500">No materials found</p>
            {searchTerm && (
              <Button variant="ghost" size="sm" onClick={() => setSearchTerm("")} className="mt-1">
                Clear search
              </Button>
            )}
          </div>
        )
      }

      if (viewMode === "compact") {
        return (
          <div className="grid grid-cols-4 gap-3">
            {filteredMaterials.slice(0, 16).map((material) => (
              <MaterialCard
                key={material.id}
                material={material}
                isSelected={materialId === material.id}
                onSelect={() => handleMaterialChange(materialKey, material.id)}
                size="small"
              />
            ))}
          </div>
        )
      }

      if (viewMode === "list") {
        return (
          <div className="space-y-2">
            {filteredMaterials.slice(0, 10).map((material) => (
              <button
                key={material.id}
                onClick={() => handleMaterialChange(materialKey, material.id)}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-lg border transition-all duration-200 text-left",
                  materialId === material.id 
                    ? "border-blue-500 bg-blue-50" 
                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                )}
              >
                <div 
                  className="w-8 h-8 rounded-md border border-gray-300 flex-shrink-0" 
                  style={{ backgroundColor: material.color }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">{material.name}</span>
                    {material.popularity && material.popularity >= 80 && (
                      <span className="text-yellow-500 text-xs">★</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span>{getMaterialTypeName(material.material_type)}</span>
                    <span>€{material.price_per_sqm}/m²</span>
                    {material.wait_time_days && <span>{material.wait_time_days}d</span>}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )
      }

      // Grid view
      return (
        <div className="grid grid-cols-3 gap-3">
          {filteredMaterials.slice(0, 6).map((material) => (
            <MaterialCard
              key={material.id}
              material={material}
              isSelected={materialId === material.id}
              onSelect={() => handleMaterialChange(materialKey, material.id)}
              size="small"
            />
          ))}
        </div>
      )
    }

      return (
        <div className="space-y-3">
          {/* Material selection */}
          {renderMaterialGrid()}
        </div>
      )
    }

  // Show loading state
  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3"></div>
            <p className="text-gray-500">Loading materials...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Show error state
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
    <div className="space-y-4">
      {/* Custom texture upload removed */}

      {/* Compact Header with Controls */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TreePine className="w-5 h-5 text-green-600" />
              <CardTitle className="text-base">Materials</CardTitle>
              <Badge variant="secondary" className="text-xs">{materials.length}</Badge>
            </div>
            <div className="flex items-center gap-2">
              {/* Quick Actions */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="h-8"
              >
                <Settings className="w-4 h-4" />
              </Button>
              
              {/* View Mode Toggle */}
              <div className="flex border rounded-md">
                <Button
                  variant={viewMode === "compact" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("compact")}
                  className="h-8 px-2"
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className="h-8 px-2"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
          
          {/* Advanced Controls */}
          {showAdvanced && (
            <div className="space-y-3 pt-3 border-t">
              {/* Search and Filters */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search materials..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 h-8"
                  />
                </div>
                <Select value={materialTypeFilter} onValueChange={setMaterialTypeFilter}>
                  <SelectTrigger className="w-40 h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="wood">Wood</SelectItem>
                    <SelectItem value="particleboard">Particleboard</SelectItem>
                    <SelectItem value="wood-veneer">Wood Veneer</SelectItem>
                    <SelectItem value="premium-decor">Premium Decor</SelectItem>
                    <SelectItem value="high-gloss">High Gloss</SelectItem>
                    <SelectItem value="matte-textured">Matte</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
            </div>
          )}
        </CardHeader>
      </Card>

      {/* Compact Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-3">
        <TabsList className="grid w-full grid-cols-3 h-9">
          <TabsTrigger value="body" className="text-xs">
            <Layers className="w-3 h-3 mr-1" />
            Body
          </TabsTrigger>
          <TabsTrigger value="front" className="text-xs">
            <TreePine className="w-3 h-3 mr-1" />
            Fronts
          </TabsTrigger>
          <TabsTrigger value="back" className="text-xs">
            <Sparkles className="w-3 h-3 mr-1" />
            Back
          </TabsTrigger>
        </TabsList>

        <TabsContent value="body" className="mt-3">
      <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Body & Shelves</CardTitle>
                <Badge variant="outline" className="text-xs">18mm</Badge>
              </div>
        </CardHeader>
            <CardContent className="pt-0">
              {renderCompactMaterialSelector("body")}
            </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="front" className="mt-3">
      <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Fronts & Doors</CardTitle>
                <Badge variant="outline" className="text-xs">18mm</Badge>
              </div>
        </CardHeader>
            <CardContent className="pt-0">
              {renderCompactMaterialSelector("front")}
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="back" className="mt-3">
      <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Back Panel</CardTitle>
                <Badge variant="outline" className="text-xs">8mm</Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {renderCompactMaterialSelector("back")}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

    </div>
  )
}
