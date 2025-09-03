"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Palette, TreePine, Sparkles, AlertTriangle } from "lucide-react"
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
  bodyColor: "#D2B48C",
  frontMaterial: "",
  frontColor: "#8B4513",
  backMaterial: "",
  backColor: "#F5F5DC",
}

export function ColorsTab({ colorConfig, onColorConfigChange }: ColorsTabProps) {
  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const safeColorConfig = colorConfig || DEFAULT_COLOR_CONFIG

  useEffect(() => {
    const loadMaterials = async () => {
      try {
        setLoading(true)
        setError(null)
        console.log("[v0] Loading materials...")

        // Load materials (static with enhanced properties)
        const materials = await getAllWoodMaterials(false) // Only active materials
        console.log("[v0] Loaded materials:", materials.length)

        setMaterials(materials)
      } catch (err: any) {
        console.error("[v0] Error loading materials:", err)
        setError(err.message || "Failed to load materials")
      } finally {
        setLoading(false)
      }
    }

    loadMaterials()
  }, [])

  const getFilteredMaterials = (componentType: "body" | "front" | "back") => {
    const requiredThickness = componentType === "back" ? 8 : 18 // Back: 8mm, Body/Front: 18mm

    return materials.filter((material) => {
      // If material has no dimensions, assume it can be used for any thickness
      if (!material.available_dimensions || material.available_dimensions.length === 0) {
        return true
      }

      // Check if any dimension matches the required thickness
      return material.available_dimensions.some((dim) => dim.thickness === requiredThickness)
    })
  }

  const handleMaterialChange = (part: keyof ColorConfig, materialId: string) => {
    const material = materials.find((m) => m.id === materialId)
    
    // Get the actual color from the material or find it in MATERIAL_CATEGORIES
    let actualColor = "#D2B48C" // Default fallback color
    
    if (material?.color) {
      actualColor = material.color
    } else {
      // If material not found in materials list, check MATERIAL_CATEGORIES
      for (const category of MATERIAL_CATEGORIES) {
        for (const option of category.options) {
          const optionId = `${category.id}-${option.id}`
          if (optionId === materialId) {
            actualColor = option.color
            break
          }
        }
        if (actualColor !== "#D2B48C") break // Stop if we found a color
      }
    }

    console.log("[v0] Material change:", { part, materialId, actualColor, material })

    onColorConfigChange({
      ...safeColorConfig,
      [part]: materialId,
      [`${part.replace("Material", "Color")}`]: actualColor,
    })
  }

  const handleColorChange = (part: keyof ColorConfig, color: string) => {
    onColorConfigChange({
      ...safeColorConfig,
      [part]: color,
    })
  }

  const getMaterialById = (materialId: string) => {
    return materials.find((m) => m.id === materialId)
  }

  const renderColorPicker = (
    label: string,
    materialKey: keyof ColorConfig,
    colorKey: keyof ColorConfig,
    componentType: "body" | "front" | "back",
  ) => {
    const materialId = safeColorConfig[materialKey] as string
    const currentColor = safeColorConfig[colorKey] as string
    const filteredMaterials = getFilteredMaterials(componentType)
    const selectedMaterial = getMaterialById(materialId)
    const requiredThickness = componentType === "back" ? 8 : 18

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium">{label}</Label>
          <Badge variant="outline" className="text-xs">
            {requiredThickness}mm
          </Badge>
        </div>

        {/* Quick Material Selection from Constants */}
        <div>
          <Label className="text-xs font-medium text-gray-700 mb-2 block">Quick Selection</Label>
          <div className="grid grid-cols-8 gap-2 mb-4">
            {MATERIAL_CATEGORIES.slice(0, 2).flatMap((category) =>
              category.options.slice(0, 4).map((option) => {
                const optionId = `${category.id}-${option.id}`
                const isSelected = materialId === optionId
                
                return (
                  <button
                    key={optionId}
                    onClick={() => handleMaterialChange(materialKey, optionId)}
                    className={cn(
                      "relative w-12 h-12 rounded-lg border-2 transition-all duration-200",
                      "hover:scale-105 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/50",
                      isSelected 
                        ? "border-primary scale-105 shadow-md ring-2 ring-primary/20" 
                        : "border-gray-200 hover:border-gray-300"
                    )}
                    title={option.name}
                  >
                    <div 
                      className="w-full h-full rounded-md"
                      style={{ backgroundColor: option.color }}
                    />
                    {isSelected && (
                      <div className="absolute inset-0 bg-primary/20 rounded-md flex items-center justify-center">
                        <div className="w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-white rounded-full" />
                        </div>
                      </div>
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Full Material Selection */}
        <div>
          <Label className="text-xs font-medium text-gray-700 mb-2 block">All Materials</Label>
          {loading ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <Select value={materialId} onValueChange={(value) => handleMaterialChange(materialKey, value)}>
              <SelectTrigger className="h-12">
                <SelectValue placeholder={`Select ${requiredThickness}mm material`} />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {filteredMaterials.length === 0 ? (
                  <div className="p-4 text-sm text-gray-500 text-center">
                    No {requiredThickness}mm materials available
                  </div>
                ) : (
                  filteredMaterials.map((material) => (
                    <SelectItem key={material.id} value={material.id} className="h-12">
                      <div className="flex items-center gap-3 w-full">
                        <div 
                          className="w-6 h-6 rounded border border-gray-300 flex-shrink-0"
                          style={{ backgroundColor: currentColor }}
                        />
                        <div className="flex-1 min-w-0">
                          <span className="font-medium">{material.name}</span>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-[10px] px-1">
                              {material.material_type.replace('_', ' ')}
                            </Badge>
                            <span className="text-xs text-gray-500">
                              €{material.price_per_sqm}/m²
                            </span>
                          </div>
                        </div>
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Material Preview */}
        {selectedMaterial && (
          <div className="space-y-3">
            <Label className="text-xs font-medium text-gray-700 mb-2 block">Material Preview</Label>

            {/* Texture Preview */}
            <div className="relative w-full h-32 bg-gray-100 rounded-lg overflow-hidden border-2 border-gray-200">
              {selectedMaterial.texture_url ? (
                <img
                  src={selectedMaterial.texture_url}
                  alt={selectedMaterial.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = "none"
                    target.nextElementSibling?.classList.remove("hidden")
                  }}
                />
              ) : null}
              <div
                className={cn(
                  "w-full h-full flex items-center justify-center",
                  selectedMaterial.texture_url ? "hidden" : ""
                )}
                style={{ backgroundColor: currentColor }}
              >
                <div className="text-center">
                  <div className="w-16 h-16 rounded-lg border-2 border-white/30 mx-auto mb-2" />
                  <p className="text-xs text-white/80 font-medium">{selectedMaterial.name}</p>
                </div>
              </div>
              
              {/* Color overlay for texture materials */}
              {selectedMaterial.texture_url && componentType !== "body" && (
                <div 
                  className="absolute inset-0 mix-blend-overlay opacity-60"
                  style={{ backgroundColor: currentColor }}
                />
              )}
            </div>

            {/* Material Info Card */}
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-700">Material</span>
                <span className="text-xs font-semibold text-gray-900">{selectedMaterial.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Type</span>
                <Badge variant="secondary" className="text-[10px] px-2">
                  {selectedMaterial.material_type.replace("_", " ").toUpperCase()}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Thickness</span>
                <span className="text-xs font-medium text-gray-900">
                  {selectedMaterial.available_dimensions && selectedMaterial.available_dimensions.length > 0
                    ? selectedMaterial.available_dimensions
                        .filter((dim) => (componentType === "back" ? dim.thickness === 8 : dim.thickness === 18))
                        .map((dim) => `${dim.thickness}mm`)
                        .join(", ")
                    : `${requiredThickness}mm`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Price</span>
                <span className="text-xs font-semibold text-green-700">
                  €{selectedMaterial.price_per_sqm.toFixed(2)}/m²
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Lead Time</span>
                <span className="text-xs text-gray-900">
                  {selectedMaterial.wait_time_days} days
                </span>
              </div>
            </div>

            {/* Color Adjustment */}
            {(componentType !== "body" || !selectedMaterial.texture_url) && (
              <div className="space-y-2">
                <Label className="text-xs font-medium text-gray-700 mb-2 block">
                  Color {selectedMaterial.texture_url ? "Tint" : "Selection"}
                </Label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={currentColor}
                    onChange={(e) => handleColorChange(colorKey, e.target.value)}
                    className="w-12 h-12 rounded-lg border-2 border-gray-200 cursor-pointer hover:border-gray-300 transition-colors"
                  />
                  <div className="flex-1">
                    <div className="text-xs font-medium text-gray-700 mb-1">
                      {currentColor.toUpperCase()}
                    </div>
                    <div className="text-xs text-gray-500">
                      {selectedMaterial.texture_url 
                        ? "Adjust tint intensity" 
                        : "Choose base color"
                      }
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          <div>
            <p className="text-sm font-medium text-red-800">Error loading materials</p>
            <p className="text-xs text-red-600">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Furniture Colors & Materials</h3>
          <p className="text-sm text-gray-600 mt-1">Choose materials and colors for different furniture components</p>
        </div>
        <Badge variant="secondary" className="text-xs">
          {materials.length} Materials Available
        </Badge>
      </div>

      {/* Body Colors - 18mm materials */}
      <Card className="shadow-sm border-l-4 border-l-blue-500">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Palette className="w-5 h-5 text-blue-600" />
            Body & Structure
            <Badge variant="outline" className="ml-2 text-xs">18mm Required</Badge>
          </CardTitle>
          <p className="text-sm text-gray-600 mt-1">
            Main furniture structure including shelves, sides, and top/bottom panels
          </p>
        </CardHeader>
        <CardContent>{renderColorPicker("Body Material & Color", "bodyMaterial", "bodyColor", "body")}</CardContent>
      </Card>

      {/* Front Colors - 18mm materials */}
      <Card className="shadow-sm border-l-4 border-l-green-500">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Paintbrush className="w-5 h-5 text-green-600" />
            Fronts & Doors
            <Badge variant="outline" className="ml-2 text-xs">18mm Required</Badge>
          </CardTitle>
          <p className="text-sm text-gray-600 mt-1">
            Visible front panels, door faces, and drawer fronts
          </p>
        </CardHeader>
        <CardContent>{renderColorPicker("Front Material & Color", "frontMaterial", "frontColor", "front")}</CardContent>
      </Card>

      {/* Back Panel Colors - 8mm materials */}
      <Card className="shadow-sm border-l-4 border-l-orange-500">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <div className="w-5 h-5 bg-orange-600 rounded" />
            Back Panel
            <Badge variant="outline" className="ml-2 text-xs">8mm Required</Badge>
          </CardTitle>
          <p className="text-sm text-gray-600 mt-1">
            Rear panel for structural support and finished appearance
          </p>
        </CardHeader>
        <CardContent>
          {renderColorPicker("Back Panel Material & Color", "backMaterial", "backColor", "back")}
        </CardContent>
      </Card>

      {/* Material Summary */}
      <Card className="shadow-sm bg-gradient-to-r from-gray-50 to-gray-100">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <div className="w-5 h-5 bg-gray-600 rounded" />
            Material Summary
          </CardTitle>
          <p className="text-sm text-gray-600 mt-1">
            Overview of selected materials and estimated costs
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {/* Body Summary */}
            <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div
                    className="w-8 h-8 rounded-lg border-2 border-gray-300 shadow-sm"
                    style={{ backgroundColor: safeColorConfig.bodyColor }}
                  />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border border-white" />
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-900">Body Structure</span>
                  <p className="text-xs text-gray-500">18mm thickness</p>
                </div>
              </div>
              <div className="text-right">
                <Badge variant="outline" className="mb-1">
                  {getMaterialById(safeColorConfig.bodyMaterial)?.name || "Not selected"}
                </Badge>
                {getMaterialById(safeColorConfig.bodyMaterial) && (
                  <p className="text-xs text-green-600 font-medium">
                    €{getMaterialById(safeColorConfig.bodyMaterial)?.price_per_sqm.toFixed(2)}/m²
                  </p>
                )}
              </div>
            </div>

            {/* Front Summary */}
            <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div
                    className="w-8 h-8 rounded-lg border-2 border-gray-300 shadow-sm"
                    style={{ backgroundColor: safeColorConfig.frontColor }}
                  />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border border-white" />
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-900">Fronts & Doors</span>
                  <p className="text-xs text-gray-500">18mm thickness</p>
                </div>
              </div>
              <div className="text-right">
                <Badge variant="outline" className="mb-1">
                  {getMaterialById(safeColorConfig.frontMaterial)?.name || "Not selected"}
                </Badge>
                {getMaterialById(safeColorConfig.frontMaterial) && (
                  <p className="text-xs text-green-600 font-medium">
                    €{getMaterialById(safeColorConfig.frontMaterial)?.price_per_sqm.toFixed(2)}/m²
                  </p>
                )}
              </div>
            </div>

            {/* Back Summary */}
            <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div
                    className="w-8 h-8 rounded-lg border-2 border-gray-300 shadow-sm"
                    style={{ backgroundColor: safeColorConfig.backColor }}
                  />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-orange-500 rounded-full border border-white" />
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-900">Back Panel</span>
                  <p className="text-xs text-gray-500">8mm thickness</p>
                </div>
              </div>
              <div className="text-right">
                <Badge variant="outline" className="mb-1">
                  {getMaterialById(safeColorConfig.backMaterial)?.name || "Not selected"}
                </Badge>
                {getMaterialById(safeColorConfig.backMaterial) && (
                  <p className="text-xs text-green-600 font-medium">
                    €{getMaterialById(safeColorConfig.backMaterial)?.price_per_sqm.toFixed(2)}/m²
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
