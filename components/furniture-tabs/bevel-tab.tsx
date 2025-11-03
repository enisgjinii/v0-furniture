"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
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

  const IsometricVisualization = () => {
    const [dragging, setDragging] = useState<"height" | "width" | "depth" | null>(null)
    const svgRef = useRef<SVGSVGElement>(null)
    const startPosRef = useRef({ x: 0, y: 0, value: 0 })

    // Scale factors for visualization
    const scale = 2.0
    const baseX = 200
    const baseY = 200

    // Calculate isometric coordinates
    const widthScale = config.width / 300
    const heightScale = config.height / 200
    const depthScale = config.depth / 60

    const w = 120 * widthScale * scale
    const h = 100 * heightScale * scale
    const d = 60 * depthScale * scale

    // Isometric projection angles (30 degrees)
    const isoX = (x: number, y: number) => baseX + x * 0.866 - y * 0.866
    const isoY = (x: number, y: number, z: number) => baseY - x * 0.5 - y * 0.5 - z

    // Define the 8 corners of the box
    const corners = {
      frontBottomLeft: { x: isoX(0, 0), y: isoY(0, 0, 0) },
      frontBottomRight: { x: isoX(w, 0), y: isoY(w, 0, 0) },
      frontTopLeft: { x: isoX(0, 0), y: isoY(0, 0, h) },
      frontTopRight: { x: isoX(w, 0), y: isoY(w, 0, h) },
      backBottomLeft: { x: isoX(0, d), y: isoY(0, d, 0) },
      backBottomRight: { x: isoX(w, d), y: isoY(w, d, 0) },
      backTopLeft: { x: isoX(0, d), y: isoY(0, d, h) },
      backTopRight: { x: isoX(w, d), y: isoY(w, d, h) },
    }

    const heightArrowOffset = 60
    const heightArrow = {
      x1: corners.frontBottomLeft.x - heightArrowOffset,
      y1: corners.frontBottomLeft.y,
      x2: corners.frontTopLeft.x - heightArrowOffset,
      y2: corners.frontTopLeft.y,
      knobX: corners.frontTopLeft.x - heightArrowOffset, // Knob at top endpoint
      knobY: corners.frontTopLeft.y,
    }

    const widthArrowOffset = 50
    const widthArrow = {
      x1: corners.frontBottomLeft.x,
      y1: corners.frontBottomLeft.y + widthArrowOffset,
      x2: corners.frontBottomRight.x,
      y2: corners.frontBottomRight.y + widthArrowOffset,
      knobX: corners.frontBottomLeft.x, // Knob at left endpoint
      knobY: corners.frontBottomLeft.y + widthArrowOffset,
    }

    const depthArrowOffset = 50
    const depthArrow = {
      x1: corners.frontBottomRight.x + depthArrowOffset * 0.866,
      y1: corners.frontBottomRight.y + depthArrowOffset * 0.5,
      x2: corners.backBottomRight.x + depthArrowOffset * 0.866,
      y2: corners.backBottomRight.y + depthArrowOffset * 0.5,
      knobX: corners.backBottomRight.x + depthArrowOffset * 0.866, // Knob at back endpoint
      knobY: corners.backBottomRight.y + depthArrowOffset * 0.5,
    }

    const handleMouseDown = (dimension: "height" | "width" | "depth", e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setDragging(dimension)
      startPosRef.current = {
        x: e.clientX,
        y: e.clientY,
        value: config[dimension],
      }
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (!dragging || !svgRef.current) return

      const deltaX = e.clientX - startPosRef.current.x
      const deltaY = e.clientY - startPosRef.current.y

      let newValue = startPosRef.current.value

      if (dragging === "height") {
        // Vertical drag - negative deltaY increases height
        newValue = startPosRef.current.value - deltaY * 0.5
      } else if (dragging === "width") {
        // Horizontal drag along isometric width angle
        newValue = startPosRef.current.value + deltaX * 0.5
      } else if (dragging === "depth") {
        // Diagonal drag along isometric depth angle
        newValue = startPosRef.current.value + (deltaX - deltaY) * 0.3
      }

      updateField(dragging, Math.round(newValue))
    }

    const handleMouseUp = () => {
      setDragging(null)
    }

    useEffect(() => {
      if (dragging) {
        window.addEventListener("mousemove", handleMouseMove)
        window.addEventListener("mouseup", handleMouseUp)
        return () => {
          window.removeEventListener("mousemove", handleMouseMove)
          window.removeEventListener("mouseup", handleMouseUp)
        }
      }
    }, [dragging, config])

    return (
      <div className="relative bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-8 border">
        <svg ref={svgRef} viewBox="0 0 400 400" className="w-full h-auto">
          <defs>
            <linearGradient id="frontGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f9fafb" />
              <stop offset="100%" stopColor="#e5e7eb" />
            </linearGradient>
            <linearGradient id="rightGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#d1d5db" />
              <stop offset="100%" stopColor="#9ca3af" />
            </linearGradient>
            <linearGradient id="topGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f3f4f6" />
              <stop offset="100%" stopColor="#d1d5db" />
            </linearGradient>
          </defs>

          {/* Back edges (dashed) */}
          <line
            x1={corners.backBottomLeft.x}
            y1={corners.backBottomLeft.y}
            x2={corners.backTopLeft.x}
            y2={corners.backTopLeft.y}
            stroke="#9ca3af"
            strokeWidth="1"
            strokeDasharray="4 2"
            opacity="0.5"
          />
          <line
            x1={corners.backBottomLeft.x}
            y1={corners.backBottomLeft.y}
            x2={corners.backBottomRight.x}
            y2={corners.backBottomRight.y}
            stroke="#9ca3af"
            strokeWidth="1"
            strokeDasharray="4 2"
            opacity="0.5"
          />
          <line
            x1={corners.backTopLeft.x}
            y1={corners.backTopLeft.y}
            x2={corners.backTopRight.x}
            y2={corners.backTopRight.y}
            stroke="#9ca3af"
            strokeWidth="1"
            strokeDasharray="4 2"
            opacity="0.5"
          />

          {/* Top face */}
          <path
            d={`M ${corners.frontTopLeft.x} ${corners.frontTopLeft.y} 
                L ${corners.frontTopRight.x} ${corners.frontTopRight.y} 
                L ${corners.backTopRight.x} ${corners.backTopRight.y} 
                L ${corners.backTopLeft.x} ${corners.backTopLeft.y} Z`}
            fill="url(#topGradient)"
            stroke="#6b7280"
            strokeWidth="1.5"
          />

          {/* Right face */}
          <path
            d={`M ${corners.frontBottomRight.x} ${corners.frontBottomRight.y} 
                L ${corners.backBottomRight.x} ${corners.backBottomRight.y} 
                L ${corners.backTopRight.x} ${corners.backTopRight.y} 
                L ${corners.frontTopRight.x} ${corners.frontTopRight.y} Z`}
            fill="url(#rightGradient)"
            stroke="#6b7280"
            strokeWidth="1.5"
          />

          {/* Front face */}
          <path
            d={`M ${corners.frontBottomLeft.x} ${corners.frontBottomLeft.y} 
                L ${corners.frontBottomRight.x} ${corners.frontBottomRight.y} 
                L ${corners.frontTopRight.x} ${corners.frontTopRight.y} 
                L ${corners.frontTopLeft.x} ${corners.frontTopLeft.y} Z`}
            fill="url(#frontGradient)"
            stroke="#374151"
            strokeWidth="2"
          />

          {/* Left edge shadow */}
          <line
            x1={corners.frontBottomLeft.x}
            y1={corners.frontBottomLeft.y}
            x2={corners.frontTopLeft.x}
            y2={corners.frontTopLeft.y}
            stroke="#1f2937"
            strokeWidth="2.5"
            opacity="0.3"
          />

          <g className="transition-opacity hover:opacity-80">
            <line
              x1={heightArrow.x1}
              y1={heightArrow.y1}
              x2={heightArrow.x2}
              y2={heightArrow.y2}
              stroke="#f97316"
              strokeWidth="4"
            />
            <circle
              cx={heightArrow.knobX}
              cy={heightArrow.knobY}
              r="8"
              fill="#f97316"
              stroke="white"
              strokeWidth="2"
              onMouseDown={(e) => handleMouseDown("height", e)}
              style={{ cursor: dragging === "height" ? "grabbing" : "grab" }}
              className="transition-transform hover:scale-110"
            />
          </g>

          <g className="transition-opacity hover:opacity-80">
            <line
              x1={widthArrow.x1}
              y1={widthArrow.y1}
              x2={widthArrow.x2}
              y2={widthArrow.y2}
              stroke="#f97316"
              strokeWidth="4"
            />
            <circle
              cx={widthArrow.knobX}
              cy={widthArrow.knobY}
              r="8"
              fill="#f97316"
              stroke="white"
              strokeWidth="2"
              onMouseDown={(e) => handleMouseDown("width", e)}
              style={{ cursor: dragging === "width" ? "grabbing" : "grab" }}
              className="transition-transform hover:scale-110"
            />
          </g>

          <g className="transition-opacity hover:opacity-80">
            <line
              x1={depthArrow.x1}
              y1={depthArrow.y1}
              x2={depthArrow.x2}
              y2={depthArrow.y2}
              stroke="#f97316"
              strokeWidth="4"
            />
            <circle
              cx={depthArrow.knobX}
              cy={depthArrow.knobY}
              r="8"
              fill="#f97316"
              stroke="white"
              strokeWidth="2"
              onMouseDown={(e) => handleMouseDown("depth", e)}
              style={{ cursor: dragging === "depth" ? "grabbing" : "grab" }}
              className="transition-transform hover:scale-110"
            />
          </g>

          {/* Height input */}
          <foreignObject
            x={corners.frontBottomLeft.x - 140}
            y={(corners.frontBottomLeft.y + corners.frontTopLeft.y) / 2 - 20}
            width="70"
            height="40"
          >
            <div className="flex items-center gap-1 bg-white rounded border border-gray-300 px-2 py-1 shadow-sm">
              <input
                type="number"
                value={config.height}
                onChange={(e) => updateField("height", Number(e.target.value) || 0)}
                className="w-12 text-sm font-medium text-center border-none outline-none"
                min={constraints.height.min}
                max={constraints.height.max}
              />
              <span className="text-xs text-gray-500">cm</span>
            </div>
          </foreignObject>

          {/* Width input */}
          <foreignObject
            x={(corners.frontBottomLeft.x + corners.frontBottomRight.x) / 2 - 35}
            y={corners.frontBottomLeft.y + 60}
            width="70"
            height="40"
          >
            <div className="flex items-center gap-1 bg-white rounded border border-gray-300 px-2 py-1 shadow-sm">
              <input
                type="number"
                value={config.width}
                onChange={(e) => updateField("width", Number(e.target.value) || 0)}
                className="w-12 text-sm font-medium text-center border-none outline-none"
                min={constraints.width.min}
                max={constraints.width.max}
              />
              <span className="text-xs text-gray-500">cm</span>
            </div>
          </foreignObject>

          {/* Depth input */}
          <foreignObject
            x={corners.backBottomRight.x + 60}
            y={(corners.frontBottomRight.y + corners.backBottomRight.y) / 2 - 20}
            width="70"
            height="40"
          >
            <div className="flex items-center gap-1 bg-white rounded border border-gray-300 px-2 py-1 shadow-sm">
              <input
                type="number"
                value={config.depth}
                onChange={(e) => updateField("depth", Number(e.target.value) || 0)}
                className="w-12 text-sm font-medium text-center border-none outline-none"
                min={constraints.depth.min}
                max={constraints.depth.max}
              />
              <span className="text-xs text-gray-500">cm</span>
            </div>
          </foreignObject>
        </svg>
      </div>
    )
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
          <CardTitle className="text-lg">Size</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Enter the dimensions</Label>
            <IsometricVisualization />
          </div>

          <Separator />

          {/* Bevel Type Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Bevel</Label>
            <BevelTypeSelector />
          </div>

          {/* Visual Representation */}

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
