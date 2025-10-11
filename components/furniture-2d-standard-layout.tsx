"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"

interface Furniture2DStandardLayoutProps {
  title?: string
  instructions?: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  children?: React.ReactNode
  onReset?: () => void
  stats?: {
    horizontal: number
    vertical: number
    compartments: number
    baseType: string
  }
  className?: string
  containerClassName?: string
  showStats?: boolean
  baseConfig?: {
    type: string
    height: number
  }
  bevelConfig?: {
    bevel: "without" | "left" | "right" | "back"
    leftSideHeight?: number
    rightSideHeight?: number
    topHeight?: number
    backHeight?: number
    backDepthUpper?: number
  }
}

export function Furniture2DStandardLayout({
  title = "Structure Layout",
  instructions = "Click compartments to divide • Drag dividers to adjust",
  dimensions,
  children,
  onReset,
  stats = {
    horizontal: 0,
    vertical: 0,
    compartments: 1,
    baseType: "standard",
  },
  className,
  containerClassName,
  showStats = true,
  baseConfig,
  bevelConfig,
}: Furniture2DStandardLayoutProps) {
  // Calculate base height
  const baseHeight = baseConfig && baseConfig.type !== "standard" ? baseConfig.height : 0
  const baseHeightDisplay = (baseHeight / dimensions.height) * 400
  return (
    <div className={cn("p-6 pt-0", className)}>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium">{title}</h3>
            <p className="text-xs text-gray-500">{instructions}</p>
          </div>
          {onReset && (
            <Button variant="outline" size="sm" className="flex items-center gap-1 bg-transparent" onClick={onReset}>
              <RotateCcw className="w-3 h-3" />
              Reset
            </Button>
          )}
        </div>

        {/* 2D Visualization Container */}
        <div className="p-4 bg-white border rounded-lg">
          <div className="relative" style={{ paddingTop: "30px", paddingLeft: "60px" }}>
            {/* Width dimension label */}
            <div
              className="absolute text-xs text-blue-600 font-medium"
              style={{
                left: "60px",
                top: "10px",
                width: "160px",
                textAlign: "center",
              }}
            >
              {dimensions.width} cm
            </div>

            {/* Height dimension label */}
            <div
              className="absolute text-xs text-blue-600 font-medium"
              style={{
                left: "10px",
                top: "30px",
                height: "400px",
                display: "flex",
                alignItems: "center",
              }}
            >
              <div className="transform -rotate-90 whitespace-nowrap">{dimensions.height} cm</div>
            </div>

            {/* Main furniture container */}
            <div
              className={cn("relative bg-white select-none", containerClassName)}
              style={{
                width: "160px",
                height: "400px",
                cursor: "crosshair",
              }}
            >
              {/* Container borders with bevel support */}
              <div className="absolute bg-white" style={{ left: "0px", top: "0px", width: "160px", height: "400px" }}>
                {/* Furniture outline with bevel support */}
                <svg
                  className="absolute pointer-events-none"
                  style={{
                    left: 0,
                    top: 0,
                    width: "160px",
                    height: "400px",
                    zIndex: 1,
                  }}
                >
                  {(() => {
                    if (!bevelConfig || bevelConfig.bevel === "without") {
                      return (
                        <rect
                          x="0"
                          y="0"
                          width="160"
                          height="400"
                          fill="none"
                          stroke="#000000"
                          strokeWidth="2"
                        />
                      )
                    }

                    const clampHeight = (value: number | undefined) =>
                      Math.max(0, Math.min(dimensions.height, typeof value === "number" ? value : dimensions.height))

                    if (bevelConfig.bevel === "left" || bevelConfig.bevel === "right") {
                      const edgeHeight = bevelConfig.bevel === "left"
                        ? clampHeight(bevelConfig.leftSideHeight)
                        : clampHeight(bevelConfig.rightSideHeight)
                      const topHeight = clampHeight(bevelConfig.topHeight)

                      const startYDisplay = 400 - (edgeHeight / dimensions.height) * 400
                      const endYDisplay = 400 - (topHeight / dimensions.height) * 400

                      return (
                        <>
                          <polygon
                            points={`0,0 160,0 160,${endYDisplay} 0,${startYDisplay}`}
                            fill="#f3f4f6"
                            fillOpacity="0.7"
                          />
                          <polygon
                            points={`0,${startYDisplay} 0,400 160,400 160,${endYDisplay}`}
                            fill="none"
                            stroke="#000000"
                            strokeWidth="2"
                          />
                        </>
                      )
                    }

                    if (bevelConfig.bevel === "back") {
                      const backHeight = clampHeight(bevelConfig.backHeight)
                      const backDepth = Math.max(0, Math.min(dimensions.depth, bevelConfig.backDepthUpper ?? dimensions.depth))
                      const bevelStartY = 400 - (backHeight / dimensions.height) * 400
                      const bevelDepthDisplay = (backDepth / dimensions.width) * 160

                      return (
                        <>
                          <polygon
                            points={`${160 - bevelDepthDisplay},0 160,0 ${160 - bevelDepthDisplay},${bevelStartY}`}
                            fill="#f3f4f6"
                            fillOpacity="0.7"
                          />
                          <polygon
                            points={`0,0 0,400 160,400 160,0 ${160 - bevelDepthDisplay},0 ${160 - bevelDepthDisplay},${bevelStartY} 0,${bevelStartY}`}
                            fill="none"
                            stroke="#000000"
                            strokeWidth="2"
                          />
                        </>
                      )
                    }

                    return (
                      <rect
                        x="0"
                        y="0"
                        width="160"
                        height="400"
                        fill="none"
                        stroke="#000000"
                        strokeWidth="2"
                      />
                    )
                  })()}
                </svg>
                
                {/* Plinth base if present */}
                {baseHeightDisplay > 0 && (
                  <div
                    className="absolute bg-orange-400 border-t-2 border-black pointer-events-none"
                    style={{
                      left: 0,
                      top: 400 - baseHeightDisplay,
                      width: "160px",
                      height: baseHeightDisplay,
                      zIndex: 0,
                    }}
                  />
                )}

                {/* Content area */}
                <div>
                  <div
                    className="absolute transition-all cursor-pointer bg-white"
                    style={{ left: "0px", top: "0px", width: "160px", height: "400px" }}
                  >
                    {children || (
                      <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-400 pointer-events-none">
                        <div className="text-center">
                          <div className="text-gray-400 text-lg">+</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        {showStats && (
          <div className="grid grid-cols-4 gap-4 text-sm bg-gray-50 p-3 rounded-lg">
            <div className="text-center">
              <div className="font-medium text-gray-900">{stats.horizontal}</div>
              <div className="text-xs text-gray-500">Horizontal</div>
            </div>
            <div className="text-center">
              <div className="font-medium text-gray-900">{stats.vertical}</div>
              <div className="text-xs text-gray-500">Vertical</div>
            </div>
            <div className="text-center">
              <div className="font-medium text-gray-900">{stats.compartments}</div>
              <div className="text-xs text-gray-500">Compartments</div>
            </div>
            <div className="text-center">
              <div className="font-medium text-gray-900">{stats.baseType}</div>
              <div className="text-xs text-gray-500">Base Type</div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
