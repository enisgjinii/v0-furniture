"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Ruler } from "lucide-react"
import { cn } from "@/lib/utils"
import { BEVEL_TYPES, FURNITURE_TYPES } from "@/constants/furniture-constants"
import type { BevelConfig } from "@/types/furniture-types"

interface BevelTabProps {
  bevelConfig: BevelConfig
  onBevelChange: (config: BevelConfig) => void
  furnitureType?: string
}

export function BevelTab({ bevelConfig, onBevelChange, furnitureType = "closet" }: BevelTabProps) {
  const [config, setConfig] = useState<BevelConfig>({
    bevel: "without",
    width: 300,
    height: 200,
    depth: 60,
    ...bevelConfig,
  })

  const furnitureConfig = FURNITURE_TYPES[furnitureType as keyof typeof FURNITURE_TYPES] || FURNITURE_TYPES.closet
  const constraints = furnitureConfig.constraints || {
    width: { min: 30, max: 300 },
    height: { min: 50, max: 300 },
    depth: { min: 20, max: 80 },
  }

  useEffect(() => {
    console.log("BevelTab: config changed, calling onBevelChange with:", config)
    onBevelChange(config)
  }, [config])

  const handleBevelTypeChange = (bevel: "without" | "left" | "right" | "back") => {
    const newConfig: BevelConfig = {
      ...config,
      bevel,
      // Clear conditional fields when changing bevel type
      leftSideHeight: undefined,
      rightSideHeight: undefined,
      topHeight: undefined,
      backDepthUpper: undefined,
      backHeight: undefined,
    }

    // Set default values for conditional fields based on bevel type
    if (bevel === "left") {
      newConfig.leftSideHeight = 120
      newConfig.topHeight = 200
    } else if (bevel === "right") {
      newConfig.rightSideHeight = 120
      newConfig.topHeight = 200
    } else if (bevel === "back") {
      newConfig.backDepthUpper = 34
      newConfig.backHeight = 120
    }

    setConfig(newConfig)
  }

  const updateField = (field: keyof BevelConfig, value: number) => {
    let clampedValue = value
    if (field === "width") {
      clampedValue = Math.max(constraints.width.min, Math.min(constraints.width.max, value))
    } else if (field === "height") {
      clampedValue = Math.max(constraints.height.min, Math.min(constraints.height.max, value))
    } else if (field === "depth") {
      clampedValue = Math.max(constraints.depth.min, Math.min(constraints.depth.max, value))
    }

    setConfig((prev) => ({ ...prev, [field]: clampedValue }))
  }

  const handleSliderChange = (dimension: "width" | "height" | "depth", values: number[]) => {
    updateField(dimension, values[0])
  }

  const BevelTypeSelector = () => (
    <div className="grid grid-cols-4 gap-2 p-1 bg-gray-100 rounded-lg">
      {BEVEL_TYPES.map((bevel) => (
        <button
          key={bevel.id}
          type="button"
          className={cn(
            "px-3 py-2 text-sm font-medium rounded-md transition-colors",
            config.bevel === bevel.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900",
          )}
          onClick={() => handleBevelTypeChange(bevel.id as "without" | "left" | "right" | "back")}
        >
          {bevel.name}
        </button>
      ))}
    </div>
  )

  const BevelVisualization = () => {
    const selectedBevel = BEVEL_TYPES.find((b) => b.id === config.bevel)
    if (!selectedBevel) return null

    return (
      <div className="border rounded-lg p-4 bg-gray-50">
        <div className="flex items-center justify-center h-32">
          <BevelSVG type={config.bevel} />
        </div>
        <div className="text-center mt-2">
          <p className="text-sm font-medium">{selectedBevel.name}</p>
          <p className="text-xs text-gray-500">{selectedBevel.description}</p>
        </div>
      </div>
    )
  }

  const BevelSVG = ({ type }: { type: string }) => {
    const baseProps = {
      viewBox: "0 0 400 300",
      className: "w-full h-24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
    }

    switch (type) {
      case "without":
        return (
          <svg {...baseProps}>
            <rect x="100" y="75" width="200" height="150" fill="#f3f4f6" stroke="#374151" />
            <text x="200" y="60" textAnchor="middle" fontSize="12" fill="#6b7280">
              {config.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {config.height} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        )

      case "left":
        return (
          <svg {...baseProps}>
            <path d="M 100 75 L 300 75 L 300 225 L 100 225 L 140 185 L 140 115 Z" fill="#f3f4f6" stroke="#374151" />
            <text x="200" y="60" textAnchor="middle" fontSize="12" fill="#6b7280">
              {config.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {config.height} cm
            </text>
            <text x="125" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 125 150)">
              {config.leftSideHeight || 120} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        )

      case "right":
        return (
          <svg {...baseProps}>
            <path d="M 100 75 L 300 75 L 260 115 L 260 185 L 300 225 L 100 225 Z" fill="#f3f4f6" stroke="#374151" />
            <text x="200" y="60" textAnchor="middle" fontSize="12" fill="#6b7280">
              {config.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {config.height} cm
            </text>
            <text x="275" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 275 150)">
              {config.rightSideHeight || 120} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        )

      case "back":
        return (
          <svg {...baseProps}>
            <path
              d="M 100 75 L 300 75 L 300 225 L 100 225 L 100 195 L 120 175 L 120 95 L 100 75"
              fill="#f3f4f6"
              stroke="#374151"
            />
            <text x="200" y="60" textAnchor="middle" fontSize="12" fill="#6b7280">
              {config.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {config.height} cm
            </text>
            <text x="110" y="135" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 110 135)">
              {config.backHeight || 120} cm
            </text>
            <text x="110" y="90" textAnchor="middle" fontSize="12" fill="#6b7280">
              {config.backDepthUpper || 34} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {config.depth} cm
            </text>
          </svg>
        )

      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Size Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Bevel Type Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Bevel</Label>
            <BevelTypeSelector />
          </div>

          {/* Visual Representation */}
          <BevelVisualization />

          <Separator />

          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Ruler className="w-5 h-5" />
              <h4 className="text-lg font-medium">Furniture Dimensions</h4>
            </div>

            {/* Width with slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Width</Label>
                <Badge variant="secondary">{config.width} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[config.width]}
                    onValueChange={(values) => handleSliderChange("width", values)}
                    min={constraints.width.min}
                    max={constraints.width.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={config.width}
                  onChange={(e) => updateField("width", Number(e.target.value) || 0)}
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

            {/* Height with slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Height</Label>
                <Badge variant="secondary">{config.height} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[config.height]}
                    onValueChange={(values) => handleSliderChange("height", values)}
                    min={constraints.height.min}
                    max={constraints.height.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={config.height}
                  onChange={(e) => updateField("height", Number(e.target.value) || 0)}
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

            {/* Depth with slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Depth</Label>
                <Badge variant="secondary">{config.depth} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[config.depth]}
                    onValueChange={(values) => handleSliderChange("depth", values)}
                    min={constraints.depth.min}
                    max={constraints.depth.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={config.depth}
                  onChange={(e) => updateField("depth", Number(e.target.value) || 0)}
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
          </div>

          {/* Conditional Fields Based on Bevel Type */}
          {config.bevel === "left" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Left side height (cm)</Label>
                  <Input
                    type="number"
                    value={config.leftSideHeight || 0}
                    onChange={(e) => updateField("leftSideHeight", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Top height (cm)</Label>
                  <Input
                    type="number"
                    value={config.topHeight || 0}
                    onChange={(e) => updateField("topHeight", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}

          {config.bevel === "right" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Right side height (cm)</Label>
                  <Input
                    type="number"
                    value={config.rightSideHeight || 0}
                    onChange={(e) => updateField("rightSideHeight", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Top height (cm)</Label>
                  <Input
                    type="number"
                    value={config.topHeight || 0}
                    onChange={(e) => updateField("topHeight", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}

          {config.bevel === "back" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Back depth (upper) (cm)</Label>
                  <Input
                    type="number"
                    value={config.backDepthUpper || 0}
                    onChange={(e) => updateField("backDepthUpper", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Back height (cm)</Label>
                  <Input
                    type="number"
                    value={config.backHeight || 0}
                    onChange={(e) => updateField("backHeight", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
