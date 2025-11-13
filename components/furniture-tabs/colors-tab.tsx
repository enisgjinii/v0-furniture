"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react"
import { getAllWoodMaterials, type WoodMaterial } from "@/utils/wood-materials-service"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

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
  const [bodyOpen, setBodyOpen] = useState(true)
  const [frontsOpen, setFrontsOpen] = useState(false)
  const [backPanelOpen, setBackPanelOpen] = useState(false)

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
    const requiredThicknesses = componentType === "back" ? [3, 8] : [18] // Back: 3mm or 8mm, Body/Front: 18mm

    return materials.filter((material) =>
      material.available_dimensions.some((dim) => requiredThicknesses.includes(dim.thickness)),
    )
  }

  const handleMaterialChange = (
    part: keyof ColorConfig,
    materialId: string,
    componentType: "body" | "front" | "back",
  ) => {
    const material = materials.find((m) => m.id === materialId)
    const defaultColor = material?.texture_url ? "#D2B48C" : "#FFFFFF"

    onColorConfigChange({
      ...safeColorConfig,
      [part]: materialId,
      [`${part.replace("Material", "Color")}`]: defaultColor,
    })

    // Close the section after selection
    if (componentType === "body") setBodyOpen(false)
    else if (componentType === "front") setFrontsOpen(false)
    else if (componentType === "back") setBackPanelOpen(false)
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

  const renderMaterialCard = (material: WoodMaterial, isSelected: boolean, onClick: () => void) => {
    return (
      <div
        key={material.id}
        onClick={onClick}
        className={`cursor-pointer rounded-lg border-2 p-3 transition-all hover:shadow-md ${
          isSelected ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"
        }`}
      >
        {/* Material Image */}
        <div className="w-full h-20 bg-gray-100 rounded overflow-hidden mb-2">
          {material.texture_url ? (
            <img
              src={material.texture_url || "/placeholder.svg"}
              alt={material.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement
                target.style.display = "none"
              }}
            />
          ) : (
            <div className="w-full h-full bg-gray-300 flex items-center justify-center text-gray-500 text-xs">
              No Image
            </div>
          )}
        </div>
        {/* Material Name */}
        <div className="text-sm font-medium text-center truncate">{material.name}</div>
        <div className="text-xs text-gray-500 text-center mt-1">€{material.price_per_sqm.toFixed(2)}/m²</div>
      </div>
    )
  }

  const renderMaterialSection = (
    label: string,
    materialKey: keyof ColorConfig,
    componentType: "body" | "front" | "back",
    isOpen: boolean,
    setOpen: (open: boolean) => void,
  ) => {
    const materialId = safeColorConfig[materialKey] as string
    const selectedMaterial = getMaterialById(materialId)
    const filteredMaterials = getFilteredMaterials(componentType)
    const requiredThickness = componentType === "back" ? "3mm / 8mm" : "18mm"

    return (
      <Collapsible open={isOpen} onOpenChange={setOpen} className="w-full">
        <CollapsibleTrigger asChild>
          <button className="w-full px-4 py-3 bg-white border rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-between">
            <div className="flex items-center gap-3">
              {selectedMaterial?.texture_url ? (
                <div className="w-8 h-8 rounded border border-gray-300 overflow-hidden flex-shrink-0">
                  <img
                    src={selectedMaterial.texture_url || "/placeholder.svg"}
                    alt={selectedMaterial.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      target.style.display = "none"
                    }}
                  />
                </div>
              ) : (
                <div className="w-8 h-8 rounded border border-gray-300 bg-gray-100 flex-shrink-0" />
              )}
              <span className="font-medium">{label}</span>
              <Badge variant="outline" className="text-xs">
                {requiredThickness}
              </Badge>
            </div>
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="mt-3 p-4 bg-gray-50 rounded-lg">
            {loading ? (
              <div className="grid grid-cols-2 gap-3">
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
                <Skeleton className="h-32" />
              </div>
            ) : filteredMaterials.length === 0 ? (
              <div className="text-sm text-gray-500 text-center py-4">
                No {componentType === "back" ? "3mm / 8mm" : "18mm"} materials available
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {filteredMaterials.map((material) =>
                  renderMaterialCard(material, material.id === materialId, () =>
                    handleMaterialChange(materialKey, material.id, componentType),
                  ),
                )}
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>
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
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        {renderMaterialSection("Body & Structure", "bodyMaterial", "body", bodyOpen, setBodyOpen)}
        {renderMaterialSection("Fronts & Doors", "frontMaterial", "front", frontsOpen, setFrontsOpen)}
        {renderMaterialSection("Back Panel", "backMaterial", "back", backPanelOpen, setBackPanelOpen)}
      </div>
    </div>
  )
}
