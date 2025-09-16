"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Furniture2DStructureVisualizer } from "@/components/furniture-2d-structure-visualizer"
import { Package, Grid3X3 } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  scaleShelfPositions, 
  scaleColumnPositions,
  calculateOptimalShelfSpacing,
  calculateOptimalColumnSpacing
} from "@/utils/dimension-scaling-utils"

export type BaseType = "standard" | "legs" | "plinth" | "floating"
export type LegStyle = "round" | "square" | "angled" | "tapered" | "hairpin" | "hairpin-modern"
export type PlinthStyle = "standard" | "recessed" | "floating" | "modern"

export interface BaseConfig {
  type: BaseType
  height: number
  legStyle: LegStyle
  legColor: string
  hasAdjustableFeet: boolean
  selectedLegId?: string
  furnitureLegId?: string
  plinthStyle?: PlinthStyle
  hasKickPlate?: boolean
  kickPlateDepth?: number
}

interface CorpusTabProps {
  furnitureType: string
  baseConfig: BaseConfig
  onBaseConfigChange: (config: BaseConfig) => void
  shelfCount: number
  onShelfCountChange: (count: number) => void
  columnCount: number
  onColumnCountChange: (count: number) => void
  hasMountingStrip: boolean
  onMountingStripChange: (hasMountingStrip: boolean) => void
  dimensions: {
    width: number
    height: number
    depth: number
  }
  previousDimensions?: {
    width: number
    height: number
    depth: number
  }
  onCustomDividersChange?: (
    dividers: Array<{
      id: string
      type: "horizontal" | "vertical"
      position: number
      compartmentId: string
    }>,
  ) => void
  enableAutoScaling?: boolean
  onAutoScalingChange?: (enabled: boolean) => void
}

export function CorpusTab({
  furnitureType,
  baseConfig,
  onBaseConfigChange,
  shelfCount,
  onShelfCountChange,
  columnCount,
  onColumnCountChange,
  hasMountingStrip,
  onMountingStripChange,
  dimensions,
  previousDimensions,
  onCustomDividersChange,
  enableAutoScaling = true,
  onAutoScalingChange,
}: CorpusTabProps) {
  // Get existing custom dividers from the furniture store
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const existingDividers = selectedFurniture?.configuration?.customDividers || []

  // Get store actions for shelf and column scaling
  const shelfPositions = useFurnitureStore((state) => state.shelfPositions)
  const columnPositions = useFurnitureStore((state) => state.columnPositions)
  const updateShelfPosition = useFurnitureStore((state) => state.updateShelfPosition)
  const updateColumnPosition = useFurnitureStore((state) => state.updateColumnPosition)
  const setShelfCount = useFurnitureStore((state) => state.setShelfCount)
  const setColumnCount = useFurnitureStore((state) => state.setColumnCount)

  // Initialize divisions from existing custom dividers if available
  const [divisions, setDivisions] = useState<Array<{ type: "horizontal" | "vertical"; position: number; id: string }>>(
    [],
  )

  // State to track which base option is expanded
  const [expandedOption, setExpandedOption] = useState<BaseType | null>(null)

  const handleDivisionAdd = (division: { type: "horizontal" | "vertical"; position: number; id: string }) => {
    setDivisions([...divisions, division])
  }

  const handleDivisionMove = (id: string, newPosition: number) => {
    setDivisions(divisions.map((division) => (division.id === id ? { ...division, position: newPosition } : division)))
  }

  const handleDivisionRemove = (id: string) => {
    setDivisions(divisions.filter((division) => division.id !== id))
  }

  const handleCustomDividersChange = (
    dividers: Array<{ type: "horizontal" | "vertical"; position: number; id: string }>,
  ) => {
    setDivisions(dividers)
    if (onCustomDividersChange) {
      // Add compartmentId to match expected interface
      const dividersWithCompartmentId = dividers.map(divider => ({
        ...divider,
        compartmentId: "default" // or generate appropriate compartment ID
      }))
      onCustomDividersChange(dividersWithCompartmentId)
    }
  }

  const handleBaseTypeChange = (type: BaseType) => {
    onBaseConfigChange({
      ...baseConfig,
      type,
      height: type === "standard" ? 0 : type === "legs" ? 15 : type === "plinth" ? 10 : 5,
    })
    setExpandedOption(expandedOption === type ? null : type)
  }

  const handleBaseHeightChange = (height: number) => {
    onBaseConfigChange({
      ...baseConfig,
      height,
    })
  }

  const handleLegStyleChange = (legStyle: LegStyle) => {
    onBaseConfigChange({
      ...baseConfig,
      legStyle,
    })
  }

  const handleLegColorChange = (legColor: string) => {
    onBaseConfigChange({
      ...baseConfig,
      legColor,
    })
  }

  const handleAdjustableFeetChange = (hasAdjustableFeet: boolean) => {
    onBaseConfigChange({
      ...baseConfig,
      hasAdjustableFeet,
    })
  }


  return (
    <div className="space-y-6">
      {/* 2D Structure Visualizer */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Grid3X3 className="w-5 h-5" />
            Structure Layout
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Furniture2DStructureVisualizer
            dimensions={dimensions}
            shelfCount={shelfCount}
            columnCount={columnCount}
            divisions={divisions}
            onDivisionAdd={handleDivisionAdd}
            onDivisionMove={handleDivisionMove}
            onDivisionRemove={handleDivisionRemove}
            onDividersChange={handleCustomDividersChange}
            baseConfig={baseConfig}
            existingDividers={existingDividers}
          />
        </CardContent>
      </Card>

      {/* Base Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="w-5 h-5" />
            Base Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="mb-3 block text-sm font-medium">Base Options</Label>
            <div className="space-y-2">
              {/* No Base Option */}
              <div>
                <Button
                  variant={baseConfig.type === "standard" ? "default" : "outline"}
                  size="sm"
                  className={`w-full justify-start text-sm ${
                    baseConfig.type === "standard" ? "bg-blue-600 hover:bg-blue-700" : ""
                  }`}
                  onClick={() => handleBaseTypeChange("standard")}
                >
                  No base
                </Button>
              </div>

              {/* Legs Option */}
              <div>
                <Button
                  variant={baseConfig.type === "legs" ? "default" : "outline"}
                  size="sm"
                  className={`w-full justify-start text-sm ${
                    baseConfig.type === "legs" ? "bg-blue-600 hover:bg-blue-700" : ""
                  }`}
                  onClick={() => handleBaseTypeChange("legs")}
                >
                  Legs
                </Button>

                {expandedOption === "legs" && (
                  <div className="mt-2 ml-4 p-3 bg-gray-50 rounded-md space-y-4">
                    <div>
                      <Label className="text-xs font-medium mb-2 block">Height</Label>
                      <div className="flex gap-2">
                        <Button
                          variant={baseConfig.height === 10 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(10)}
                        >
                          10cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 15 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(15)}
                        >
                          15cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 20 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(20)}
                        >
                          20cm
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-medium mb-2 block">Leg Style</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant={baseConfig.legStyle === "round" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegStyleChange("round" as LegStyle)}
                        >
                          Round
                        </Button>
                        <Button
                          variant={baseConfig.legStyle === "square" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegStyleChange("square" as LegStyle)}
                        >
                          Square
                        </Button>
                        <Button
                          variant={baseConfig.legStyle === "angled" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegStyleChange("angled" as LegStyle)}
                        >
                          Angled
                        </Button>
                        <Button
                          variant={baseConfig.legStyle === "tapered" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegStyleChange("tapered" as LegStyle)}
                        >
                          Tapered
                        </Button>
                        <Button
                          variant={baseConfig.legStyle === "hairpin" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegStyleChange("hairpin" as LegStyle)}
                        >
                          Hairpin
                        </Button>
                        <Button
                          variant={baseConfig.legStyle === "hairpin-modern" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegStyleChange("hairpin-modern" as LegStyle)}
                        >
                          Modern Hairpin
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-medium mb-2 block">Color</Label>
                      <div className="flex gap-2 flex-wrap">
                        <Button
                          variant={baseConfig.legColor === "#222222" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegColorChange("#222222")}
                        >
                          Black
                        </Button>
                        <Button
                          variant={baseConfig.legColor === "#FFFFFF" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegColorChange("#FFFFFF")}
                        >
                          White
                        </Button>
                        <Button
                          variant={baseConfig.legColor === "#C0C0C0" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegColorChange("#C0C0C0")}
                        >
                          Chrome
                        </Button>
                        <Button
                          variant={baseConfig.legColor === "#D4AF37" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegColorChange("#D4AF37")}
                        >
                          Gold
                        </Button>
                        <Button
                          variant={baseConfig.legColor === "#A0522D" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleLegColorChange("#A0522D")}
                        >
                          Wood
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-medium mb-2 block">Adjustable Feet</Label>
                      <Button
                        variant={baseConfig.hasAdjustableFeet ? "default" : "outline"}
                        size="sm"
                        className="text-xs"
                        onClick={() => handleAdjustableFeetChange(!baseConfig.hasAdjustableFeet)}
                      >
                        {baseConfig.hasAdjustableFeet ? "Enabled" : "Disabled"}
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Plinth Base Option */}
              <div>
                <Button
                  variant={baseConfig.type === "plinth" ? "default" : "outline"}
                  size="sm"
                  className={`w-full justify-start text-sm ${
                    baseConfig.type === "plinth" ? "bg-blue-600 hover:bg-blue-700" : ""
                  }`}
                  onClick={() => handleBaseTypeChange("plinth")}
                >
                  Plinth base
                </Button>

                {expandedOption === "plinth" && (
                  <div className="mt-2 ml-4 p-3 bg-gray-50 rounded-md space-y-3">
                    <div>
                      <Label className="text-xs font-medium mb-2 block">Plinth Style</Label>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant={baseConfig.plinthStyle === "standard" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, plinthStyle: "standard" })}
                        >
                          Standard
                        </Button>
                        <Button
                          variant={baseConfig.plinthStyle === "recessed" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, plinthStyle: "recessed" })}
                        >
                          Recessed
                        </Button>
                        <Button
                          variant={baseConfig.plinthStyle === "floating" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, plinthStyle: "floating" })}
                        >
                          Floating
                        </Button>
                        <Button
                          variant={baseConfig.plinthStyle === "modern" ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, plinthStyle: "modern" })}
                        >
                          Modern
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-medium mb-2 block">Height Range</Label>
                      <div className="flex gap-2">
                        <Button
                          variant={baseConfig.height === 8 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(8)}
                        >
                          8cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 10 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(10)}
                        >
                          10cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 12 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(12)}
                        >
                          12cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 15 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(15)}
                        >
                          15cm
                        </Button>
                      </div>
                    </div>

                    <div>
                      <Label className="text-xs font-medium mb-2 block">Kick Plate</Label>
                      <div className="flex gap-2">
                        <Button
                          variant={baseConfig.hasKickPlate !== false ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, hasKickPlate: true })}
                        >
                          With Kick Plate
                        </Button>
                        <Button
                          variant={baseConfig.hasKickPlate === false ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => onBaseConfigChange({ ...baseConfig, hasKickPlate: false })}
                        >
                          Without Kick Plate
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 bg-gray-50 rounded-md">
            <h3 className="text-xs font-medium mb-2 flex items-center gap-1">
              <Package className="w-3 h-3" />
              Current Selection
            </h3>
            <div className="text-xs text-gray-600 space-y-1">
              <div>
                <span className="font-medium">
                  {baseConfig.type === "standard" ? "No base" : baseConfig.type === "legs" ? "Legs" : "Plinth base"}
                </span>
                {baseConfig.height > 0 && <span> • {baseConfig.height}mm height</span>}
              </div>

              {baseConfig.type === "legs" && baseConfig.legColor && (
                <div>
                  <span> • {baseConfig.legStyle} style</span>
                  <span> • {baseConfig.legColor} color</span>
                  {baseConfig.hasAdjustableFeet && <span> • Adjustable feet</span>}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

    </div>
  )
}
