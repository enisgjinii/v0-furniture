"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Palette, Paintbrush, AlertTriangle } from "lucide-react"
import { getAllWoodMaterials, type WoodMaterial } from "@/utils/wood-materials-service"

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
        console.log("[v0] Loading materials from database...")

        const data = await getAllWoodMaterials(false) // Only active materials
        console.log("[v0] Loaded materials:", data.length)

        setMaterials(data)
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

    return materials.filter((material) =>
      material.available_dimensions.some((dim) => dim.thickness === requiredThickness),
    )
  }

  const handleMaterialChange = (part: keyof ColorConfig, materialId: string) => {
    const material = materials.find((m) => m.id === materialId)
    const defaultColor = material?.texture_url ? "#D2B48C" : "#FFFFFF"

    onColorConfigChange({
      ...safeColorConfig,
      [part]: materialId,
      [`${part.replace("Material", "Color")}`]: defaultColor,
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
      <div className="space-y-3">
        <Label className="text-sm font-medium">{label}</Label>
        <div className="text-xs text-gray-500 mb-2">Required thickness: {requiredThickness}mm</div>

        {/* Material Selection */}
        <div>
          <Label className="text-xs text-gray-600 mb-1 block">Material Type</Label>
          {loading ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <Select value={materialId} onValueChange={(value) => handleMaterialChange(materialKey, value)}>
              <SelectTrigger>
                <SelectValue placeholder={`Select ${requiredThickness}mm material`} />
              </SelectTrigger>
              <SelectContent>
                {filteredMaterials.length === 0 ? (
                  <div className="p-2 text-sm text-gray-500">No {requiredThickness}mm materials available</div>
                ) : (
                  filteredMaterials.map((material) => (
                    <SelectItem key={material.id} value={material.id}>
                      <div className="flex items-center gap-2">
                        <span>{material.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {material.material_type}
                        </Badge>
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
          <div className="space-y-2">
            <Label className="text-xs text-gray-600 mb-2 block">Material Preview</Label>

            {/* Texture Preview */}
            <div className="w-full h-24 bg-gray-100 rounded-md overflow-hidden border">
              {selectedMaterial.texture_url ? (
                <img
                  src={selectedMaterial.texture_url || "/placeholder.svg"}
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
                className={`${selectedMaterial.texture_url ? "hidden" : ""} w-full h-full flex items-center justify-center text-gray-400`}
              >
                <div className="w-full h-full" style={{ backgroundColor: currentColor }} />
              </div>
            </div>

            {/* Material Info */}
            <div className="p-2 bg-gray-50 rounded text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Material:</span>
                <span className="font-medium">{selectedMaterial.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Type:</span>
                <span className="font-medium capitalize">{selectedMaterial.material_type.replace("_", " ")}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Available thickness:</span>
                <span className="font-medium">
                  {selectedMaterial.available_dimensions
                    .filter((dim) => (componentType === "back" ? dim.thickness === 8 : dim.thickness === 18))
                    .map((dim) => `${dim.thickness}mm`)
                    .join(", ")}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Price per m²:</span>
                <span className="font-medium">€{selectedMaterial.price_per_sqm.toFixed(2)}</span>
              </div>
            </div>

            {/* Color Adjustment */}
            {componentType !== "body" && (
              <div>
                <Label className="text-xs text-gray-600 mb-2 block">Color Adjustment</Label>
                <input
                  type="color"
                  value={currentColor}
                  onChange={(e) => handleColorChange(colorKey, e.target.value)}
                  className="w-full h-8 rounded border cursor-pointer"
                />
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
      {/* Body Colors - 18mm materials */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Palette className="w-5 h-5" />
            Body & Structure (18mm)
          </CardTitle>
        </CardHeader>
        <CardContent>{renderColorPicker("Body Material & Color", "bodyMaterial", "bodyColor", "body")}</CardContent>
      </Card>

      {/* Front Colors - 18mm materials */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Paintbrush className="w-5 h-5" />
            Fronts & Doors (18mm)
          </CardTitle>
        </CardHeader>
        <CardContent>{renderColorPicker("Front Material & Color", "frontMaterial", "frontColor", "front")}</CardContent>
      </Card>

      {/* Back Panel Colors - 8mm materials */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Back Panel (8mm)</CardTitle>
        </CardHeader>
        <CardContent>
          {renderColorPicker("Back Panel Material & Color", "backMaterial", "backColor", "back")}
        </CardContent>
      </Card>

      {/* Material Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Material Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div
                  className="w-6 h-6 rounded border border-gray-300"
                  style={{ backgroundColor: safeColorConfig.bodyColor }}
                />
                <span className="text-sm font-medium">Body (18mm)</span>
              </div>
              <Badge variant="outline">{getMaterialById(safeColorConfig.bodyMaterial)?.name || "Not selected"}</Badge>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div
                  className="w-6 h-6 rounded border border-gray-300"
                  style={{ backgroundColor: safeColorConfig.frontColor }}
                />
                <span className="text-sm font-medium">Fronts (18mm)</span>
              </div>
              <Badge variant="outline">{getMaterialById(safeColorConfig.frontMaterial)?.name || "Not selected"}</Badge>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div
                  className="w-6 h-6 rounded border border-gray-300"
                  style={{ backgroundColor: safeColorConfig.backColor }}
                />
                <span className="text-sm font-medium">Back Panel (8mm)</span>
              </div>
              <Badge variant="outline">{getMaterialById(safeColorConfig.backMaterial)?.name || "Not selected"}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
