"use client"

import type React from "react"

import { cn } from "@/lib/utils"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RotateCcw } from "lucide-react"

export interface Furniture2DBaseProps {
  dimensions: {
    width: number
    height: number
    depth: number
  }
  className?: string
  showDimensions?: boolean
  interactive?: boolean
  scale?: number
  baseConfig?: {
    type: "standard" | "legs" | "plinth" | "floating"
    height: number
    legColor?: string
  }
  children?: React.ReactNode
  onClick?: (e: React.MouseEvent) => void
}

export function Furniture2DBase({
  dimensions,
  className,
  showDimensions = true,
  interactive = false,
  scale = 1,
  baseConfig,
  children,
  onClick,
}: Furniture2DBaseProps) {
  // Calculate the aspect ratio to maintain proportions
  const aspectRatio = dimensions.width / dimensions.height

  // Calculate base height for display
  const baseHeight = baseConfig && baseConfig.type !== "standard" ? baseConfig.height : 0
  const totalHeight = dimensions.height + baseHeight
  const adjustedAspectRatio = dimensions.width / totalHeight

  return (
    <div className={cn("relative", className)}>
      {/* Dimension labels */}
      {showDimensions && (
        <>
          {/* Top dimension */}
          <div className="absolute -top-6 left-0 right-0 flex justify-center text-xs text-blue-600 font-medium">
            <span>{dimensions.width} cm</span>
          </div>
          {/* Left dimension */}
          <div className="absolute -left-8 top-0 bottom-0 flex items-center">
            <div className="transform -rotate-90 text-xs text-blue-600 font-medium whitespace-nowrap">
              {dimensions.height} cm
            </div>
          </div>
        </>
      )}

      {/* Main container with proper aspect ratio */}
      <div
        className={cn(
          "relative border-2 border-gray-800 bg-white overflow-hidden",
          interactive && "cursor-pointer hover:border-blue-500 transition-colors",
        )}
        style={{
          width: `${Math.min(400, dimensions.width * 2) * scale}px`,
          height: `${Math.min(500, totalHeight * 1.5) * scale}px`,
        }}
        onClick={onClick}
      >
        {/* Furniture body area */}
        <div
          className="absolute top-0 left-0 right-0 bg-gray-50"
          style={{
            height: `${(dimensions.height / totalHeight) * 100}%`,
          }}
        >
          {children}

          {/* Default plus icon if no children */}
          {!children && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full border-2 border-dashed border-gray-400 flex items-center justify-center">
                <Plus className="w-6 h-6 text-gray-400" />
              </div>
            </div>
          )}
        </div>

        {/* Base rendering */}
        {baseConfig && baseConfig.type !== "standard" && (
          <div
            className="absolute bottom-0 left-0 right-0"
            style={{
              height: `${(baseHeight / totalHeight) * 100}%`,
            }}
          >
            {baseConfig.type === "plinth" && <div className="w-full h-full bg-amber-800 border-t border-gray-800" />}

            {baseConfig.type === "legs" && (
              <div className="relative w-full h-full">
                {/* Render legs */}
                {Array.from({ length: Math.max(2, Math.floor(dimensions.width / 40)) }, (_, i) => {
                  const legCount = Math.max(2, Math.floor(dimensions.width / 40))
                  const legSpacing = 100 / (legCount + 1)
                  return (
                    <div
                      key={i}
                      className="absolute h-full bg-amber-800 border border-gray-800"
                      style={{
                        left: `${legSpacing * (i + 1)}%`,
                        width: "8px",
                        transform: "translateX(-50%)",
                      }}
                    />
                  )
                })}
              </div>
            )}

            {baseConfig.type === "floating" && (
              <div className="w-full h-full bg-gray-300 opacity-50 border-t border-gray-400" />
            )}
          </div>
        )}

        {/* Standard base (always show brown base) */}
        {(!baseConfig || baseConfig.type === "standard") && (
          <div className="absolute bottom-0 left-0 right-0 h-3 bg-amber-800" />
        )}
      </div>
    </div>
  )
}

interface Furniture2DStandardLayoutProps {
  title?: string
  instructions?: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  children?: React.ReactNode
  customContent?: React.ReactNode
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
}

export function Furniture2DStandardLayout({
  title = "Structure Layout",
  instructions = "Click compartments to divide • Drag dividers to adjust",
  dimensions,
  children,
  customContent,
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
}: Furniture2DStandardLayoutProps) {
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
              {/* Container borders */}
              <div className="absolute bg-white" style={{ left: "0px", top: "0px", width: "160px", height: "400px" }}>
                {/* Top border */}
                <div
                  className="absolute bg-black pointer-events-none"
                  style={{ left: "0px", top: "0px", width: "160px", height: "1px", zIndex: 1 }}
                />
                {/* Right border */}
                <div
                  className="absolute bg-black pointer-events-none"
                  style={{ left: "159px", top: "0px", width: "1px", height: "400px", zIndex: 1 }}
                />
                {/* Bottom border */}
                <div
                  className="absolute bg-black pointer-events-none"
                  style={{ left: "0px", top: "399px", width: "160px", height: "1px", zIndex: 1 }}
                />
                {/* Left border */}
                <div
                  className="absolute bg-black pointer-events-none"
                  style={{ left: "0px", top: "0px", width: "1px", height: "400px", zIndex: 1 }}
                />

                {/* Content area */}
                <div className="relative w-full h-full">
                  <div
                    className="absolute transition-all cursor-pointer bg-white"
                    style={{ left: "0px", top: "0px", width: "160px", height: "400px" }}
                  >
                    {children ||
                      (!customContent && (
                        <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-400 pointer-events-none">
                          <div className="text-center">
                            <div className="text-gray-400 text-lg">+</div>
                          </div>
                        </div>
                      ))}
                  </div>

                  {/* Custom content rendering */}
                  {customContent && (
                    <div className="absolute inset-0" style={{ width: "160px", height: "400px" }}>
                      {customContent}
                    </div>
                  )}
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
