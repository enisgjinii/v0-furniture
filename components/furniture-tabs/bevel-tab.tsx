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
    setConfig((prev) => ({ ...prev, [field]: value }))
  }

  const clampField = (field: keyof BevelConfig, value: number) => {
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
    const svgRef = useRef<SVGSVGElement>(null)
    const [dragging, setDragging] = useState<'height' | 'width' | 'depth' | null>(null)
    const [dragStart, setDragStart] = useState({ x: 0, y: 0, value: 0 })
    const dragRef = useRef<{ dimension: string | null; startX: number; startY: number; startValue: number }>({
      dimension: null,
      startX: 0,
      startY: 0,
      startValue: 0
    })

    // Scale factors for larger, more prominent visualization - increased significantly
    const scale = 3.5 // Reduced to make it more compact
    const baseX = 450
    const baseY = 550 // Centered for compact view

    // Calculate isometric coordinates with proper proportions
    const w = scale * (config.depth / 200) * 100 // Front face (left-to-right) uses depth
    const h = scale * (config.height / 200) * 100 // Height
    const d = scale * (config.width / 200) * 100 // Side (back-to-front) uses width

    // Isometric projection angles (30 degrees)
    const isoX = (x: number, y: number) => baseX + x * 0.866 - y * 0.866
    const isoY = (x: number, y: number, z: number) => baseY - x * 0.5 - y * 0.5 - z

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

    const heightArrowOffset = d * 0.866 // Position on the left-most visible edge
    const heightArrow = {
      x1: corners.backBottomLeft.x,
      y1: corners.backBottomLeft.y,
      x2: corners.backTopLeft.x,
      y2: corners.backTopLeft.y,
      knobX: corners.backTopLeft.x,
      knobY: corners.backTopLeft.y,
    }

    const widthArrowOffset = 0 // Align with the front bottom edge
    const widthArrow = {
      x1: corners.frontBottomLeft.x,
      y1: corners.frontBottomLeft.y + widthArrowOffset,
      x2: corners.frontBottomRight.x,
      y2: corners.frontBottomRight.y + widthArrowOffset,
      knobX: corners.frontBottomRight.x,
      knobY: corners.frontBottomRight.y + widthArrowOffset,
    }

    const depthArrowOffset = 0 // Align with the right edge
    const depthArrow = {
      x1: corners.backBottomLeft.x,
      y1: corners.backBottomLeft.y + depthArrowOffset,
      x2: corners.frontBottomLeft.x,
      y2: corners.frontBottomLeft.y + depthArrowOffset,
      knobX: corners.frontBottomLeft.x,
      knobY: corners.frontBottomLeft.y + depthArrowOffset,
    }

    const handleMouseDown = (dimension: 'height' | 'width' | 'depth', e: React.MouseEvent<SVGCircleElement>) => {
      e.preventDefault()
      e.stopPropagation()

      const currentValue = config[dimension]
      dragRef.current = {
        dimension,
        startX: e.clientX,
        startY: e.clientY,
        startValue: currentValue
      }
      setDragging(dimension)
      setDragStart({
        x: e.clientX,
        y: e.clientY,
        value: currentValue
      })

      // Prevent text selection
      document.body.style.userSelect = 'none'
      document.body.style.cursor = 'grabbing'
    }

    const handleMouseMove = useRef((e: MouseEvent) => {
      if (!dragRef.current.dimension || !svgRef.current) return

      e.preventDefault()

      const dimension = dragRef.current.dimension as 'height' | 'width' | 'depth'
      const deltaX = e.clientX - dragRef.current.startX
      const deltaY = e.clientY - dragRef.current.startY

      let delta = 0
      const sensitivity = 0.5

      if (dimension === 'height') {
        // Vertical drag - negative because SVG Y increases downward
        delta = -deltaY * sensitivity
      } else if (dimension === 'width') {
        // Diagonal drag for width
        delta = deltaX * sensitivity
      } else if (dimension === 'depth') {
        // Horizontal drag for depth
        delta = deltaX * sensitivity
      }

      const newValue = Math.round(dragRef.current.startValue + delta)
      const constraint = constraints[dimension]
      const clampedValue = Math.max(constraint.min, Math.min(constraint.max, newValue))

      if (clampedValue !== config[dimension]) {
        updateField(dimension, clampedValue)
      }
    }).current

    const handleMouseUp = useRef(() => {
      dragRef.current = {
        dimension: null,
        startX: 0,
        startY: 0,
        startValue: 0
      }
      setDragging(null)

      // Restore cursor and text selection
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }).current

    useEffect(() => {
      if (dragging) {
        window.addEventListener('mousemove', handleMouseMove, { passive: false })
        window.addEventListener('mouseup', handleMouseUp)
        return () => {
          window.removeEventListener('mousemove', handleMouseMove)
          window.removeEventListener('mouseup', handleMouseUp)
        }
      }
    }, [dragging])



    return (
      <div
        className="relative bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-8 border"
        style={{
          cursor: dragging ? 'grabbing' : 'default',
          userSelect: dragging ? 'none' : 'auto'
        }}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 900 900"
          className="w-full h-auto"
          style={{
            maxHeight: "600px",
            cursor: dragging ? 'grabbing' : 'default',
            userSelect: 'none'
          }}
        >
          <defs>
            {/* Enhanced gradients for better 3D effect */}
            <linearGradient id="frontGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#f9fafb" />
            </linearGradient>
            <linearGradient id="rightGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#d1d5db" />
              <stop offset="100%" stopColor="#9ca3af" />
            </linearGradient>
            <linearGradient id="topGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f3f4f6" />
              <stop offset="100%" stopColor="#e5e7eb" />
            </linearGradient>
            {/* Add shadow filter */}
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
          </defs>

          {/* Back edges (dashed) - more visible */}
          <line
            x1={corners.backBottomLeft.x}
            y1={corners.backBottomLeft.y}
            x2={corners.backTopLeft.x}
            y2={corners.backTopLeft.y}
            stroke="#9ca3af"
            strokeWidth="2"
            strokeDasharray="6 4"
            opacity="0.6"
          />
          <line
            x1={corners.backBottomLeft.x}
            y1={corners.backBottomLeft.y}
            x2={corners.backBottomRight.x}
            y2={corners.backBottomRight.y}
            stroke="#9ca3af"
            strokeWidth="2"
            strokeDasharray="6 4"
            opacity="0.6"
          />
          <line
            x1={corners.backTopLeft.x}
            y1={corners.backTopLeft.y}
            x2={corners.backTopRight.x}
            y2={corners.backTopRight.y}
            stroke="#9ca3af"
            strokeWidth="2"
            strokeDasharray="6 4"
            opacity="0.6"
          />

          {/* Top face - enhanced with shadow */}
          <path
            d={`M ${corners.frontTopLeft.x} ${corners.frontTopLeft.y}
                L ${corners.frontTopRight.x} ${corners.frontTopRight.y}
                L ${corners.backTopRight.x} ${corners.backTopRight.y}
                L ${corners.backTopLeft.x} ${corners.backTopLeft.y} Z`}
            fill="url(#topGradient)"
            stroke="#4b5563"
            strokeWidth="3"
            filter="url(#shadow)"
          />

          {/* Right face - enhanced with shadow */}
          <path
            d={`M ${corners.frontBottomRight.x} ${corners.frontBottomRight.y}
                L ${corners.backBottomRight.x} ${corners.backBottomRight.y}
                L ${corners.backTopRight.x} ${corners.backTopRight.y}
                L ${corners.frontTopRight.x} ${corners.frontTopRight.y} Z`}
            fill="url(#rightGradient)"
            stroke="#4b5563"
            strokeWidth="3"
            filter="url(#shadow)"
          />

          {/* Front face - brightest with shadow */}
          <path
            d={`M ${corners.frontBottomLeft.x} ${corners.frontBottomLeft.y}
                L ${corners.frontBottomRight.x} ${corners.frontBottomRight.y}
                L ${corners.frontTopRight.x} ${corners.frontTopRight.y}
                L ${corners.frontTopLeft.x} ${corners.frontTopLeft.y} Z`}
            fill="url(#frontGradient)"
            stroke="#4b5563"
            strokeWidth="3"
            filter="url(#shadow)"
          />

          {/* Add internal lines for more 3D detail */}
          <line
            x1={corners.frontTopLeft.x}
            y1={corners.frontTopLeft.y + h * 0.25}
            x2={corners.frontTopRight.x}
            y2={corners.frontTopRight.y + h * 0.25}
            stroke="#d1d5db"
            strokeWidth="1.5"
            strokeDasharray="4,4"
            opacity="0.5"
          />
          <line
            x1={corners.frontTopLeft.x}
            y1={corners.frontTopLeft.y + h * 0.5}
            x2={corners.frontTopRight.x}
            y2={corners.frontTopRight.y + h * 0.5}
            stroke="#d1d5db"
            strokeWidth="1.5"
            strokeDasharray="4,4"
            opacity="0.5"
          />
          <line
            x1={corners.frontTopLeft.x}
            y1={corners.frontTopLeft.y + h * 0.75}
            x2={corners.frontTopRight.x}
            y2={corners.frontTopRight.y + h * 0.75}
            stroke="#d1d5db"
            strokeWidth="1.5"
            strokeDasharray="4,4"
            opacity="0.5"
          />

          {/* Height dimension - simplified with arrows */}
          <g>
            <defs>
              <marker
                id="arrowhead-height"
                markerWidth="10"
                markerHeight="10"
                refX="5"
                refY="5"
                orient="auto"
              >
                <polygon points="0 0, 10 5, 0 10" fill="#3b82f6" />
              </marker>
            </defs>
            <line
              x1={heightArrow.x1}
              y1={heightArrow.y1}
              x2={heightArrow.x2}
              y2={heightArrow.y2}
              stroke="#3b82f6"
              strokeWidth="3"
              markerEnd="url(#arrowhead-height)"
              markerStart="url(#arrowhead-height)"
            />
            {/* Draggable orange dot for height */}
            <circle
              cx={heightArrow.x2}
              cy={heightArrow.y2}
              r="12"
              fill="#ff8c00"
              stroke="#fff"
              strokeWidth="3"
              style={{ cursor: 'grab', pointerEvents: 'all' }}
              onMouseDown={(e) => handleMouseDown('height', e)}
            />
            <circle
              cx={heightArrow.x1}
              cy={heightArrow.y1}
              r="12"
              fill="#ff8c00"
              stroke="#fff"
              strokeWidth="3"
              style={{ cursor: 'grab', pointerEvents: 'all' }}
              onMouseDown={(e) => handleMouseDown('height', e)}
            />
            {/* Height label */}
            <text
              x={heightArrow.x1 - 25}
              y={(heightArrow.y1 + heightArrow.y2) / 2}
              fill="#3b82f6"
              fontSize="28"
              fontWeight="bold"
              textAnchor="end"
              style={{ pointerEvents: "none", userSelect: "none" }}
            >
              {config.height}
            </text>
            <text
              x={heightArrow.x1 - 25}
              y={(heightArrow.y1 + heightArrow.y2) / 2 + 26}
              fill="#6b7280"
              fontSize="18"
              textAnchor="end"
              style={{ pointerEvents: "none", userSelect: "none" }}
            >
              cm
            </text>
          </g>

          {/* Depth dimension - simplified with arrows */}
          <g>
            <line
              x1={widthArrow.x1}
              y1={widthArrow.y1}
              x2={widthArrow.x2}
              y2={widthArrow.y2}
              stroke="#3b82f6"
              strokeWidth="3"
              markerEnd="url(#arrowhead-height)"
              markerStart="url(#arrowhead-height)"
            />
            {/* Draggable orange dots for depth */}
            <circle
              cx={widthArrow.x1}
              cy={widthArrow.y1}
              r="12"
              fill="#ff8c00"
              stroke="#fff"
              strokeWidth="3"
              style={{ cursor: 'grab', pointerEvents: 'all' }}
              onMouseDown={(e) => handleMouseDown('depth', e)}
            />
            <circle
              cx={widthArrow.x2}
              cy={widthArrow.y2}
              r="12"
              fill="#ff8c00"
              stroke="#fff"
              strokeWidth="3"
              style={{ cursor: 'grab', pointerEvents: 'all' }}
              onMouseDown={(e) => handleMouseDown('depth', e)}
            />
            {/* Depth label */}
            <text
              x={(widthArrow.x1 + widthArrow.x2) / 2}
              y={widthArrow.y1 + 50}
              fill="#3b82f6"
              fontSize="28"
              fontWeight="bold"
              textAnchor="middle"
              style={{ pointerEvents: "none", userSelect: "none" }}
            >
              {config.depth}
            </text>
            <text
              x={(widthArrow.x1 + widthArrow.x2) / 2}
              y={widthArrow.y1 + 76}
              fill="#6b7280"
              fontSize="18"
              textAnchor="middle"
              style={{ pointerEvents: "none", userSelect: "none" }}
            >
              cm
            </text>
          </g>

          {/* Width dimension - simplified with arrows */}
          <g>
            <line
              x1={depthArrow.x1}
              y1={depthArrow.y1}
              x2={depthArrow.x2}
              y2={depthArrow.y2}
              stroke="#3b82f6"
              strokeWidth="3"
              markerEnd="url(#arrowhead-height)"
              markerStart="url(#arrowhead-height)"
            />
            {/* Draggable orange dots for width */}
            <circle
              cx={depthArrow.x1}
              cy={depthArrow.y1}
              r="12"
              fill="#ff8c00"
              stroke="#fff"
              strokeWidth="3"
              style={{ cursor: 'grab', pointerEvents: 'all' }}
              onMouseDown={(e) => handleMouseDown('width', e)}
            />
            <circle
              cx={depthArrow.x2}
              cy={depthArrow.y2}
              r="12"
              fill="#ff8c00"
              stroke="#fff"
              strokeWidth="3"
              style={{ cursor: 'grab', pointerEvents: 'all' }}
              onMouseDown={(e) => handleMouseDown('width', e)}
            />
            {/* Width label */}
            <text
              x={(depthArrow.x1 + depthArrow.x2) / 2 + 15}
              y={(depthArrow.y1 + depthArrow.y2) / 2 - 15}
              fill="#3b82f6"
              fontSize="28"
              fontWeight="bold"
              textAnchor="middle"
              style={{ pointerEvents: "none", userSelect: "none" }}
            >
              {config.width}
            </text>
            <text
              x={(depthArrow.x1 + depthArrow.x2) / 2 + 15}
              y={(depthArrow.y1 + depthArrow.y2) / 2 + 11}
              fill="#6b7280"
              fontSize="18"
              textAnchor="middle"
              style={{ pointerEvents: "none", userSelect: "none" }}
            >
              cm
            </text>
          </g>

          {/* Height input - positioned on the left */}
          <foreignObject
            x={50}
            y={(corners.backBottomLeft.y + corners.backTopLeft.y) / 2 - 65}
            width="260"
            height="130"
          >
            <div
              className="flex items-center gap-4 bg-white rounded-2xl border-4 border-blue-500 px-8 py-6 shadow-2xl ring-4 ring-blue-200"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="number"
                value={config.height}
                onChange={(e) => {
                  const numValue = Number(e.target.value)
                  if (!isNaN(numValue) && numValue >= constraints.height.min && numValue <= constraints.height.max) {
                    updateField("height", numValue)
                  }
                }}
                onBlur={(e) => {
                  const value = Number(e.target.value)
                  if (isNaN(value) || value < constraints.height.min) {
                    clampField("height", constraints.height.min)
                  } else if (value > constraints.height.max) {
                    clampField("height", constraints.height.max)
                  } else {
                    clampField("height", value)
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  const target = e.target as HTMLInputElement
                  target.select()
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                className="w-40 text-4xl font-bold text-center border-none outline-none text-gray-900 bg-transparent"
                min={constraints.height.min}
                max={constraints.height.max}
              />
              <span className="text-2xl font-bold text-gray-700">cm</span>
            </div>
          </foreignObject>

          {/* Depth input - positioned at the bottom center */}
          <foreignObject
            x={(corners.frontBottomLeft.x + corners.frontBottomRight.x) / 2 - 130}
            y={corners.frontBottomRight.y + 100}
            width="260"
            height="130"
          >
            <div
              className="flex items-center gap-4 bg-white rounded-2xl border-4 border-blue-500 px-8 py-6 shadow-2xl ring-4 ring-blue-200"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="number"
                value={config.depth}
                onChange={(e) => {
                  const numValue = Number(e.target.value)
                  if (!isNaN(numValue) && numValue >= constraints.depth.min && numValue <= constraints.depth.max) {
                    updateField("depth", numValue)
                  }
                }}
                onBlur={(e) => {
                  const value = Number(e.target.value)
                  if (isNaN(value) || value < constraints.depth.min) {
                    clampField("depth", constraints.depth.min)
                  } else if (value > constraints.depth.max) {
                    clampField("depth", constraints.depth.max)
                  } else {
                    clampField("depth", value)
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  const target = e.target as HTMLInputElement
                  target.select()
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                className="w-40 text-4xl font-bold text-center border-none outline-none text-gray-900 bg-transparent"
                min={constraints.depth.min}
                max={constraints.depth.max}
              />
              <span className="text-2xl font-bold text-gray-700">cm</span>
            </div>
          </foreignObject>

          {/* Width input - enhanced and bigger with better visibility, moved right and down */}
          <foreignObject
            x={(corners.backBottomLeft.x + corners.frontBottomLeft.x) / 2 - 130}
            y={corners.frontBottomLeft.y + depthArrowOffset + 80}
            width="260"
            height="130"
          >
            <div
              className="flex items-center gap-4 bg-white rounded-2xl border-4 border-blue-500 px-8 py-6 shadow-2xl ring-4 ring-blue-200"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="number"
                value={config.width}
                onChange={(e) => {
                  const numValue = Number(e.target.value)
                  if (!isNaN(numValue) && numValue >= constraints.width.min && numValue <= constraints.width.max) {
                    updateField("width", numValue)
                  }
                }}
                onBlur={(e) => {
                  const value = Number(e.target.value)
                  if (isNaN(value) || value < constraints.width.min) {
                    clampField("width", constraints.width.min)
                  } else if (value > constraints.width.max) {
                    clampField("width", constraints.width.max)
                  } else {
                    clampField("width", value)
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  const target = e.target as HTMLInputElement
                  target.select()
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                className="w-40 text-4xl font-bold text-center border-none outline-none text-gray-900 bg-transparent"
                min={constraints.width.min}
                max={constraints.width.max}
              />
              <span className="text-2xl font-bold text-gray-700">cm</span>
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
                  onChange={(e) => {
                    const numValue = Number(e.target.value)
                    if (!isNaN(numValue)) {
                      updateField("width", numValue)
                    }
                  }}
                  onBlur={(e) => {
                    const value = Number(e.target.value)
                    if (isNaN(value)) {
                      clampField("width", constraints.width.min)
                    } else {
                      clampField("width", value)
                    }
                  }}
                  onClick={(e) => {
                    const target = e.target as HTMLInputElement
                    target.select()
                  }}
                  className="w-36 h-16 text-2xl font-semibold px-5 py-4"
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
                  onChange={(e) => {
                    const numValue = Number(e.target.value)
                    if (!isNaN(numValue)) {
                      updateField("height", numValue)
                    }
                  }}
                  onBlur={(e) => {
                    const value = Number(e.target.value)
                    if (isNaN(value)) {
                      clampField("height", constraints.height.min)
                    } else {
                      clampField("height", value)
                    }
                  }}
                  onClick={(e) => {
                    const target = e.target as HTMLInputElement
                    target.select()
                  }}
                  className="w-36 h-16 text-2xl font-semibold px-5 py-4"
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
                  onChange={(e) => {
                    const numValue = Number(e.target.value)
                    if (!isNaN(numValue)) {
                      updateField("depth", numValue)
                    }
                  }}
                  onBlur={(e) => {
                    const value = Number(e.target.value)
                    if (isNaN(value)) {
                      clampField("depth", constraints.depth.min)
                    } else {
                      clampField("depth", value)
                    }
                  }}
                  onClick={(e) => {
                    const target = e.target as HTMLInputElement
                    target.select()
                  }}
                  className="w-36 h-16 text-2xl font-semibold px-5 py-4"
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
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Top height (cm)</Label>
                  <Input
                    type="number"
                    value={config.topHeight || 0}
                    onChange={(e) => updateField("topHeight", Number(e.target.value) || 0)}
                    onFocus={(e) => e.target.select()}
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
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Top height (cm)</Label>
                  <Input
                    type="number"
                    value={config.topHeight || 0}
                    onChange={(e) => updateField("topHeight", Number(e.target.value) || 0)}
                    onFocus={(e) => e.target.select()}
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
                    onFocus={(e) => e.target.select()}
                    min="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Back height (cm)</Label>
                  <Input
                    type="number"
                    value={config.backHeight || 0}
                    onChange={(e) => updateField("backHeight", Number(e.target.value) || 0)}
                    onFocus={(e) => e.target.select()}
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
