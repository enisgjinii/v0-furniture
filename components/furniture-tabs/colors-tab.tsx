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
import { TreePine, Sparkles, AlertTriangle, Layers, Search, Grid3X3, List, Eye, Copy, Shuffle, Settings, Upload, Image as ImageIcon, X } from "lucide-react"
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
  const [materialTypeFilter, setMaterialTypeFilter] = useState<string>("wood-veneer")
  const [viewMode, setViewMode] = useState<"grid" | "compact" | "list">("compact")
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [customImage, setCustomImage] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedComponent, setSelectedComponent] = useState<"body" | "front" | "back">("body")

  const safeColorConfig = colorConfig || DEFAULT_COLOR_CONFIG

  // Sync customImage with component-specific custom texture
  useEffect(() => {
    const componentTextureKey = `${selectedComponent}CustomTexture` as keyof ColorConfig
    const componentTexture = safeColorConfig[componentTextureKey] as string | undefined
    
    console.log('🎨 Component changed to:', selectedComponent)
    console.log('🎨 Component texture key:', componentTextureKey)
    console.log('🎨 Component texture value:', componentTexture)
    console.log('🎨 Current custom image:', customImage)
    
    if (componentTexture && !customImage) {
      setCustomImage(componentTexture)
    } else if (!componentTexture && customImage) {
      setCustomImage(null)
    }
  }, [safeColorConfig, selectedComponent, customImage])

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

  // Handle image upload
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB')
      return
    }

    setIsUploading(true)
    
    // Create object URL for preview
    const imageUrl = URL.createObjectURL(file)
    setCustomImage(imageUrl)
    
    // Update color config with custom texture for selected component
    const componentTextureKey = `${selectedComponent}CustomTexture` as keyof ColorConfig
    const updatedConfig = {
      ...safeColorConfig,
      [componentTextureKey]: imageUrl
    }
    
    console.log('🎨 Uploading custom texture for', selectedComponent, ':', imageUrl)
    console.log('🎨 File details:', { name: file.name, size: file.size, type: file.type })
    console.log('🎨 Component texture key:', componentTextureKey)
    console.log('🎨 Updated color config:', updatedConfig)
    
    onColorConfigChange(updatedConfig)
    
    setIsUploading(false)
  }

  // Remove custom image
  const removeCustomImage = () => {
    if (customImage) {
      URL.revokeObjectURL(customImage)
    }
    setCustomImage(null)
    
    const componentTextureKey = `${selectedComponent}CustomTexture` as keyof ColorConfig
    onColorConfigChange({
      ...safeColorConfig,
      [componentTextureKey]: undefined
    })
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
    const selectedMaterial = getMaterialById(materialId || "")
    const filteredMaterials = getFilteredMaterials(componentType)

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
                  <span className="absolute -top-1 -right-1 text-yellow-500 text-xs">★</span>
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
      {/* Custom Image Upload */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-blue-600" />
              <CardTitle className="text-base">Custom Texture</CardTitle>
            </div>
            <div className="flex gap-1">
              <Button
                variant={selectedComponent === "body" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedComponent("body")}
                className="h-7 text-xs"
              >
                Body
              </Button>
              <Button
                variant={selectedComponent === "front" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedComponent("front")}
                className="h-7 text-xs"
              >
                Front
              </Button>
              <Button
                variant={selectedComponent === "back" ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedComponent("back")}
                className="h-7 text-xs"
              >
                Back
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-4">
            {customImage ? (
              <div className="space-y-3">
                <div className="relative">
                  <img 
                    src={customImage} 
                    alt="Custom texture preview" 
                    className="w-full h-32 object-cover rounded-lg border border-gray-200"
                  />
                  <Button
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2 h-6 w-6 p-0"
                    onClick={removeCustomImage}
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
                <p className="text-sm text-gray-600">
                  Custom texture applied to <span className="font-medium capitalize">{selectedComponent}</span> component
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Make sure to select a furniture piece to see the texture applied
                </p>
                {selectedComponent === "back" && (
                  <p className="text-xs text-orange-600 mt-1">
                    💡 Tip: Rotate the 3D view to see the back panel
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm text-gray-600 mb-2">Upload texture for <span className="font-medium capitalize">{selectedComponent}</span></p>
                  <p className="text-xs text-gray-500 mb-3">JPG, PNG, or WebP (max 5MB)</p>
                  <p className="text-xs text-blue-600 mb-3">Select a furniture piece to see the texture applied</p>
                  {selectedComponent === "back" && (
                    <p className="text-xs text-orange-600 mb-3">
                      💡 Tip: Rotate the 3D view to see the back panel
                    </p>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="texture-upload"
                    disabled={isUploading}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById('texture-upload')?.click()}
                    disabled={isUploading}
                    className="w-full"
                  >
                    {isUploading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin mr-2" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Choose Image
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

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
