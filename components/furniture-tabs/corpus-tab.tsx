"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Furniture2DStructureVisualizer } from "@/components/furniture-2d-structure-visualizer"
import { Package, Grid3X3 } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"

export type BaseType = "standard" | "legs" | "plinth" | "floating"

export interface BaseConfig {
  type: BaseType
  height: number
  legStyle: string
  legColor: string
  hasAdjustableFeet: boolean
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
  onCustomDividersChange?: (
    dividers: Array<{
      id: string
      type: "horizontal" | "vertical"
      position: number
      compartmentId: string
    }>,
  ) => void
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
  onCustomDividersChange,
}: CorpusTabProps) {
  // Get existing custom dividers from the furniture store
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const existingDividers = selectedFurniture?.configuration?.customDividers || []

  // Initialize divisions from existing custom dividers if available
  const [divisions, setDivisions] = useState<Array<{ type: "horizontal" | "vertical"; position: number; id: string }>>(
    [],
  )

  // Update divisions when custom dividers change from parent
  useEffect(() => {
    // This effect will run when the component receives new custom dividers from the parent
    // We don't need to do anything here as the Furniture2DStructureVisualizer handles its own state
  }, [])

  const handleBaseTypeChange = (type: BaseType) => {
    onBaseConfigChange({
      ...baseConfig,
      type,
      height: type === "standard" ? 0 : type === "legs" ? 15 : type === "plinth" ? 10 : 5,
    })
  }

  const handleBaseHeightChange = (height: number) => {
    onBaseConfigChange({
      ...baseConfig,
      height,
    })
  }

  const handleLegStyleChange = (legStyle: string) => {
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

  const handleDivisionAdd = (type: "horizontal" | "vertical") => {
    const newDivision = {
      type,
      position: type === "horizontal" ? dimensions.height / 2 : dimensions.width / 2,
      id: `division-${Date.now()}`,
    }
    setDivisions([...divisions, newDivision])
  }

  const handleDivisionMove = (id: string, position: number) => {
    setDivisions(divisions.map((div) => (div.id === id ? { ...div, position } : div)))
  }

  const handleDivisionRemove = (id: string) => {
    setDivisions(divisions.filter((div) => div.id !== id))
  }

  const handleCustomDividersChange = (
    dividers: Array<{
      id: string
      type: "horizontal" | "vertical"
      position: number
      compartmentId: string
    }>,
  ) => {
    console.log("🎨 CorpusTab: Custom dividers changed:", dividers)
    onCustomDividersChange?.(dividers)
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
        <CardContent className="space-y-4">
          <div>
            <Label className="text-sm font-medium mb-2 block">Base Type</Label>
            <Select value={baseConfig.type} onValueChange={handleBaseTypeChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="standard">Standard (No Base)</SelectItem>
                <SelectItem value="legs">Legs</SelectItem>
                <SelectItem value="plinth">Plinth Base</SelectItem>
                <SelectItem value="floating">Floating Mount</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {baseConfig.type !== "standard" && (
            <>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-sm font-medium">Base Height</Label>
                  <Badge variant="secondary">{baseConfig.height}cm</Badge>
                </div>
                <Slider
                  value={[baseConfig.height]}
                  onValueChange={(value) => handleBaseHeightChange(value[0])}
                  min={0}
                  max={30}
                  step={1}
                  className="w-full"
                />
              </div>

              {baseConfig.type === "legs" && (
                <>
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Leg Style</Label>
                    <Select value={baseConfig.legStyle} onValueChange={handleLegStyleChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="round">Round</SelectItem>
                        <SelectItem value="square">Square</SelectItem>
                        <SelectItem value="tapered">Tapered</SelectItem>
                        <SelectItem value="hairpin">Hairpin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-sm font-medium mb-2 block">Leg Color</Label>
                    <div className="grid grid-cols-4 gap-2">
                      {["#222222", "#8B4513", "#C0C0C0", "#FFD700"].map((color) => (
                        <button
                          key={color}
                          className={`w-full h-8 rounded border-2 ${
                            baseConfig.legColor === color ? "border-blue-500" : "border-gray-300"
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => handleLegColorChange(color)}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Adjustable Feet</Label>
                    <Switch checked={baseConfig.hasAdjustableFeet} onCheckedChange={handleAdjustableFeetChange} />
                  </div>
                </>
              )}
            </>
          )}

          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Mounting Strip</Label>
              <p className="text-xs text-gray-500">Add top mounting strip for wall attachment</p>
            </div>
            <Switch checked={hasMountingStrip} onCheckedChange={onMountingStripChange} />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
