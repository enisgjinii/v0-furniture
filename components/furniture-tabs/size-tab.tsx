"use client"

import type React from "react"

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
      frontLeftTopY: undefined,
      frontRightTopY: undefined,
      backLeftTopY: undefined,
      backRightTopY: undefined,
    }

    if (bevel === "without") {
      // Explicitly set all heights to full height when "without" is selected
      newConfig.leftSideHeight = bevelConfig.height
      newConfig.rightSideHeight = bevelConfig.height
      newConfig.topHeight = bevelConfig.height
      newConfig.backHeight = bevelConfig.height
      newConfig.backDepthUpper = 0
      newConfig.frontLeftTopY = bevelConfig.height
      newConfig.frontRightTopY = bevelConfig.height
      newConfig.backLeftTopY = bevelConfig.height
      newConfig.backRightTopY = bevelConfig.height
    } else if (bevel === "left") {
      newConfig.leftSideHeight = Math.floor(bevelConfig.height * 0.6) // 60% of height
      newConfig.topHeight = Math.floor(bevelConfig.height * 0.8) // 80% of height
    } else if (bevel === "right") {
      newConfig.rightSideHeight = Math.floor(bevelConfig.height * 0.6)
      newConfig.topHeight = Math.floor(bevelConfig.height * 0.8)
    } else if (bevel === "back") {
      newConfig.backDepthUpper = Math.floor(bevelConfig.depth * 0.5)
      newConfig.backHeight = Math.floor(bevelConfig.height * 0.6)
    }

    console.log("SizeTab: handleBevelTypeChange - new config:", newConfig)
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
    const [dragging, setDragging] = useState<
      "height" | "width" | "depth" | "leftBevelHeight" | "leftBevelDepth" | null
    >(null)
    const svgRef = useRef<SVGSVGElement>(null)

    console.log("[v0] IsometricDimensionView rendering with bevelConfig:", bevelConfig)
    console.log("[v0] bevelConfig.bevel value:", bevelConfig.bevel)
    console.log("[v0] bevelConfig.bevel === 'left':", bevelConfig.bevel === "left")
    console.log("[v0] bevelConfig.bevel === 'without':", bevelConfig.bevel === "without")

    // Calculate scale for larger, more prominent view - increased significantly
    const maxDimension = Math.max(bevelConfig.width, bevelConfig.height, bevelConfig.depth)
    const scale = 600 / maxDimension // Increased from 400 to 600 for 50% larger visualization

    // Isometric projection constants
    const isoWidth = bevelConfig.width * scale
    const isoHeight = bevelConfig.height * scale
    const isoDepth = bevelConfig.depth * scale

    // Isometric angles (30 degrees for depth)
    const depthOffsetX = isoDepth * Math.cos(Math.PI / 6) // cos(30°)
    const depthOffsetY = isoDepth * Math.sin(Math.PI / 6) // sin(30°)

    // Calculate positions for the isometric box (centered better for larger size)
    const startX = 350
    const startY = 650

    const leftBevelHeight = bevelConfig.leftSideHeight ? bevelConfig.leftSideHeight * scale : 0
    const leftBevelDepth = bevelConfig.topHeight ? (bevelConfig.height - bevelConfig.topHeight) * scale : 0

    // Back face corners (left side of screen - this is the FRONT)
    const frontBottomLeft = { x: startX + depthOffsetX, y: startY - depthOffsetY }
    const frontBottomRight = { x: startX + isoWidth + depthOffsetX, y: startY - depthOffsetY }
    const frontTopLeft = { x: startX + depthOffsetX, y: startY - isoHeight - depthOffsetY }
    const frontTopRight = { x: startX + isoWidth + depthOffsetX, y: startY - isoHeight - depthOffsetY }

    // Front face corners (right side of screen - this is the BACK)
    const backBottomLeft = { x: startX, y: startY }
    const backBottomRight = { x: startX + isoWidth, y: startY }
    const backTopLeft = { x: startX, y: startY - isoHeight }
    const backTopRight = { x: startX + isoWidth, y: startY - isoHeight }

    const leftBevelFrontPoint = { x: startX + depthOffsetX, y: startY - leftBevelHeight - depthOffsetY }
    const leftBevelBackPoint = { x: startX, y: startY - leftBevelHeight }

    // Handle mouse/touch drag events
    const handleDragStart = (dimension: "height" | "width" | "depth" | "leftBevelHeight" | "leftBevelDepth") => {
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

      if (dragging === "height") {
        // Calculate new height based on vertical position
        const newHeight = Math.max(
          constraints.height.min,
          Math.min(constraints.height.max, (startY - svgPoint.y) / scale),
        )
        updateField("height", Math.round(newHeight))
      } else if (dragging === "width") {
        // Calculate new width based on horizontal position
        const newWidth = Math.max(constraints.width.min, Math.min(constraints.width.max, (svgPoint.x - startX) / scale))
        updateField("width", Math.round(newWidth))
      } else if (dragging === "depth") {
        // Calculate new depth based on diagonal distance
        const dx = svgPoint.x - frontBottomRight.x
        const dy = frontBottomRight.y - svgPoint.y
        const newDepth = Math.max(
          constraints.depth.min,
          Math.min(constraints.depth.max, Math.sqrt(dx * dx + dy * dy) / scale / Math.cos(Math.PI / 6)),
        )
        updateField("depth", Math.round(newDepth))
      } else if (dragging === "leftBevelHeight") {
        const newBevelHeight = Math.max(0, Math.min(bevelConfig.height, (startY - svgPoint.y) / scale))
        updateField("leftSideHeight", Math.round(newBevelHeight))
      } else if (dragging === "leftBevelDepth") {
        const newTopHeight = Math.max(0, Math.min(bevelConfig.height, (startY - svgPoint.y) / scale))
        updateField("topHeight", Math.round(newTopHeight))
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
          <div className="relative w-full bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4">
            <svg
              ref={svgRef}
              width="100%"
              height="100%"
              viewBox="0 0 900 850"
              className="overflow-visible"
              style={{
                minHeight: "600px",
                maxHeight: "850px",
                cursor: dragging ? "grabbing" : "default",
              }}
              onMouseMove={handleDragMove}
              onMouseUp={handleDragEnd}
              onMouseLeave={handleDragEnd}
            >
              {/* Add subtle shadow for depth */}
              <defs>
                <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur in="SourceAlpha" stdDeviation="3" />
                  <feOffset dx="4" dy="4" result="offsetblur" />
                  <feComponentTransfer>
                    <feFuncA type="linear" slope="0.3" />
                  </feComponentTransfer>
                  <feMerge>
                    <feMergeNode />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <linearGradient id="leftFaceGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" style={{ stopColor: "#9ca3af", stopOpacity: 1 }} />
                  <stop offset="100%" style={{ stopColor: "#d1d5db", stopOpacity: 1 }} />
                </linearGradient>
                <linearGradient id="topFaceGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style={{ stopColor: "#f3f4f6", stopOpacity: 1 }} />
                  <stop offset="100%" style={{ stopColor: "#e5e7eb", stopOpacity: 1 }} />
                </linearGradient>
                <linearGradient id="frontFaceGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style={{ stopColor: "#ffffff", stopOpacity: 1 }} />
                  <stop offset="100%" style={{ stopColor: "#f9fafb", stopOpacity: 1 }} />
                </linearGradient>
                <linearGradient id="bevelFaceGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style={{ stopColor: "#e5e7eb", stopOpacity: 1 }} />
                  <stop offset="100%" style={{ stopColor: "#d1d5db", stopOpacity: 1 }} />
                </linearGradient>
              </defs>

              {bevelConfig.bevel === "without" && (
                <>
                  {console.log("[v0] Rendering WITHOUT bevel geometry")}
                  {/* Wardrobe isometric box with improved 3D appearance */}
                  {/* Left face (darker with gradient) */}
                  <path
                    d={`M ${backBottomLeft.x} ${backBottomLeft.y} 
                        L ${frontBottomLeft.x} ${frontBottomLeft.y} 
                        L ${frontTopLeft.x} ${frontTopLeft.y} 
                        L ${backTopLeft.x} ${backTopLeft.y} Z`}
                    fill="url(#leftFaceGradient)"
                    stroke="#4b5563"
                    strokeWidth="3"
                    filter="url(#shadow)"
                  />

                  {/* Top face (lightest with gradient) */}
                  <path
                    d={`M ${backTopLeft.x} ${backTopLeft.y} 
                        L ${frontTopLeft.x} ${frontTopLeft.y} 
                        L ${frontTopRight.x} ${frontTopRight.y} 
                        L ${backTopRight.x} ${backTopRight.y} Z`}
                    fill="url(#topFaceGradient)"
                    stroke="#4b5563"
                    strokeWidth="3"
                    filter="url(#shadow)"
                  />

                  {/* Front face (brightest with gradient) */}
                  <path
                    d={`M ${backBottomLeft.x} ${backBottomLeft.y} 
                        L ${backBottomRight.x} ${backBottomRight.y} 
                        L ${backTopRight.x} ${backTopRight.y} 
                        L ${backTopLeft.x} ${backTopLeft.y} Z`}
                    fill="url(#frontFaceGradient)"
                    stroke="#4b5563"
                    strokeWidth="3"
                    filter="url(#shadow)"
                  />

                  {/* Add internal lines for more 3D detail */}
                  <line
                    x1={backTopLeft.x}
                    y1={backTopLeft.y + isoHeight * 0.2}
                    x2={backTopRight.x}
                    y2={backTopRight.y + isoHeight * 0.2}
                    stroke="#d1d5db"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    opacity="0.5"
                  />
                  <line
                    x1={backTopLeft.x}
                    y1={backTopLeft.y + isoHeight * 0.5}
                    x2={backTopRight.x}
                    y2={backTopRight.y + isoHeight * 0.5}
                    stroke="#d1d5db"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    opacity="0.5"
                  />
                  <line
                    x1={backTopLeft.x}
                    y1={backTopLeft.y + isoHeight * 0.8}
                    x2={backTopRight.x}
                    y2={backTopRight.y + isoHeight * 0.8}
                    stroke="#d1d5db"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    opacity="0.5"
                  />
                </>
              )}

              {bevelConfig.bevel === "left" && (
                <>
                  {console.log("[v0] Rendering BEVEL LEFT geometry - RECTANGULAR BOX (same as without)")}
                  {console.log("[v0] leftSideHeight:", bevelConfig.leftSideHeight)}
                  {console.log("[v0] topHeight:", bevelConfig.topHeight)}
                  {/* Left face (darker with gradient) */}
                  <path
                    d={`M ${backBottomLeft.x} ${backBottomLeft.y} 
                        L ${frontBottomLeft.x} ${frontBottomLeft.y} 
                        L ${frontTopLeft.x} ${frontTopLeft.y} 
                        L ${backTopLeft.x} ${backTopLeft.y} Z`}
                    fill="url(#leftFaceGradient)"
                    stroke="#4b5563"
                    strokeWidth="3"
                    filter="url(#shadow)"
                  />

                  {/* Top face (lightest with gradient) */}
                  <path
                    d={`M ${backTopLeft.x} ${backTopLeft.y} 
                        L ${frontTopLeft.x} ${frontTopLeft.y} 
                        L ${frontTopRight.x} ${frontTopRight.y} 
                        L ${backTopRight.x} ${backTopRight.y} Z`}
                    fill="url(#topFaceGradient)"
                    stroke="#4b5563"
                    strokeWidth="3"
                    filter="url(#shadow)"
                  />

                  {/* Front face (brightest with gradient) */}
                  <path
                    d={`M ${backBottomLeft.x} ${backBottomLeft.y} 
                        L ${backBottomRight.x} ${backBottomRight.y} 
                        L ${backTopRight.x} ${backTopRight.y} 
                        L ${backTopLeft.x} ${backTopLeft.y} Z`}
                    fill="url(#frontFaceGradient)"
                    stroke="#4b5563"
                    strokeWidth="3"
                    filter="url(#shadow)"
                  />

                  {/* Add internal lines for more 3D detail */}
                  <line
                    x1={backTopLeft.x}
                    y1={backTopLeft.y + isoHeight * 0.2}
                    x2={backTopRight.x}
                    y2={backTopRight.y + isoHeight * 0.2}
                    stroke="#d1d5db"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    opacity="0.5"
                  />
                  <line
                    x1={backTopLeft.x}
                    y1={backTopLeft.y + isoHeight * 0.5}
                    x2={backTopRight.x}
                    y2={backTopRight.y + isoHeight * 0.5}
                    stroke="#d1d5db"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    opacity="0.5"
                  />
                  <line
                    x1={backTopLeft.x}
                    y1={backTopLeft.y + isoHeight * 0.8}
                    x2={backTopRight.x}
                    y2={backTopRight.y + isoHeight * 0.8}
                    stroke="#d1d5db"
                    strokeWidth="1.5"
                    strokeDasharray="4,4"
                    opacity="0.5"
                  />
                </>
              )}

              {/* Height arrow and input (left side) */}
              <defs>
                <marker id="arrowhead-up" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
                  <polygon points="0 0, 10 5, 0 10" fill="#ef4444" />
                </marker>
              </defs>

              {/* Height dimension line */}
              <line
                x1={startX - 70}
                y1={startY}
                x2={startX - 70}
                y2={startY - isoHeight}
                stroke="#22c55e"
                strokeWidth="4"
                strokeDasharray="10,10"
                style={{ pointerEvents: "none" }}
              />

              {/* Height dots at endpoints - larger and more interactive - GREEN */}
              <circle
                cx={startX - 70}
                cy={startY}
                r="14"
                fill="#22c55e"
                stroke="#fff"
                strokeWidth="3"
                onMouseDown={() => handleDragStart("height")}
                style={{ cursor: dragging === "height" ? "grabbing" : "grab" }}
                className="transition-all hover:scale-125"
              />
              <circle
                cx={startX - 70}
                cy={startY - isoHeight}
                r="14"
                fill="#22c55e"
                stroke="#fff"
                strokeWidth="3"
                onMouseDown={() => handleDragStart("height")}
                style={{ cursor: dragging === "height" ? "grabbing" : "grab" }}
                className="transition-all hover:scale-125"
              />
              {/* Invisible larger hit area for easier interaction */}
              <circle
                cx={startX - 70}
                cy={startY - isoHeight}
                r="24"
                fill="transparent"
                onMouseDown={() => handleDragStart("height")}
                style={{ cursor: dragging === "height" ? "grabbing" : "grab" }}
              />

              {/* Height label with better styling */}
              <text
                x={startX - 95}
                y={startY - isoHeight / 2}
                fill="#22c55e"
                fontSize="24"
                fontWeight="bold"
                textAnchor="end"
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                {bevelConfig.height}
              </text>
              <text
                x={startX - 95}
                y={startY - isoHeight / 2 + 24}
                fill="#6b7280"
                fontSize="16"
                textAnchor="end"
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                cm
              </text>

              {/* Height input */}
              <foreignObject x={startX - 200} y={startY - isoHeight / 2 - 25} width="180" height="60">
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={bevelConfig.height}
                    onChange={(e) => updateField("height", Number(e.target.value) || 0)}
                    className="w-20 h-10 text-base font-semibold"
                    min={constraints.height.min}
                    max={constraints.height.max}
                  />
                  <span className="text-base font-medium text-gray-600">cm</span>
                </div>
              </foreignObject>

              {/* Width dimension line */}
              <line
                x1={startX}
                y1={startY + 70}
                x2={startX + isoWidth}
                y2={startY + 70}
                stroke="#ef4444"
                strokeWidth="3"
                strokeDasharray="8,8"
                style={{ pointerEvents: "none" }}
              />

              {/* Width dots at endpoints - larger and more interactive - RED */}
              <circle
                cx={startX}
                cy={startY + 70}
                r="12"
                fill="#ef4444"
                stroke="#fff"
                strokeWidth="3"
                onMouseDown={() => handleDragStart("width")}
                style={{ cursor: dragging === "width" ? "grabbing" : "grab" }}
                className="transition-all hover:scale-125"
              />
              <circle
                cx={startX + isoWidth}
                cy={startY + 70}
                r="12"
                fill="#ef4444"
                stroke="#fff"
                strokeWidth="3"
                onMouseDown={() => handleDragStart("width")}
                style={{ cursor: dragging === "width" ? "grabbing" : "grab" }}
                className="transition-all hover:scale-125"
              />
              {/* Invisible larger hit area for easier interaction */}
              <circle
                cx={startX + isoWidth}
                cy={startY + 70}
                r="20"
                fill="transparent"
                onMouseDown={() => handleDragStart("width")}
                style={{ cursor: dragging === "width" ? "grabbing" : "grab" }}
              />

              {/* Width label with better styling */}
              <text
                x={startX + isoWidth / 2}
                y={startY + 110}
                fill="#ef4444"
                fontSize="20"
                fontWeight="bold"
                textAnchor="middle"
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                {bevelConfig.width}
              </text>
              <text x={startX + isoWidth / 2} y={startY + 130} fill="#6b7280" fontSize="14" textAnchor="middle">
                cm
              </text>

              {/* Width input */}
              <foreignObject x={startX + isoWidth / 2 - 70} y={startY + 140} width="180" height="60">
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={bevelConfig.width}
                    onChange={(e) => updateField("width", Number(e.target.value) || 0)}
                    className="w-20 h-10 text-base font-semibold"
                    min={constraints.width.min}
                    max={constraints.width.max}
                  />
                  <span className="text-sm text-gray-600">cm</span>
                </div>
              </foreignObject>

              {/* Depth dimension line (bottom right diagonal) */}
              <line
                x1={backBottomRight.x}
                y1={backBottomRight.y}
                x2={frontBottomRight.x}
                y2={frontBottomRight.y}
                stroke="#3b82f6"
                strokeWidth="4"
                strokeDasharray="10,10"
                style={{ pointerEvents: "none" }}
              />

              {/* Depth dots at endpoints - larger and more interactive - BLUE */}
              <circle
                cx={backBottomRight.x}
                cy={backBottomRight.y}
                r="14"
                fill="#3b82f6"
                stroke="#fff"
                strokeWidth="3"
                onMouseDown={() => handleDragStart("depth")}
                style={{ cursor: dragging === "depth" ? "grabbing" : "grab" }}
                className="transition-all hover:scale-125"
              />
              <circle
                cx={frontBottomRight.x}
                cy={frontBottomRight.y}
                r="14"
                fill="#3b82f6"
                stroke="#fff"
                strokeWidth="3"
                onMouseDown={() => handleDragStart("depth")}
                style={{ cursor: dragging === "depth" ? "grabbing" : "grab" }}
                className="transition-all hover:scale-125"
              />
              {/* Invisible larger hit area for easier interaction */}
              <circle
                cx={frontBottomRight.x}
                cy={frontBottomRight.y}
                r="24"
                fill="transparent"
                onMouseDown={() => handleDragStart("depth")}
                style={{ cursor: dragging === "depth" ? "grabbing" : "grab" }}
              />

              {/* Depth label with better styling */}
              <text
                x={backBottomRight.x + depthOffsetX / 2}
                y={backBottomRight.y - depthOffsetY / 2 - 15}
                fill="#3b82f6"
                fontSize="24"
                fontWeight="bold"
                textAnchor="middle"
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                {bevelConfig.depth}
              </text>
              <text
                x={backBottomRight.x + depthOffsetX / 2}
                y={backBottomRight.y - depthOffsetY / 2 + 9}
                fill="#6b7280"
                fontSize="16"
                textAnchor="middle"
                style={{ pointerEvents: "none", userSelect: "none" }}
              >
                cm
              </text>

              {/* Depth input */}
              <foreignObject
                x={backBottomRight.x + depthOffsetX / 2 - 70}
                y={backBottomRight.y - depthOffsetY / 2 + 15}
                width="180"
                height="60"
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

              {bevelConfig.bevel === "left" && (
                <>
                  <line
                    x1={backBottomRight.x + 50}
                    y1={backBottomRight.y}
                    x2={backBottomRight.x + 50}
                    y2={backBottomRight.y - leftBevelHeight}
                    stroke="#a855f7"
                    strokeWidth="4"
                    strokeDasharray="10,10"
                    style={{ pointerEvents: "none" }}
                  />

                  {/* Left bevel height control dots - PURPLE - on back-right vertical line */}
                  <circle
                    cx={backBottomRight.x + 50}
                    cy={backBottomRight.y}
                    r="14"
                    fill="#a855f7"
                    stroke="#fff"
                    strokeWidth="3"
                    style={{ cursor: "default" }}
                    className="transition-all"
                  />
                  <circle
                    cx={backBottomRight.x + 50}
                    cy={backBottomRight.y - leftBevelHeight}
                    r="14"
                    fill="#a855f7"
                    stroke="#fff"
                    strokeWidth="3"
                    onMouseDown={() => handleDragStart("leftBevelHeight")}
                    style={{ cursor: dragging === "leftBevelHeight" ? "grabbing" : "grab" }}
                    className="transition-all hover:scale-125"
                  />
                  {/* Invisible larger hit area for easier interaction */}
                  <circle
                    cx={backBottomRight.x + 50}
                    cy={backBottomRight.y - leftBevelHeight}
                    r="24"
                    fill="transparent"
                    onMouseDown={() => handleDragStart("leftBevelHeight")}
                    style={{ cursor: dragging === "leftBevelHeight" ? "grabbing" : "grab" }}
                  />

                  {/* Left bevel height label */}
                  <text
                    x={backBottomRight.x + 75}
                    y={backBottomRight.y - leftBevelHeight / 2}
                    fill="#a855f7"
                    fontSize="20"
                    fontWeight="bold"
                    textAnchor="start"
                    style={{ pointerEvents: "none", userSelect: "none" }}
                  >
                    {bevelConfig.leftSideHeight || 0}
                  </text>
                  <text
                    x={backBottomRight.x + 75}
                    y={backBottomRight.y - leftBevelHeight / 2 + 20}
                    fill="#6b7280"
                    fontSize="14"
                    textAnchor="start"
                    style={{ pointerEvents: "none", userSelect: "none" }}
                  >
                    cm
                  </text>

                  {/* Left bevel height input */}
                  <foreignObject
                    x={backBottomRight.x + 75}
                    y={backBottomRight.y - leftBevelHeight / 2 + 25}
                    width="180"
                    height="60"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={bevelConfig.leftSideHeight || 0}
                        onChange={(e) => updateField("leftSideHeight", Number(e.target.value) || 0)}
                        className="w-20 h-10 text-base font-semibold"
                        min={0}
                        max={bevelConfig.height}
                      />
                      <span className="text-base font-medium text-gray-600">cm</span>
                    </div>
                  </foreignObject>

                  <line
                    x1={backTopLeft.x}
                    y1={backTopLeft.y - 50}
                    x2={backTopRight.x}
                    y2={backTopRight.y - 50}
                    stroke="#f59e0b"
                    strokeWidth="4"
                    strokeDasharray="10,10"
                    style={{ pointerEvents: "none" }}
                  />

                  {/* Top height control dots - AMBER - on back-top horizontal line */}
                  <circle
                    cx={backTopLeft.x}
                    cy={backTopLeft.y - 50}
                    r="14"
                    fill="#f59e0b"
                    stroke="#fff"
                    strokeWidth="3"
                    style={{ cursor: "default" }}
                    className="transition-all"
                  />
                  <circle
                    cx={backTopRight.x}
                    cy={backTopRight.y - 50}
                    r="14"
                    fill="#f59e0b"
                    stroke="#fff"
                    strokeWidth="3"
                    onMouseDown={() => handleDragStart("leftBevelDepth")}
                    style={{ cursor: dragging === "leftBevelDepth" ? "grabbing" : "grab" }}
                    className="transition-all hover:scale-125"
                  />
                  {/* Invisible larger hit area for easier interaction */}
                  <circle
                    cx={backTopRight.x}
                    cy={backTopRight.y - 50}
                    r="24"
                    fill="transparent"
                    onMouseDown={() => handleDragStart("leftBevelDepth")}
                    style={{ cursor: dragging === "leftBevelDepth" ? "grabbing" : "grab" }}
                  />

                  {/* Top height label */}
                  <text
                    x={(backTopLeft.x + backTopRight.x) / 2}
                    y={backTopLeft.y - 60}
                    fill="#f59e0b"
                    fontSize="20"
                    fontWeight="bold"
                    textAnchor="middle"
                    style={{ pointerEvents: "none", userSelect: "none" }}
                  >
                    {bevelConfig.topHeight || 0}
                  </text>
                  <text
                    x={(backTopLeft.x + backTopRight.x) / 2}
                    y={backTopLeft.y - 40}
                    fill="#6b7280"
                    fontSize="14"
                    textAnchor="middle"
                    style={{ pointerEvents: "none", userSelect: "none" }}
                  >
                    cm
                  </text>

                  {/* Top height input */}
                  <foreignObject
                    x={(backTopLeft.x + backTopRight.x) / 2 - 70}
                    y={backTopLeft.y - 110}
                    width="180"
                    height="60"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={bevelConfig.topHeight || 0}
                        onChange={(e) => updateField("topHeight", Number(e.target.value) || 0)}
                        className="w-20 h-10 text-base font-semibold"
                        min={0}
                        max={bevelConfig.height}
                      />
                      <span className="text-base font-medium text-gray-600">cm</span>
                    </div>
                  </foreignObject>
                </>
              )}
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
            <rect x="100" y="75" width="200" height="150" fill="#f3f4f6" stroke="#374151" />
            <line x1="300" y1="75" x2="300" y2="225" stroke="#a855f7" strokeWidth="3" strokeDasharray="5,5" />
            <line x1="100" y1="75" x2="300" y2="75" stroke="#f59e0b" strokeWidth="3" strokeDasharray="5,5" />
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
            <rect x="100" y="75" width="200" height="150" fill="#f3f4f6" stroke="#374151" />
            <line x1="100" y1="75" x2="100" y2="225" stroke="#a855f7" strokeWidth="3" strokeDasharray="5,5" />
            <line x1="100" y1="75" x2="300" y2="75" stroke="#f59e0b" strokeWidth="3" strokeDasharray="5,5" />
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
            <rect x="100" y="75" width="200" height="150" fill="#f3f4f6" stroke="#374151" />
            <line x1="100" y1="75" x2="100" y2="225" stroke="#a855f7" strokeWidth="3" strokeDasharray="5,5" />
            <line x1="100" y1="75" x2="300" y2="75" stroke="#f59e0b" strokeWidth="3" strokeDasharray="5,5" />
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
