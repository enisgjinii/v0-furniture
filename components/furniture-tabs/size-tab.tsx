"use client"

import { useState, useEffect, useRef } from "react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { RotateCcw, Ruler } from "lucide-react"
import { cn } from "@/lib/utils"
import { FURNITURE_TYPES, BEVEL_TYPES } from "@/constants/furniture-constants"
import { useFurnitureStore } from "@/store/furniture-store"
import type { BevelConfig, RoomFurnitureItem } from "@/types/furniture-types"
import { Furniture2DStandardLayout } from "@/components/furniture-2d-base"

interface SizeTabProps {
  furnitureId?: string
}

export function SizeTab({ furnitureId }: SizeTabProps) {
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const updateFurnitureDimensions = useFurnitureStore((state) => state.updateFurnitureDimensions)
  const updateFurnitureBevel = useFurnitureStore((state) => state.updateFurnitureBevel)
  const addFurniture = useFurnitureStore((state) => state.addFurniture)

  const activeFurnitureId = furnitureId || selectedFurnitureId
  const selectedFurniture = roomFurniture.find((f) => f.id === activeFurnitureId)

  const [bevelConfig, setBevelConfig] = useState<BevelConfig>({
    bevel: "without",
    width: 80,
    height: 200,
    depth: 60,
  })

  const furnitureConfig = selectedFurniture
    ? FURNITURE_TYPES[selectedFurniture.type as keyof typeof FURNITURE_TYPES] || FURNITURE_TYPES.closet
    : FURNITURE_TYPES.closet
  const constraints = furnitureConfig.constraints || {
    width: { min: 30, max: 300 },
    height: { min: 50, max: 300 },
    depth: { min: 20, max: 80 },
  }

  useEffect(() => {
    if (selectedFurniture) {
      setBevelConfig({
        bevel: selectedFurniture.bevelConfig?.bevel || "without",
        width: selectedFurniture.dimensions.width,
        height: selectedFurniture.dimensions.height,
        depth: selectedFurniture.dimensions.depth,
        ...selectedFurniture.bevelConfig,
      })
    } else {
      setBevelConfig({
        bevel: "without",
        width: 80,
        height: 200,
        depth: 60,
      })
    }
  }, [selectedFurniture])

  const createFurnitureIfNeeded = () => {
    if (!selectedFurniture && !activeFurnitureId) {
      const newFurniture: RoomFurnitureItem = {
        id: `furniture-${Date.now()}`,
        type: "closet",
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        dimensions: {
          width: bevelConfig.width,
          height: bevelConfig.height,
          depth: bevelConfig.depth,
        },
        configuration: {},
        bevelConfig: bevelConfig,
      }
      addFurniture(newFurniture)
      return newFurniture.id
    }
    return activeFurnitureId
  }

  const handleBevelTypeChange = (bevel: "without" | "left" | "right" | "back") => {
    const newConfig: BevelConfig = {
      ...bevelConfig,
      bevel,
      leftSideHeight: undefined,
      rightSideHeight: undefined,
      topHeight: undefined,
      backDepthUpper: undefined,
      backHeight: undefined,
    }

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

    setBevelConfig(newConfig)

    const furnitureId = createFurnitureIfNeeded()
    if (furnitureId) {
      updateFurnitureDimensions(furnitureId, {
        width: newConfig.width,
        height: newConfig.height,
        depth: newConfig.depth,
      })
      updateFurnitureBevel(furnitureId, newConfig)
    }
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

    const newConfig = { ...bevelConfig, [field]: clampedValue }
    setBevelConfig(newConfig)

    const furnitureId = createFurnitureIfNeeded()
    if (furnitureId && (field === "width" || field === "height" || field === "depth")) {
      updateFurnitureDimensions(furnitureId, {
        width: field === "width" ? clampedValue : newConfig.width,
        height: field === "height" ? clampedValue : newConfig.height,
        depth: field === "depth" ? clampedValue : newConfig.depth,
      })
      updateFurnitureBevel(furnitureId, newConfig)
    } else if (furnitureId) {
      updateFurnitureBevel(furnitureId, newConfig)
    }
  }

  const handleSliderChange = (dimension: "width" | "height" | "depth", values: number[]) => {
    updateField(dimension, values[0])
  }

  const resetToDefaults = () => {
    const defaultConfig: BevelConfig = {
      bevel: "without",
      width: 80,
      height: 200,
      depth: 60,
    }

    setBevelConfig(defaultConfig)

    const furnitureId = createFurnitureIfNeeded()
    if (furnitureId) {
      updateFurnitureDimensions(furnitureId, {
        width: defaultConfig.width,
        height: defaultConfig.height,
        depth: defaultConfig.depth,
      })
      updateFurnitureBevel(furnitureId, defaultConfig)
    }
  }

  const IsometricDimensionView = () => {
    const [dragging, setDragging] = useState<'height' | 'width' | 'depth' | null>(null)
    const svgRef = useRef<SVGSVGElement>(null)
    
    // Calculate scale for the wardrobe to fit nicely in the view
    const maxDimension = Math.max(bevelConfig.width, bevelConfig.height, bevelConfig.depth)
    const scale = 200 / maxDimension

    // Isometric projection constants
    const isoWidth = bevelConfig.width * scale
    const isoHeight = bevelConfig.height * scale
    const isoDepth = bevelConfig.depth * scale

    // Isometric angles (30 degrees for depth)
    const depthOffsetX = isoDepth * Math.cos(Math.PI / 6) // cos(30°)
    const depthOffsetY = isoDepth * Math.sin(Math.PI / 6) // sin(30°)

    // Calculate positions for the isometric box
    const startX = 150
    const startY = 300

    // Front face corners
    const frontBottomLeft = { x: startX, y: startY }
    const frontBottomRight = { x: startX + isoWidth, y: startY }
    const frontTopLeft = { x: startX, y: startY - isoHeight }
    const frontTopRight = { x: startX + isoWidth, y: startY - isoHeight }

    // Back face corners (offset by depth)
    const backBottomLeft = { x: startX + depthOffsetX, y: startY - depthOffsetY }
    const backBottomRight = { x: startX + isoWidth + depthOffsetX, y: startY - depthOffsetY }
    const backTopLeft = { x: startX + depthOffsetX, y: startY - isoHeight - depthOffsetY }
    const backTopRight = { x: startX + isoWidth + depthOffsetX, y: startY - isoHeight - depthOffsetY }

    // Handle mouse/touch drag events
    const handleDragStart = (dimension: 'height' | 'width' | 'depth') => {
      setDragging(dimension)
    }

    const handleDragMove = (e: React.MouseEvent<SVGSVGElement>) => {
      if (!dragging || !svgRef.current) return

      const svg = svgRef.current
      const rect = svg.getBoundingClientRect()
      const point = svg.createSVGPoint()
      point.x = e.clientX
      point.y = e.clientY
      const svgPoint = point.matrixTransform(svg.getScreenCTM()?.inverse())

      if (dragging === 'height') {
        // Calculate new height based on vertical position
        const newHeight = Math.max(
          constraints.height.min,
          Math.min(constraints.height.max, (startY - svgPoint.y) / scale)
        )
        updateField('height', Math.round(newHeight))
      } else if (dragging === 'width') {
        // Calculate new width based on horizontal position
        const newWidth = Math.max(
          constraints.width.min,
          Math.min(constraints.width.max, (svgPoint.x - startX) / scale)
        )
        updateField('width', Math.round(newWidth))
      } else if (dragging === 'depth') {
        // Calculate new depth based on diagonal distance
        const dx = svgPoint.x - frontBottomRight.x
        const dy = frontBottomRight.y - svgPoint.y
        const newDepth = Math.max(
          constraints.depth.min,
          Math.min(
            constraints.depth.max,
            Math.sqrt(dx * dx + dy * dy) / scale / Math.cos(Math.PI / 6)
          )
        )
        updateField('depth', Math.round(newDepth))
      }
    }

    const handleDragEnd = () => {
      setDragging(null)
    }

    return (
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Enter the dimensions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative w-full" style={{ height: "400px" }}>
            <svg 
              ref={svgRef}
              width="100%" 
              height="100%" 
              viewBox="0 0 600 400" 
              className="overflow-visible"
              onMouseMove={handleDragMove}
              onMouseUp={handleDragEnd}
              onMouseLeave={handleDragEnd}
              style={{ cursor: dragging ? 'grabbing' : 'default' }}
            >
              {/* Wardrobe isometric box */}
              {/* Left face (darker) */}
              <path
                d={`M ${frontBottomLeft.x} ${frontBottomLeft.y} 
                    L ${backBottomLeft.x} ${backBottomLeft.y} 
                    L ${backTopLeft.x} ${backTopLeft.y} 
                    L ${frontTopLeft.x} ${frontTopLeft.y} Z`}
                fill="#d1d5db"
                stroke="#6b7280"
                strokeWidth="2"
              />

              {/* Top face (lightest) */}
              <path
                d={`M ${frontTopLeft.x} ${frontTopLeft.y} 
                    L ${backTopLeft.x} ${backTopLeft.y} 
                    L ${backTopRight.x} ${backTopRight.y} 
                    L ${frontTopRight.x} ${frontTopRight.y} Z`}
                fill="#e5e7eb"
                stroke="#6b7280"
                strokeWidth="2"
              />

              {/* Front face (medium) */}
              <path
                d={`M ${frontBottomLeft.x} ${frontBottomLeft.y} 
                    L ${frontBottomRight.x} ${frontBottomRight.y} 
                    L ${frontTopRight.x} ${frontTopRight.y} 
                    L ${frontTopLeft.x} ${frontTopLeft.y} Z`}
                fill="#f3f4f6"
                stroke="#6b7280"
                strokeWidth="2"
              />

              {/* Height arrow and input (left side) */}
              <defs>
                <marker id="arrowhead-up" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
                  <polygon points="0 0, 10 5, 0 10" fill="#ef4444" />
                </marker>
              </defs>

              {/* Height arrow */}
              <line
                x1={startX - 40}
                y1={startY}
                x2={startX - 40}
                y2={startY - isoHeight}
                stroke="#ef4444"
                strokeWidth="2"
                strokeDasharray="5,5"
              />
              
              {/* Height dots at endpoints */}
              <circle 
                cx={startX - 40} 
                cy={startY} 
                r="8" 
                fill="#ef4444" 
                stroke="#fff"
                strokeWidth="2"
                style={{ cursor: 'grab' }}
                className="transition-all hover:r-10"
              />
              <circle 
                cx={startX - 40} 
                cy={startY - isoHeight} 
                r="8" 
                fill="#ef4444"
                stroke="#fff"
                strokeWidth="2"
                style={{ cursor: 'grab' }}
                className="transition-all hover:r-10"
                onMouseDown={() => handleDragStart('height')}
              />

              {/* Height input */}
              <foreignObject x={startX - 120} y={startY - isoHeight / 2 - 20} width="140" height="50">
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    value={bevelConfig.height}
                    onChange={(e) => updateField("height", Number(e.target.value) || 0)}
                    className="w-16 h-8 text-sm"
                    min={constraints.height.min}
                    max={constraints.height.max}
                  />
                  <span className="text-sm text-gray-600">cm</span>
                </div>
              </foreignObject>

              {/* Width arrow and input (bottom) */}
              <line
                x1={startX}
                y1={startY + 40}
                x2={startX + isoWidth}
                y2={startY + 40}
                stroke="#1e40af"
                strokeWidth="2"
                strokeDasharray="5,5"
              />
              
              {/* Width dots at endpoints */}
              <circle 
                cx={startX} 
                cy={startY + 40} 
                r="8" 
                fill="#1e40af"
                stroke="#fff"
                strokeWidth="2"
                style={{ cursor: 'grab' }}
                className="transition-all hover:r-10"
              />
              <circle 
                cx={startX + isoWidth} 
                cy={startY + 40} 
                r="8" 
                fill="#1e40af"
                stroke="#fff"
                strokeWidth="2"
                style={{ cursor: 'grab' }}
                className="transition-all hover:r-10"
                onMouseDown={() => handleDragStart('width')}
              />

              {/* Width input */}
              <foreignObject x={startX + isoWidth / 2 - 40} y={startY + 50} width="140" height="50">
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    value={bevelConfig.width}
                    onChange={(e) => updateField("width", Number(e.target.value) || 0)}
                    className="w-16 h-8 text-sm"
                    min={constraints.width.min}
                    max={constraints.width.max}
                  />
                  <span className="text-sm text-gray-600">cm</span>
                </div>
              </foreignObject>

              {/* Depth arrow and input (bottom right diagonal) */}
              <line
                x1={frontBottomRight.x}
                y1={frontBottomRight.y}
                x2={backBottomRight.x}
                y2={backBottomRight.y}
                stroke="#dc2626"
                strokeWidth="2"
                strokeDasharray="5,5"
              />
              
              {/* Depth dots at endpoints */}
              <circle 
                cx={frontBottomRight.x} 
                cy={frontBottomRight.y} 
                r="8" 
                fill="#dc2626"
                stroke="#fff"
                strokeWidth="2"
                style={{ cursor: 'grab' }}
                className="transition-all hover:r-10"
              />
              <circle 
                cx={backBottomRight.x} 
                cy={backBottomRight.y} 
                r="8" 
                fill="#dc2626"
                stroke="#fff"
                strokeWidth="2"
                style={{ cursor: 'grab' }}
                className="transition-all hover:r-10"
                onMouseDown={() => handleDragStart('depth')}
              />

              {/* Depth input */}
              <foreignObject
                x={frontBottomRight.x + depthOffsetX / 2 + 10}
                y={frontBottomRight.y - depthOffsetY / 2 + 10}
                width="140"
                height="50"
              >
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    value={bevelConfig.depth}
                    onChange={(e) => updateField("depth", Number(e.target.value) || 0)}
                    className="w-16 h-8 text-sm"
                    min={constraints.depth.min}
                    max={constraints.depth.max}
                  />
                  <span className="text-sm text-gray-600">cm</span>
                </div>
              </foreignObject>
            </svg>
          </div>
        </CardContent>
      </Card>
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
            bevelConfig.bevel === bevel.id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900",
          )}
          onClick={() => handleBevelTypeChange(bevel.id as "without" | "left" | "right" | "back")}
        >
          {bevel.name}
        </button>
      ))}
    </div>
  )

  const BevelVisualization = () => {
    const selectedBevel = BEVEL_TYPES.find((b) => b.id === bevelConfig.bevel)
    if (!selectedBevel) return null

    return (
      <div className="border rounded-lg p-4 bg-gray-50">
        <div className="flex items-center justify-center h-32">
          <BevelSVG type={bevelConfig.bevel} />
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
              {bevelConfig.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {bevelConfig.height} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {bevelConfig.depth} cm
            </text>
          </svg>
        )

      case "left":
        return (
          <svg {...baseProps}>
            <path d="M 100 75 L 300 75 L 300 225 L 100 225 L 140 185 L 140 115 Z" fill="#f3f4f6" stroke="#374151" />
            <text x="200" y="60" textAnchor="middle" fontSize="12" fill="#6b7280">
              {bevelConfig.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {bevelConfig.height} cm
            </text>
            <text x="125" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 125 150)">
              {bevelConfig.leftSideHeight || 120} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {bevelConfig.depth} cm
            </text>
          </svg>
        )

      case "right":
        return (
          <svg {...baseProps}>
            <path d="M 100 75 L 300 75 L 260 115 L 260 185 L 300 225 L 100 225 Z" fill="#f3f4f6" stroke="#374151" />
            <text x="200" y="60" textAnchor="middle" fontSize="12" fill="#6b7280">
              {bevelConfig.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {bevelConfig.height} cm
            </text>
            <text x="275" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 275 150)">
              {bevelConfig.rightSideHeight || 120} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {bevelConfig.depth} cm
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
              {bevelConfig.width} cm
            </text>
            <text x="85" y="150" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 85 150)">
              {bevelConfig.height} cm
            </text>
            <text x="110" y="135" textAnchor="middle" fontSize="12" fill="#6b7280" transform="rotate(-90 110 135)">
              {bevelConfig.backHeight || 120} cm
            </text>
            <text x="110" y="90" textAnchor="middle" fontSize="12" fill="#6b7280">
              {bevelConfig.backDepthUpper || 34} cm
            </text>
            <text x="320" y="100" fontSize="12" fill="#6b7280">
              {bevelConfig.depth} cm
            </text>
          </svg>
        )

      default:
        return null
    }
  }

  const Wardrobe2DVisualization = () => {
    return (
      <Furniture2DStandardLayout
        title="Wardrobe Preview"
        instructions="Adjust dimensions using sliders below • Preview updates in real-time"
        dimensions={{
          width: bevelConfig.width,
          height: bevelConfig.height,
          depth: bevelConfig.depth,
        }}
        stats={{
          horizontal: 0,
          vertical: 0,
          compartments: 1,
          baseType: "wardrobe",
        }}
        showStats={false}
        className="mb-6"
      >
        <div className="relative w-full h-full">
          {/* Main wardrobe body */}
          <div className="absolute inset-0 bg-gray-100 border border-gray-400">
            {/* Bevel visualization overlay */}
            {bevelConfig.bevel !== "without" && (
              <div className="absolute inset-0">
                {bevelConfig.bevel === "left" && (
                  <div
                    className="absolute left-0 top-0 bg-gray-200 border-r border-gray-400"
                    style={{
                      width: "25%",
                      height: `${((bevelConfig.leftSideHeight || 120) / bevelConfig.height) * 100}%`,
                    }}
                  />
                )}
                {bevelConfig.bevel === "right" && (
                  <div
                    className="absolute right-0 top-0 bg-gray-200 border-l border-gray-400"
                    style={{
                      width: "25%",
                      height: `${((bevelConfig.rightSideHeight || 120) / bevelConfig.height) * 100}%`,
                    }}
                  />
                )}
                {bevelConfig.bevel === "back" && (
                  <div
                    className="absolute left-0 top-0 bg-gray-200 border-r border-dashed border-gray-400"
                    style={{
                      width: `${((bevelConfig.backDepthUpper || 34) / bevelConfig.depth) * 20}%`,
                      height: `${((bevelConfig.backHeight || 120) / bevelConfig.height) * 100}%`,
                    }}
                  />
                )}
              </div>
            )}

            {/* Dimension indicators */}
            <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-500 pointer-events-none">
              <div className="text-center">
                <div className="font-medium">
                  {bevelConfig.width} × {bevelConfig.height}
                </div>
                <div className="text-xs">W × H (cm)</div>
                <div className="mt-1 text-xs">Depth: {bevelConfig.depth} cm</div>
              </div>
            </div>

            {/* Corner details for bevel types */}
            {bevelConfig.bevel === "left" && (
              <div className="absolute left-0 top-0 w-0 h-0 border-l-[20px] border-l-transparent border-t-[20px] border-t-gray-300" />
            )}
            {bevelConfig.bevel === "right" && (
              <div className="absolute right-0 top-0 w-0 h-0 border-r-[20px] border-r-transparent border-t-[20px] border-t-gray-300" />
            )}
          </div>
        </div>
      </Furniture2DStandardLayout>
    )
  }

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Size Configuration</h3>
          <p className="text-sm text-gray-600">
            Configure dimensions and bevel options for {selectedFurniture?.type || "wardrobe"}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={resetToDefaults}>
          <RotateCcw className="h-4 w-4 mr-2" />
          Reset
        </Button>
      </div>

      <IsometricDimensionView />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Bevel Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Bevel Type</Label>
            <BevelTypeSelector />
          </div>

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
                <Badge variant="secondary">{bevelConfig.width} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[bevelConfig.width]}
                    onValueChange={(values) => handleSliderChange("width", values)}
                    min={constraints.width.min}
                    max={constraints.width.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={bevelConfig.width}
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
                <Badge variant="secondary">{bevelConfig.height} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[bevelConfig.height]}
                    onValueChange={(values) => handleSliderChange("height", values)}
                    min={constraints.height.min}
                    max={constraints.height.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={bevelConfig.height}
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
                <Badge variant="secondary">{bevelConfig.depth} cm</Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Slider
                    value={[bevelConfig.depth]}
                    onValueChange={(values) => handleSliderChange("depth", values)}
                    min={constraints.depth.min}
                    max={constraints.depth.max}
                    step={1}
                    className="w-full"
                  />
                </div>
                <Input
                  type="number"
                  value={bevelConfig.depth}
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

          {bevelConfig.bevel === "left" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Left side height (cm)</Label>
                  <Input
                    type="number"
                    value={bevelConfig.leftSideHeight || 0}
                    onChange={(e) => updateField("leftSideHeight", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Top height (cm)</Label>
                  <Input
                    type="number"
                    value={bevelConfig.topHeight || 0}
                    onChange={(e) => updateField("topHeight", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}

          {bevelConfig.bevel === "right" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Right side height (cm)</Label>
                  <Input
                    type="number"
                    value={bevelConfig.rightSideHeight || 0}
                    onChange={(e) => updateField("rightSideHeight", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Top height (cm)</Label>
                  <Input
                    type="number"
                    value={bevelConfig.topHeight || 0}
                    onChange={(e) => updateField("topHeight", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
              </div>
            </>
          )}

          {bevelConfig.bevel === "back" && (
            <>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Back depth (upper) (cm)</Label>
                  <Input
                    type="number"
                    value={bevelConfig.backDepthUpper || 0}
                    onChange={(e) => updateField("backDepthUpper", Number(e.target.value) || 0)}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Back height (cm)</Label>
                  <Input
                    type="number"
                    value={bevelConfig.backHeight || 0}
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
