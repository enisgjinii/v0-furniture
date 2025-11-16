"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Book as Door, RotateCcw } from 'lucide-react'
import { useFurnitureStore } from "@/store/furniture-store"
import { calculateCompartmentsFromDividers } from "@/utils/compartment-helpers"
import type { DividerConfig } from "@/utils/compartment-helpers"
import type { FrontConfig } from "@/types/front-config"

interface FrontsTabProps {
  dimensions: { width: number; height: number; depth: number }
  shelfCount: number
  columnCount: number
  frontConfigs: FrontConfig[]
  onFrontConfigChange: (compartmentId: string, config: FrontConfig) => void
}

export function FrontsTab({ dimensions, shelfCount, columnCount, frontConfigs, onFrontConfigChange }: FrontsTabProps) {
  const [selectedCompartmentId, setSelectedCompartmentId] = useState<string | null>(null)

  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const rawDividers = selectedFurniture?.configuration?.customDividers
  const existingDividers: DividerConfig[] = Array.isArray(rawDividers) ? (rawDividers as DividerConfig[]) : []

  const safeFrontConfigs = frontConfigs || []

  const defaultFrontConfig = (id: string): FrontConfig => ({
    id,
    type: "none",
    hingeType: "standard",
    hingePosition: "left",
    openingAngle: 110,
  })

  const rawCompartments = useMemo(
    () => calculateCompartmentsFromDividers(dimensions, existingDividers),
    [dimensions, existingDividers],
  )

  const compartments = useMemo(
    () =>
      rawCompartments.map((compartment) => ({
        ...compartment,
        config: safeFrontConfigs.find((config) => config.id === compartment.id) || defaultFrontConfig(compartment.id),
      })),
    [rawCompartments, safeFrontConfigs],
  )

  const selectedCompartment = selectedCompartmentId 
    ? compartments.find(c => c.id === selectedCompartmentId)
    : null

  const handleFrontTypeChange = (compartmentId: string, type: FrontConfig["type"]) => {
    const baseConfig: FrontConfig = {
      ...defaultFrontConfig(compartmentId),
      type,
    }

    if (type === "double-door") {
      baseConfig.hingePosition = "both"
    } else if (type === "sliding-door") {
      baseConfig.hingePosition = undefined
      baseConfig.openingAngle = undefined
    }

    onFrontConfigChange(compartmentId, baseConfig)
  }

  const handleFrontConfigUpdate = (compartmentId: string, updates: Partial<FrontConfig>) => {
    const existing =
      safeFrontConfigs.find((config) => config.id === compartmentId) ||
      compartments.find((compartment) => compartment.id === compartmentId)?.config

    if (existing) {
      onFrontConfigChange(compartmentId, { ...existing, ...updates })
    }
  }

  const renderFrontsStructure = () => {
    const maxWidth = 260
    const maxHeight = 520
    const scale = Math.min(maxWidth / dimensions.width, maxHeight / dimensions.height)
    const displayWidth = dimensions.width * scale
    const displayHeight = dimensions.height * scale

    return (
      <div className="relative w-full h-full" style={{ width: displayWidth, height: displayHeight }}>
        <svg className="w-full h-full" viewBox={`0 0 ${displayWidth} ${displayHeight}`} preserveAspectRatio="xMidYMid meet">
          {/* Furniture outline */}
          <rect
            x="0"
            y="0"
            width={displayWidth}
            height={displayHeight}
            fill="white"
            stroke="#000"
            strokeWidth="2"
          />
          
          {/* Dividers */}
          {existingDividers.map((divider) => {
            // For root-level dividers
            if (divider.compartmentId === 'root') {
              if (divider.type === 'horizontal') {
                const y = displayHeight * divider.position
                return (
                  <line
                    key={divider.id}
                    x1="0"
                    y1={y}
                    x2={displayWidth}
                    y2={y}
                    stroke="#000"
                    strokeWidth="1"
                  />
                )
              } else {
                const x = displayWidth * divider.position
                return (
                  <line
                    key={divider.id}
                    x1={x}
                    y1="0"
                    x2={x}
                    y2={displayHeight}
                    stroke="#000"
                    strokeWidth="1"
                  />
                )
              }
            }
            
            // For nested dividers - find the parent compartment
            const parentCompartment = rawCompartments.find(c => c.id === divider.compartmentId)
            if (parentCompartment) {
              const scaledX = (parentCompartment.x / dimensions.width) * displayWidth
              const scaledY = (parentCompartment.y / dimensions.height) * displayHeight
              const scaledWidth = (parentCompartment.width / dimensions.width) * displayWidth
              const scaledHeight = (parentCompartment.height / dimensions.height) * displayHeight
              
              if (divider.type === 'horizontal') {
                const y = scaledY + scaledHeight * divider.position
                return (
                  <line
                    key={divider.id}
                    x1={scaledX}
                    y1={y}
                    x2={scaledX + scaledWidth}
                    y2={y}
                    stroke="#000"
                    strokeWidth="1"
                  />
                )
              } else {
                const x = scaledX + scaledWidth * divider.position
                return (
                  <line
                    key={divider.id}
                    x1={x}
                    y1={scaledY}
                    x2={x}
                    y2={scaledY + scaledHeight}
                    stroke="#000"
                    strokeWidth="1"
                  />
                )
              }
            }
            
            return null
          })}

          {/* Compartments */}
          {compartments.map((compartment) => {
            const { config } = compartment
            const isSelected = selectedCompartmentId === compartment.id

            const scaledX = (compartment.x / dimensions.width) * displayWidth
            const scaledY = (compartment.y / dimensions.height) * displayHeight
            const scaledWidth = (compartment.width / dimensions.width) * displayWidth
            const scaledHeight = (compartment.height / dimensions.height) * displayHeight

            return (
              <g key={compartment.id}>
                {/* Selectable compartment area */}
                <rect
                  x={scaledX}
                  y={scaledY}
                  width={scaledWidth}
                  height={scaledHeight}
                  fill={isSelected ? "rgba(59, 130, 246, 0.1)" : "transparent"}
                  stroke={isSelected ? "#3b82f6" : "transparent"}
                  strokeWidth="2"
                  className="cursor-pointer hover:fill-blue-50/50 hover:stroke-blue-300 transition-all"
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedCompartmentId(compartment.id)
                  }}
                />

                {config.type === "none" && (
                  <text
                    x={scaledX + scaledWidth / 2}
                    y={scaledY + scaledHeight / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="24"
                    fill="#9ca3af"
                    className="pointer-events-none"
                  >
                    +
                  </text>
                )}

                {/* Front visualizations */}
                {config.type === "single-door" && (
                  <>
                    <rect
                      x={scaledX + 2}
                      y={scaledY + 2}
                      width={scaledWidth - 4}
                      height={scaledHeight - 4}
                      fill="white"
                      stroke="#333"
                      strokeWidth="1"
                      className="pointer-events-none"
                    />
                    <rect
                      x={scaledX + scaledWidth - 12}
                      y={scaledY + scaledHeight / 2 - 15}
                      width="3"
                      height="30"
                      fill="#666"
                      className="pointer-events-none"
                    />
                  </>
                )}

                {config.type === "double-door" && (
                  <>
                    <rect
                      x={scaledX + 2}
                      y={scaledY + 2}
                      width={scaledWidth / 2 - 3}
                      height={scaledHeight - 4}
                      fill="white"
                      stroke="#333"
                      strokeWidth="1"
                      className="pointer-events-none"
                    />
                    <rect
                      x={scaledX + scaledWidth / 2 + 1}
                      y={scaledY + 2}
                      width={scaledWidth / 2 - 3}
                      height={scaledHeight - 4}
                      fill="white"
                      stroke="#333"
                      strokeWidth="1"
                      className="pointer-events-none"
                    />
                    <rect
                      x={scaledX + scaledWidth / 2 - 8}
                      y={scaledY + scaledHeight / 2 - 15}
                      width="3"
                      height="30"
                      fill="#666"
                      className="pointer-events-none"
                    />
                    <rect
                      x={scaledX + scaledWidth / 2 + 5}
                      y={scaledY + scaledHeight / 2 - 15}
                      width="3"
                      height="30"
                      fill="#666"
                      className="pointer-events-none"
                    />
                  </>
                )}

                {config.type === "sliding-door" && (
                  <>
                    <rect
                      x={scaledX + 2}
                      y={scaledY + 2}
                      width={scaledWidth - 4}
                      height={scaledHeight - 4}
                      fill="white"
                      stroke="#333"
                      strokeWidth="1"
                      className="pointer-events-none"
                    />
                    <line
                      x1={scaledX + 2}
                      y1={scaledY + 2}
                      x2={scaledX + scaledWidth - 2}
                      y2={scaledY + 2}
                      stroke="#999"
                      strokeWidth="2"
                      className="pointer-events-none"
                    />
                    <rect
                      x={scaledX + scaledWidth - 8}
                      y={scaledY + scaledHeight / 2 - 15}
                      width="3"
                      height="30"
                      fill="#666"
                      className="pointer-events-none"
                    />
                  </>
                )}
              </g>
            )
          })}
        </svg>
      </div>
    )
  }

  const handleReset = () => {
    compartments.forEach((comp) => {
      onFrontConfigChange(comp.id, defaultFrontConfig(comp.id))
    })
    setSelectedCompartmentId(null)
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Door className="w-5 h-5" />
              Front Configuration
            </CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={handleReset}
              className="flex items-center gap-1 bg-transparent"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative mx-auto max-w-full" style={{ width: "fit-content" }}>
            {/* Width label */}
            <div className="text-center mb-2">
              <span className="text-sm font-medium text-blue-600">{dimensions.width} cm</span>
            </div>

            {/* Main container with height label */}
            <div className="flex items-center gap-2">
              {/* Height label */}
              <div className="flex items-center" style={{ writingMode: "vertical-lr", transform: "rotate(180deg)" }}>
                <span className="text-sm font-medium text-blue-600">{dimensions.height} cm</span>
              </div>

              <div className="relative bg-white rounded border-2 border-gray-300 flex items-center justify-center">
                {renderFrontsStructure()}
              </div>
            </div>
          </div>

          <p className="text-xs text-gray-500 text-center mt-3">
            Click on a compartment to configure its front
          </p>
        </CardContent>
      </Card>

      {selectedCompartment ? (
        <Card>
          <CardHeader>
            <div className="bg-blue-50 p-3 rounded-md">
              <h3 className="text-sm font-medium text-blue-800">
                Compartment {selectedCompartment.id.split("-").slice(1).join(",")}
              </h3>
              <p className="text-xs text-blue-700">Configure this compartment's front</p>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium mb-3 block">Door Type</Label>
              <RadioGroup 
                value={selectedCompartment.config.type} 
                onValueChange={(value) => handleFrontTypeChange(selectedCompartmentId!, value as FrontConfig["type"])}
                className="flex flex-col space-y-2"
              >
                <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                  <RadioGroupItem value="none" id="none" />
                  <Label htmlFor="none" className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 border border-dashed border-gray-400 rounded" />
                      <div>
                        <span className="font-medium text-sm">No Front</span>
                        <p className="text-xs text-gray-500">Open compartment</p>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                  <RadioGroupItem value="single-door" id="single-door" />
                  <Label htmlFor="single-door" className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Door className="w-6 h-6" />
                      <div>
                        <span className="font-medium text-sm">Single Door</span>
                        <p className="text-xs text-gray-500">Left or right hinged</p>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                  <RadioGroupItem value="double-door" id="double-door" />
                  <Label htmlFor="double-door" className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <div className="flex">
                        <Door className="w-5 h-6" />
                        <Door className="w-5 h-6" />
                      </div>
                      <div>
                        <span className="font-medium text-sm">Double Door</span>
                        <p className="text-xs text-gray-500">Two doors, center opening</p>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                  <RadioGroupItem value="sliding-door" id="sliding-door" />
                  <Label htmlFor="sliding-door" className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 border-2 border-current rounded-sm relative">
                        <div className="absolute inset-0 border border-current rounded-sm transform translate-x-0.5"></div>
                      </div>
                      <div>
                        <span className="font-medium text-sm">Sliding Door</span>
                        <p className="text-xs text-gray-500">Space-saving slide</p>
                      </div>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {selectedCompartment.config.type !== "none" && (
              <>
                <Separator />

                {selectedCompartment.config.type === "single-door" && (
                  <div>
                    <Label className="text-sm font-medium mb-3 block">Door Opening Direction</Label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleFrontConfigUpdate(selectedCompartmentId!, { hingePosition: "left" })}
                        className={`p-3 border-2 rounded-lg text-center transition-colors ${
                          selectedCompartment.config.hingePosition === "left"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex justify-center mb-1">
                          <div className="w-8 h-6 border-2 border-current rounded-sm relative">
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-current rounded-l-sm"></div>
                          </div>
                        </div>
                        <span className="text-sm font-medium">Left Hinge</span>
                        <p className="text-xs text-gray-500">Opens to the right</p>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleFrontConfigUpdate(selectedCompartmentId!, { hingePosition: "right" })}
                        className={`p-3 border-2 rounded-lg text-center transition-colors ${
                          selectedCompartment.config.hingePosition === "right"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex justify-center mb-1">
                          <div className="w-8 h-6 border-2 border-current rounded-sm relative">
                            <div className="absolute right-0 top-0 bottom-0 w-1 bg-current rounded-r-sm"></div>
                          </div>
                        </div>
                        <span className="text-sm font-medium">Right Hinge</span>
                        <p className="text-xs text-gray-500">Opens to the left</p>
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <Label className="text-sm font-medium mb-2 block">Hinge Type</Label>
                  <Select
                    value={selectedCompartment.config.hingeType}
                    onValueChange={(value) =>
                      handleFrontConfigUpdate(selectedCompartmentId!, {
                        hingeType: value as FrontConfig["hingeType"],
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="standard">Standard Hinge</SelectItem>
                      <SelectItem value="soft-close">Soft Close</SelectItem>
                      <SelectItem value="push-to-open">Push to Open</SelectItem>
                      <SelectItem value="tip-on">Tip-On (Touch)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {selectedCompartment.config.type !== "sliding-door" && (
                  <div>
                    <Label className="text-sm font-medium mb-2 block">Hinge Position</Label>
                    <Select
                      value={selectedCompartment.config.hingePosition}
                      onValueChange={(value) =>
                        handleFrontConfigUpdate(selectedCompartmentId!, {
                          hingePosition: value as FrontConfig["hingePosition"],
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="left">Left Side</SelectItem>
                        <SelectItem value="right">Right Side</SelectItem>
                        {selectedCompartment.config.type === "double-door" && <SelectItem value="both">Both Sides</SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {selectedCompartment.config.type !== "sliding-door" && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="text-sm font-medium">Opening Angle</Label>
                      <Badge variant="secondary">{selectedCompartment.config.openingAngle || 110}°</Badge>
                    </div>
                    <Slider
                      value={[selectedCompartment.config.openingAngle || 110]}
                      onValueChange={(value) =>
                        handleFrontConfigUpdate(selectedCompartmentId!, { openingAngle: value[0] })
                      }
                      min={90}
                      max={180}
                      step={5}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>90°</span>
                      <span>135°</span>
                      <span>180°</span>
                    </div>
                  </div>
                )}

                <Separator />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleFrontTypeChange(selectedCompartmentId!, "none")}
                  >
                    Remove Front
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      compartments.forEach((comp) => {
                        onFrontConfigChange(comp.id, { ...selectedCompartment.config, id: comp.id })
                      })
                    }}
                  >
                    Apply to All
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500 mb-2">No compartment selected</p>
          <p className="text-xs text-gray-400">Click on a compartment above to configure its front</p>
        </div>
      )}
    </div>
  )
}
