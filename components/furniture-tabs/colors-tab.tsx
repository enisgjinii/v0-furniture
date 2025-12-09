"use client"

import { useState, useEffect } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { AlertTriangle, Check } from "lucide-react"
import { getAllWoodMaterials, type WoodMaterial } from "@/utils/wood-materials-service"

interface ColorConfig {
  bodyMaterial: string
  bodyColor: string
  frontMaterial: string
  frontColor: string
  backMaterial: string
  backColor: string
}

export type ActiveSection = "body" | "fronts" | "back"

interface ColorsTabProps {
  colorConfig?: ColorConfig
  onColorConfigChange: (config: ColorConfig) => void
  mobileCompact?: boolean
  activeSection?: ActiveSection
  onActiveSectionChange?: (section: ActiveSection) => void
}

const DEFAULT_COLOR_CONFIG: ColorConfig = {
  bodyMaterial: "",
  bodyColor: "#D2B48C",
  frontMaterial: "",
  frontColor: "#8B4513",
  backMaterial: "",
  backColor: "#F5F5DC",
}

export function ColorsTab({
  colorConfig,
  onColorConfigChange,
  mobileCompact = false,
  activeSection: externalActiveSection,
  onActiveSectionChange,
}: ColorsTabProps) {
  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [internalActiveSection, setInternalActiveSection] = useState<ActiveSection>("body")

  const activeSection = externalActiveSection ?? internalActiveSection
  const setActiveSection = onActiveSectionChange ?? setInternalActiveSection

  const safeColorConfig = colorConfig || DEFAULT_COLOR_CONFIG

  useEffect(() => {
    const loadMaterials = async () => {
      try {
        setLoading(true)
        setError(null)
        const data = await getAllWoodMaterials(false)
        setMaterials(data)
      } catch (err: any) {
        console.error("Error loading materials:", err)
        setError(err.message || "Failed to load materials")
      } finally {
        setLoading(false)
      }
    }

    loadMaterials()
  }, [])

  const getFilteredMaterials = (componentType: ActiveSection) => {
    const requiredThicknesses = componentType === "back" ? [3, 8] : [18]
    return materials.filter((material) =>
      material.available_dimensions.some((dim) => requiredThicknesses.includes(dim.thickness)),
    )
  }

  const handleMaterialSelect = (materialId: string) => {
    const material = materials.find((m) => m.id === materialId)
    const defaultColor = material?.texture_url ? "#D2B48C" : "#FFFFFF"

    const materialKey =
      activeSection === "body" ? "bodyMaterial" : activeSection === "fronts" ? "frontMaterial" : "backMaterial"
    const colorKey = activeSection === "body" ? "bodyColor" : activeSection === "fronts" ? "frontColor" : "backColor"

    onColorConfigChange({
      ...safeColorConfig,
      [materialKey]: materialId,
      [colorKey]: defaultColor,
    })
  }

  const getSelectedMaterialId = () => {
    if (activeSection === "body") return safeColorConfig.bodyMaterial
    if (activeSection === "fronts") return safeColorConfig.frontMaterial
    return safeColorConfig.backMaterial
  }

  const getSectionLabel = (section: ActiveSection) => {
    if (section === "body") return "Body"
    if (section === "fronts") return "Fronts"
    return "Back"
  }

  if (error) {
    return (
      <div className="p-4">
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

  const filteredMaterials = getFilteredMaterials(activeSection)
  const selectedMaterialId = getSelectedMaterialId()

  return (
    <div className="flex flex-col h-full">
      {!mobileCompact && (
        <div className="grid grid-cols-3 gap-2 p-1 bg-gray-100 rounded-lg mx-3 mt-3">
          {(["body", "fronts", "back"] as ActiveSection[]).map((section) => {
            const isActive = activeSection === section

            return (
              <button
                key={section}
                onClick={() => setActiveSection(section)}
                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  isActive ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {getSectionLabel(section)}
              </button>
            )
          })}
        </div>
      )}

      {/* Middle row: Color/material grid only */}
      <div className={`flex-1 overflow-y-auto ${mobileCompact ? "" : "p-3"}`}>
        {loading ? (
          <div className="grid grid-cols-3 gap-2">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-lg" />
            ))}
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="text-sm text-gray-500 text-center py-8">
            No {activeSection === "back" ? "3mm / 8mm" : "18mm"} materials available
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {filteredMaterials.map((material) => {
              const isSelected = material.id === selectedMaterialId
              return (
                <button
                  key={material.id}
                  onClick={() => handleMaterialSelect(material.id)}
                  className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                    isSelected
                      ? "border-blue-500 ring-2 ring-blue-200 shadow-md"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  {/* Material texture/image */}
                  {material.texture_url ? (
                    <img
                      src={material.texture_url || "/placeholder.svg"}
                      alt={material.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                      <span className="text-gray-400 text-xs">No img</span>
                    </div>
                  )}

                  {/* Selected checkmark */}
                  {isSelected && (
                    <div className="absolute top-1 right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}

                  {/* Material name overlay */}
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-1 py-0.5">
                    <p className="text-white text-[10px] font-medium truncate text-center">{material.name}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
