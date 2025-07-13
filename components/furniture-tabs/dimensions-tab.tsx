"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Ruler, Package, Calculator } from "lucide-react"
import { FURNITURE_TYPES } from "@/constants/furniture-constants"

interface DimensionsTabProps {
  dimensions: {
    width: number
    height: number
    depth: number
  }
  onDimensionsChange: (dimensions: { width: number; height: number; depth: number }) => void
  furnitureType: string
}

export function DimensionsTab({ dimensions, onDimensionsChange, furnitureType }: DimensionsTabProps) {
  const [localDimensions, setLocalDimensions] = useState(dimensions)

  // Get furniture type constraints with safe fallbacks
  const furnitureConfig = FURNITURE_TYPES[furnitureType as keyof typeof FURNITURE_TYPES] || FURNITURE_TYPES.closet
  const constraints = furnitureConfig.constraints || {
    width: { min: 30, max: 300 },
    height: { min: 50, max: 300 },
    depth: { min: 20, max: 80 },
  }

  useEffect(() => {
    setLocalDimensions(dimensions)
  }, [dimensions])

  const handleDimensionChange = (dimension: "width" | "height" | "depth", value: number) => {
    const newDimensions = { ...localDimensions, [dimension]: value }
    setLocalDimensions(newDimensions)
    onDimensionsChange(newDimensions)
  }

  const handleSliderChange = (dimension: "width" | "height" | "depth", values: number[]) => {
    handleDimensionChange(dimension, values[0])
  }

  const handleInputChange = (dimension: "width" | "height" | "depth", value: string) => {
    const numValue = Number.parseInt(value) || 0
    const constraint = constraints[dimension]
    const clampedValue = Math.max(constraint.min, Math.min(constraint.max, numValue))
    handleDimensionChange(dimension, clampedValue)
  }

  // Calculate volume and surface area
  const volume = (localDimensions.width * localDimensions.height * localDimensions.depth) / 1000000 // m³
  const surfaceArea =
    (2 *
      (localDimensions.width * localDimensions.height +
        localDimensions.width * localDimensions.depth +
        localDimensions.height * localDimensions.depth)) /
    10000 // m²

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Ruler className="w-5 h-5" />
            Furniture Dimensions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Width */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Width</Label>
              <Badge variant="secondary">{localDimensions.width} cm</Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Slider
                  value={[localDimensions.width]}
                  onValueChange={(values) => handleSliderChange("width", values)}
                  min={constraints.width.min}
                  max={constraints.width.max}
                  step={1}
                  className="w-full"
                />
              </div>
              <Input
                type="number"
                value={localDimensions.width}
                onChange={(e) => handleInputChange("width", e.target.value)}
                className="w-20"
                min={constraints.width.min}
                max={constraints.width.max}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>{constraints.width.min} cm</span>
              <span>{constraints.width.max} cm</span>
            </div>
          </div>

          <Separator />

          {/* Height */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Height</Label>
              <Badge variant="secondary">{localDimensions.height} cm</Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Slider
                  value={[localDimensions.height]}
                  onValueChange={(values) => handleSliderChange("height", values)}
                  min={constraints.height.min}
                  max={constraints.height.max}
                  step={1}
                  className="w-full"
                />
              </div>
              <Input
                type="number"
                value={localDimensions.height}
                onChange={(e) => handleInputChange("height", e.target.value)}
                className="w-20"
                min={constraints.height.min}
                max={constraints.height.max}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>{constraints.height.min} cm</span>
              <span>{constraints.height.max} cm</span>
            </div>
          </div>

          <Separator />

          {/* Depth */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Depth</Label>
              <Badge variant="secondary">{localDimensions.depth} cm</Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Slider
                  value={[localDimensions.depth]}
                  onValueChange={(values) => handleSliderChange("depth", values)}
                  min={constraints.depth.min}
                  max={constraints.depth.max}
                  step={1}
                  className="w-full"
                />
              </div>
              <Input
                type="number"
                value={localDimensions.depth}
                onChange={(e) => handleInputChange("depth", e.target.value)}
                className="w-20"
                min={constraints.depth.min}
                max={constraints.depth.max}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>{constraints.depth.min} cm</span>
              <span>{constraints.depth.max} cm</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Calculations */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            Calculations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{volume.toFixed(2)}</div>
              <div className="text-sm text-blue-800">Volume (m³)</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{surfaceArea.toFixed(2)}</div>
              <div className="text-sm text-green-800">Surface (m²)</div>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Aspect Ratio (W:H):</span>
              <span className="font-medium">{(localDimensions.width / localDimensions.height).toFixed(2)}:1</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Footprint:</span>
              <span className="font-medium">
                {localDimensions.width} × {localDimensions.depth} cm
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Material Thickness:</span>
              <span className="font-medium">18mm (Standard)</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Furniture Type Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="w-5 h-5" />
            {furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1)} Specifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Type:</span>
              <div className="font-medium capitalize">{furnitureType}</div>
            </div>
            <div>
              <span className="text-gray-600">Category:</span>
              <div className="font-medium">Storage Furniture</div>
            </div>
            <div>
              <span className="text-gray-600">Min Width:</span>
              <div className="font-medium">{constraints.width.min} cm</div>
            </div>
            <div>
              <span className="text-gray-600">Max Width:</span>
              <div className="font-medium">{constraints.width.max} cm</div>
            </div>
            <div>
              <span className="text-gray-600">Min Height:</span>
              <div className="font-medium">{constraints.height.min} cm</div>
            </div>
            <div>
              <span className="text-gray-600">Max Height:</span>
              <div className="font-medium">{constraints.height.max} cm</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
