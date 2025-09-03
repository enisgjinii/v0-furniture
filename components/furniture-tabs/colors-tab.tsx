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
import { TreePine, Sparkles, AlertTriangle, Layers, Star, Search, Grid3X3, List, Eye, Zap, Copy, Shuffle, Settings } from "lucide-react"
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
  const [materialTypeFilter, setMaterialTypeFilter] = useState<string>("wood-veneer")
  const [viewMode, setViewMode] = useState<"grid" | "compact" | "list">("compact")
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")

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

      const hasRequiredThickness = material.available_dimensions.some((dim) => dim.thickness === requiredThickness)
      if (!hasRequiredThickness) return false

      // Apply material type filter
      if (materialTypeFilter !== "all" && material.material_type !== materialTypeFilter) {
        return false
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
      // First: prioritize wood materials
      const aIsWood = a.material_type === "wood-veneer"
      const bIsWood = b.material_type === "wood-veneer"
      
      if (aIsWood && !bIsWood) return -1
      if (!aIsWood && bIsWood) return 1
      
      // Second: prioritize popularity
      const popularityDiff = (b.popularity || 0) - (a.popularity || 0)
      if (popularityDiff !== 0) return popularityDiff
      
      // Third: prioritize price (lower first)
      return (a.price_per_sqm || 0) - (b.price_per_sqm || 0)
    })
  }

  // Smart material matching - suggest complementary materials
  const getSmartRecommendations = (baseComponentType: "body" | "front" | "back") => {
    const baseMaterialId = safeColorConfig[`${baseComponentType}Material` as keyof ColorConfig]
    const baseMaterial = getMaterialById(baseMaterialId)
    
    if (!baseMaterial) return []

    return materials.filter(material => {
      // Exclude already selected materials
      if (material.id === safeColorConfig.bodyMaterial || 
          material.id === safeColorConfig.frontMaterial || 
          material.id === safeColorConfig.backMaterial) {
        return false
      }

      // Same material type for consistency
      if (material.material_type === baseMaterial.material_type) return true
      
      // Similar price range (±30%)
      const priceRatio = material.price_per_sqm / baseMaterial.price_per_sqm
      if (priceRatio >= 0.7 && priceRatio <= 1.3) return true

      return false
    }).slice(0, 3)
  }

  // Quick preset combinations
  const applyPreset = (presetName: string) => {
    const presets = {
      "modern-oak": {
        bodyMaterial: "oak-natural",
        frontMaterial: "oak-white", 
        backMaterial: "premium-decor-off-white"
      },
      "classic-walnut": {
        bodyMaterial: "walnut-dark",
        frontMaterial: "walnut-dark",
        backMaterial: "premium-decor-dark-grey"
      },
      "scandinavian": {
        bodyMaterial: "ash-natural",
        frontMaterial: "maple-light",
        backMaterial: "premium-decor-white"
      },
      "warm-cherry": {
        bodyMaterial: "cherry-natural",
        frontMaterial: "cherry-natural", 
        backMaterial: "premium-decor-cream"
      }
    }

    const preset = presets[presetName as keyof typeof presets]
    if (preset) {
      const updatedConfig = { ...safeColorConfig }
      
      Object.entries(preset).forEach(([key, materialId]) => {
        const material = getMaterialById(materialId)
        if (material) {
          updatedConfig[key as keyof ColorConfig] = materialId
          updatedConfig[`${key.replace("Material", "Color")}` as keyof ColorConfig] = material.color || "#DEB887"
        }
      })
      
      onColorConfigChange(updatedConfig)
    }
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

  // Compact material selector with advanced features
  const renderCompactMaterialSelector = (
    componentType: "body" | "front" | "back",
  ) => {
    const materialKey = `${componentType}Material` as keyof ColorConfig
    const materialId = safeColorConfig[materialKey]
    const selectedMaterial = getMaterialById(materialId)
    const filteredMaterials = getFilteredMaterials(componentType)
    const recommendations = getSmartRecommendations(componentType)

    const renderMaterialGrid = () => {
      if (loading) {
        return (
          <div className={`grid gap-2 ${viewMode === "compact" ? "grid-cols-8" : viewMode === "grid" ? "grid-cols-4" : "grid-cols-1"}`}>
            {[...Array(viewMode === "compact" ? 8 : viewMode === "grid" ? 4 : 3)].map((_, i) => (
              <Skeleton key={i} className={viewMode === "compact" ? "h-12 w-12" : viewMode === "grid" ? "aspect-[4/3]" : "h-16"} />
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
          <div className="grid grid-cols-8 gap-2">
            {filteredMaterials.slice(0, 16).map((material) => (
              <button
                key={material.id}
                onClick={() => handleMaterialChange(materialKey, material.id)}
                className={cn(
                  "relative h-12 w-12 rounded-lg border-2 transition-all duration-200 hover:scale-105",
                  materialId === material.id 
                    ? "border-blue-500 ring-2 ring-blue-200" 
                    : "border-gray-200 hover:border-gray-300"
                )}
                title={`${material.name} - €${material.price_per_sqm}/m²`}
              >
                <div 
                  className="w-full h-full rounded-md" 
                  style={{ backgroundColor: material.color }}
                />
                {materialId === material.id && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-3 h-3 bg-blue-500 rounded-full border border-white" />
                      </div>
                )}
                {material.popularity && material.popularity >= 80 && (
                  <Star className="absolute -top-1 -right-1 w-3 h-3 text-yellow-500 fill-current" />
          )}
              </button>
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
                      <Star className="w-3 h-3 text-yellow-500 fill-current" />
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
        {/* Smart recommendations */}
        {recommendations.length > 0 && !searchTerm && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-amber-600" />
              <span className="text-sm font-medium text-amber-800">Smart Suggestions</span>
            </div>
            <div className="flex gap-2">
              {recommendations.map((material) => (
                <button
                  key={material.id}
                  onClick={() => handleMaterialChange(materialKey, material.id)}
                  className="flex items-center gap-2 px-3 py-1 bg-white border border-amber-300 rounded-md hover:bg-amber-50 transition-colors"
                  title={material.description}
                >
                  <div 
                    className="w-4 h-4 rounded border" 
                    style={{ backgroundColor: material.color }}
                  />
                  <span className="text-xs font-medium">{material.name}</span>
                  <span className="text-xs text-gray-500">€{material.price_per_sqm}</span>
                </button>
              ))}
              </div>
              </div>
        )}

        {/* Material selection */}
        {renderMaterialGrid()}
        
        {/* Selected material info */}
        {selectedMaterial && (
          <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div 
              className="w-8 h-8 rounded-md border border-blue-300" 
              style={{ backgroundColor: selectedMaterial.color }}
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-sm text-blue-900">{selectedMaterial.name}</span>
                <Badge variant="outline" className="text-xs">{getMaterialTypeName(selectedMaterial.material_type)}</Badge>
              </div>
              <div className="flex items-center gap-3 text-xs text-blue-700">
                <span>€{selectedMaterial.price_per_sqm}/m²</span>
                {selectedMaterial.wait_time_days && <span>{selectedMaterial.wait_time_days} days</span>}
              </div>
            </div>
          </div>
        )}
      </div>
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
    <div className="space-y-4">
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
                    <SelectItem value="wood-veneer">Wood Veneer</SelectItem>
                    <SelectItem value="premium-decor">Premium Decor</SelectItem>
                    <SelectItem value="high-gloss">High Gloss</SelectItem>
                    <SelectItem value="matte-textured">Matte</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {/* Quick Presets */}
              <div className="flex gap-2">
                <span className="text-xs text-gray-500 self-center">Quick presets:</span>
                <Button variant="outline" size="sm" onClick={() => applyPreset("modern-oak")} className="h-6 text-xs">
                  Modern Oak
                </Button>
                <Button variant="outline" size="sm" onClick={() => applyPreset("classic-walnut")} className="h-6 text-xs">
                  Classic Walnut
                </Button>
                <Button variant="outline" size="sm" onClick={() => applyPreset("scandinavian")} className="h-6 text-xs">
                  Scandinavian
                </Button>
                <Button variant="outline" size="sm" onClick={() => applyPreset("warm-cherry")} className="h-6 text-xs">
                  Warm Cherry
                </Button>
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

      {/* Compact Summary */}
      {(safeColorConfig.bodyMaterial || safeColorConfig.frontMaterial || safeColorConfig.backMaterial) && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-3">
            <div className="flex items-center gap-4">
              <Star className="w-4 h-4 text-green-600" />
              <div className="flex-1 grid grid-cols-3 gap-4 text-xs">
                {safeColorConfig.bodyMaterial && (
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-4 h-4 rounded border" 
                      style={{ backgroundColor: getMaterialById(safeColorConfig.bodyMaterial)?.color }}
                    />
                    <span className="font-medium text-green-700">
                      {getMaterialById(safeColorConfig.bodyMaterial)?.name}
                    </span>
                  </div>
                )}
                {safeColorConfig.frontMaterial && (
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-4 h-4 rounded border" 
                      style={{ backgroundColor: getMaterialById(safeColorConfig.frontMaterial)?.color }}
                    />
                    <span className="font-medium text-green-700">
                      {getMaterialById(safeColorConfig.frontMaterial)?.name}
                    </span>
            </div>
                )}
                {safeColorConfig.backMaterial && (
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-4 h-4 rounded border" 
                      style={{ backgroundColor: getMaterialById(safeColorConfig.backMaterial)?.color }}
                    />
                    <span className="font-medium text-green-700">
                      {getMaterialById(safeColorConfig.backMaterial)?.name}
                    </span>
                  </div>
                )}
              </div>
              <div className="text-xs text-green-600 font-medium">
                €{((getMaterialById(safeColorConfig.bodyMaterial)?.price_per_sqm || 0) + 
                   (getMaterialById(safeColorConfig.frontMaterial)?.price_per_sqm || 0) + 
                   (getMaterialById(safeColorConfig.backMaterial)?.price_per_sqm || 0)).toFixed(0)}/m²
            </div>
          </div>
        </CardContent>
      </Card>
      )}
    </div>
  )
}
