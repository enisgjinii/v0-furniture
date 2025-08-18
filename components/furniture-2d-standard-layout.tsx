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
