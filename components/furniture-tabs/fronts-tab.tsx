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
import { Book as Door, RotateCcw } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"
import { calculateCompartmentsFromDividers } from "@/utils/compartment-helpers"
import type { DividerConfig } from "@/utils/compartment-helpers"
import type { FrontConfig } from "@/types/front-config"

interface CompartmentNode {
  id: string
  x: number
  y: number
  width: number
  height: number
  dividers: DividerConfig[]
}

function calculateAllCompartments(
  dimensions: { width: number; height: number },
  dividers: DividerConfig[],
): Record<string, CompartmentNode> {
  const compartments: Record<string, CompartmentNode> = {
    root: {
      id: "root",
      x: 0,
      y: 0,
      width: dimensions.width,
      height: dimensions.height,
      dividers: [],
    },
  }

  if (!dividers || dividers.length === 0) {
    return compartments
  }

  const dividersByCompartment = dividers.reduce<Record<string, DividerConfig[]>>((acc, divider) => {
    if (!acc[divider.compartmentId]) {
      acc[divider.compartmentId] = []
    }
    acc[divider.compartmentId].push(divider)
    return acc
  }, {})

  const rebuildCompartment = (compartmentId: string, compartment: CompartmentNode) => {
    const compartmentDividers = dividersByCompartment[compartmentId]
    if (!compartmentDividers || compartmentDividers.length === 0) {
      compartments[compartmentId] = { ...compartment, dividers: [] }
      return
    }

    const [divider] = compartmentDividers
    const firstChildId = `${compartmentId}-1`
    const secondChildId = `${compartmentId}-2`

    compartments[compartmentId] = { ...compartment, dividers: compartmentDividers }

    if (divider.type === "horizontal") {
      const splitY = compartment.y + compartment.height * divider.position

      compartments[firstChildId] = {
        id: firstChildId,
        x: compartment.x,
        y: compartment.y,
        width: compartment.width,
        height: compartment.height * divider.position,
        dividers: [],
      }

      compartments[secondChildId] = {
        id: secondChildId,
        x: compartment.x,
        y: splitY,
        width: compartment.width,
        height: compartment.height * (1 - divider.position),
        dividers: [],
      }
    } else {
      const splitX = compartment.x + compartment.width * divider.position

      compartments[firstChildId] = {
        id: firstChildId,
        x: compartment.x,
        y: compartment.y,
        width: compartment.width * divider.position,
        height: compartment.height,
        dividers: [],
      }

      compartments[secondChildId] = {
        id: secondChildId,
        x: splitX,
        y: compartment.y,
        width: compartment.width * (1 - divider.position),
        height: compartment.height,
        dividers: [],
      }
    }

    rebuildCompartment(firstChildId, compartments[firstChildId])
    rebuildCompartment(secondChildId, compartments[secondChildId])
  }

  rebuildCompartment("root", compartments.root)

  return compartments
}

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
    mountingStyle: "overlay",
  })

  const rawCompartments = useMemo(
    () => calculateCompartmentsFromDividers(dimensions, existingDividers),
    [dimensions, existingDividers],
  )

  const allCompartments = useMemo(
    () => calculateAllCompartments(dimensions, existingDividers),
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

  const selectedCompartment = selectedCompartmentId ? compartments.find((c) => c.id === selectedCompartmentId) : null

  const canUseSingleDoor = (width: number) => width < 60
  const canUseDoubleDoor = (width: number) => width > 40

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
    } else if (type === "flap-up") {
      baseConfig.hingePosition = "top"
      baseConfig.openingAngle = 90
    } else if (type === "flap-down") {
      baseConfig.hingePosition = "bottom"
      baseConfig.openingAngle = 90
    }

    onFrontConfigChange(compartmentId, baseConfig)
  }

  const handleFrontConfigUpdate = (compartmentId: string, updates: Partial<FrontConfig>) => {
    const existing =
      safeFrontConfigs.find((config) => config.id === compartmentId) ||
      compartments.find((compartment) => compartment.id === compartmentId)?.config

    if (existing) {
      // Check if there are actual changes to apply
      const hasChanges = Object.entries(updates).some(([key, value]) => {
        return existing[key as keyof FrontConfig] !== value
      })

      if (!hasChanges) {
        console.log("[v0] Fronts tab - No changes detected, skipping update")
        return
      }

      // Track mounting style changes per compartment to avoid duplicates
      if (updates.mountingStyle) {
        const currentMountingStyle = existing.mountingStyle
        if (currentMountingStyle === updates.mountingStyle) {
          console.log("[v0] Fronts tab - Mounting style unchanged for compartment:", compartmentId)
          return
        }
      }

      const newConfig = { ...existing, ...updates }
      console.log("[v0] Fronts tab - Updating config for compartment:", compartmentId, newConfig)
      onFrontConfigChange(compartmentId, newConfig)
    } else {
      // Create a new config if none exists
      const newConfig: FrontConfig = {
        ...defaultFrontConfig(compartmentId),
        ...updates,
      }
      console.log("[v0] Fronts tab - Creating new config for compartment:", compartmentId, newConfig)
      onFrontConfigChange(compartmentId, newConfig)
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
        <svg
          className="w-full h-full"
          viewBox={`0 0 ${displayWidth} ${displayHeight}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <rect x="0" y="0" width={displayWidth} height={displayHeight} fill="white" stroke="#000" strokeWidth="2" />

          {existingDividers.map((divider) => {
            const parentCompartment = allCompartments[divider.compartmentId]

            if (!parentCompartment) {
              // Fallback: render at root level if parent not found
              if (divider.type === "horizontal") {
                const y = displayHeight * divider.position
                return <line key={divider.id} x1="0" y1={y} x2={displayWidth} y2={y} stroke="#000" strokeWidth="2" />
              } else {
                const x = displayWidth * divider.position
                return <line key={divider.id} x1={x} y1="0" x2={x} y2={displayHeight} stroke="#000" strokeWidth="2" />
              }
            }

            // Calculate position relative to parent compartment
            if (divider.type === "horizontal") {
              const y = (parentCompartment.y + parentCompartment.height * divider.position) * scale
              const x1 = parentCompartment.x * scale
              const x2 = (parentCompartment.x + parentCompartment.width) * scale
              return <line key={divider.id} x1={x1} y1={y} x2={x2} y2={y} stroke="#000" strokeWidth="2" />
            } else {
              const x = (parentCompartment.x + parentCompartment.width * divider.position) * scale
              const y1 = parentCompartment.y * scale
              const y2 = (parentCompartment.y + parentCompartment.height) * scale
              return <line key={divider.id} x1={x} y1={y1} x2={x} y2={y2} stroke="#000" strokeWidth="2" />
            }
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
                    {/* Handle */}
                    <rect
                      x={config.hingePosition === "left" ? scaledX + scaledWidth - 12 : scaledX + 8}
                      y={scaledY + scaledHeight / 2 - 15}
                      width="3"
                      height="30"
                      fill="#666"
                      className="pointer-events-none"
                    />
                    {/* Hinge indicator */}
                    <circle
                      cx={config.hingePosition === "left" ? scaledX + 5 : scaledX + scaledWidth - 5}
                      cy={scaledY + scaledHeight / 4}
                      r="2"
                      fill="#999"
                      className="pointer-events-none"
                    />
                  </>
                )}

                {config.type === "double-door" && (
                  <>
                    {/* Left door */}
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
                    {/* Right door */}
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
                    {/* Left handle */}
                    <rect
                      x={scaledX + scaledWidth / 2 - 8}
                      y={scaledY + scaledHeight / 2 - 15}
                      width="3"
                      height="30"
                      fill="#666"
                      className="pointer-events-none"
                    />
                    {/* Right handle */}
                    <rect
                      x={scaledX + scaledWidth / 2 + 5}
                      y={scaledY + scaledHeight / 2 - 15}
                      width="3"
                      height="30"
                      fill="#666"
                      className="pointer-events-none"
                    />
                    {/* Hinge indicators */}
                    <circle
                      cx={scaledX + 5}
                      cy={scaledY + scaledHeight / 4}
                      r="2"
                      fill="#999"
                      className="pointer-events-none"
                    />
                    <circle
                      cx={scaledX + scaledWidth - 5}
                      cy={scaledY + scaledHeight / 4}
                      r="2"
                      fill="#999"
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

                {config.type === "flap-up" && (
                  <>
                    <rect
                      x={scaledX + 2}
                      y={scaledY + 2}
                      width={scaledWidth - 4}
                      height={scaledHeight * 0.4}
                      fill="white"
                      stroke="#333"
                      strokeWidth="1"
                      className="pointer-events-none"
                    />
                    {/* Hinge at top */}
                    <line
                      x1={scaledX + 4}
                      y1={scaledY + 4}
                      x2={scaledX + scaledWidth - 4}
                      y2={scaledY + 4}
                      stroke="#999"
                      strokeWidth="2"
                      className="pointer-events-none"
                    />
                    {/* Handle at bottom */}
                    <rect
                      x={scaledX + scaledWidth / 2 - 10}
                      y={scaledY + scaledHeight * 0.4 - 6}
                      width="20"
                      height="3"
                      fill="#666"
                      className="pointer-events-none"
                    />
                  </>
                )}

                {config.type === "flap-down" && (
                  <>
                    <rect
                      x={scaledX + 2}
                      y={scaledY + scaledHeight - scaledHeight * 0.4}
                      width={scaledWidth - 4}
                      height={scaledHeight * 0.4 - 2}
                      fill="white"
                      stroke="#333"
                      strokeWidth="1"
                      className="pointer-events-none"
                    />
                    {/* Hinge at bottom */}
                    <line
                      x1={scaledX + 4}
                      y1={scaledY + scaledHeight - 4}
                      x2={scaledX + scaledWidth - 4}
                      y2={scaledY + scaledHeight - 4}
                      stroke="#999"
                      strokeWidth="2"
                      className="pointer-events-none"
                    />
                    {/* Handle at top */}
                    <rect
                      x={scaledX + scaledWidth / 2 - 10}
                      y={scaledY + scaledHeight - scaledHeight * 0.4 + 3}
                      width="20"
                      height="3"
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

              <div className="relative bg-white rounded flex items-center justify-center">
                {renderFrontsStructure()}
              </div>
            </div>
          </div>

          <p className="text-xs text-gray-500 text-center mt-3">Click on a compartment to configure its front</p>
        </CardContent>
      </Card>

      {selectedCompartment ? (
        <Card>
          <CardHeader>
            <div className="bg-blue-50 p-3 rounded-md">
              <h3 className="text-sm font-medium text-blue-800">
                Compartment {selectedCompartment.id.split("-").slice(1).join(",")}
              </h3>
              <p className="text-xs text-blue-700">Width: {selectedCompartment.width.toFixed(1)} cm</p>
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

                <div
                  className={`flex items-center space-x-2 p-3 border rounded-lg transition-colors ${
                    canUseSingleDoor(selectedCompartment.width)
                      ? "hover:bg-gray-50 cursor-pointer"
                      : "opacity-50 cursor-not-allowed bg-gray-50"
                  }`}
                >
                  <RadioGroupItem
                    value="single-door"
                    id="single-door"
                    disabled={!canUseSingleDoor(selectedCompartment.width)}
                  />
                  <Label
                    htmlFor="single-door"
                    className={`flex-1 ${canUseSingleDoor(selectedCompartment.width) ? "cursor-pointer" : "cursor-not-allowed"}`}
                  >
                    <div className="flex items-center gap-2">
                      <Door className="w-6 h-6" />
                      <div>
                        <span className="font-medium text-sm">Single Door</span>
                        <p className="text-xs text-gray-500">
                          {canUseSingleDoor(selectedCompartment.width)
                            ? "Left or right hinged"
                            : "Width must be less than 60 cm"}
                        </p>
                      </div>
                    </div>
                  </Label>
                </div>

                <div
                  className={`flex items-center space-x-2 p-3 border rounded-lg transition-colors ${
                    canUseDoubleDoor(selectedCompartment.width)
                      ? "hover:bg-gray-50 cursor-pointer"
                      : "opacity-50 cursor-not-allowed bg-gray-50"
                  }`}
                >
                  <RadioGroupItem
                    value="double-door"
                    id="double-door"
                    disabled={!canUseDoubleDoor(selectedCompartment.width)}
                  />
                  <Label
                    htmlFor="double-door"
                    className={`flex-1 ${canUseDoubleDoor(selectedCompartment.width) ? "cursor-pointer" : "cursor-not-allowed"}`}
                  >
                    <div className="flex items-center gap-2">
                      <div className="flex">
                        <Door className="w-5 h-6" />
                        <Door className="w-5 h-6" />
                      </div>
                      <div>
                        <span className="font-medium text-sm">Double Door</span>
                        <p className="text-xs text-gray-500">
                          {canUseDoubleDoor(selectedCompartment.width)
                            ? "Two doors, center opening"
                            : "Width must be more than 40 cm"}
                        </p>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                  <RadioGroupItem value="flap-up" id="flap-up" />
                  <Label htmlFor="flap-up" className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 border-2 border-current rounded-sm flex items-end justify-center pb-0.5">
                        <div className="w-4 h-0.5 bg-current" />
                      </div>
                      <div>
                        <span className="font-medium text-sm">Flap Up</span>
                        <p className="text-xs text-gray-500">Opens upward with gas struts</p>
                      </div>
                    </div>
                  </Label>
                </div>

                <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 transition-colors">
                  <RadioGroupItem value="flap-down" id="flap-down" />
                  <Label htmlFor="flap-down" className="flex-1 cursor-pointer">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 border-2 border-current rounded-sm flex items-start justify-center pt-0.5">
                        <div className="w-4 h-0.5 bg-current" />
                      </div>
                      <div>
                        <span className="font-medium text-sm">Flap Down</span>
                        <p className="text-xs text-gray-500">Opens downward</p>
                      </div>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {(selectedCompartment.config.type === "flap-up" || selectedCompartment.config.type === "flap-down") && (
              <>
                <Separator />
                <div className="bg-blue-50 p-3 rounded-md">
                  <p className="text-sm text-blue-800">
                    <strong>Flap Configuration:</strong> This compartment has a{" "}
                    {selectedCompartment.config.type === "flap-up" ? "upward" : "downward"} opening flap.
                    {selectedCompartment.config.type === "flap-up" && " Gas struts will be added for smooth operation."}
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium mb-3 block">Mounting Style</Label>
                  <RadioGroup
                    value={selectedCompartment.config.mountingStyle}
                    onValueChange={(value) => {
                      if (selectedCompartmentId && value !== selectedCompartment.config.mountingStyle) {
                        handleFrontConfigUpdate(selectedCompartmentId, { mountingStyle: value as "overlay" | "inset" })
                      }
                    }}
                    className="grid grid-cols-2 gap-3"
                  >
                    <Label
                      htmlFor="flap-overlay"
                      className={`relative p-3 border-2 rounded-lg text-center transition-colors cursor-pointer block ${
                        selectedCompartment.config.mountingStyle === "overlay"
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <RadioGroupItem value="overlay" id="flap-overlay" className="sr-only" />
                      <span className="text-sm font-medium">Overlay</span>
                      <p className="text-xs text-gray-500">Covers frame edges</p>
                    </Label>

                    <Label
                      htmlFor="flap-inset"
                      className={`relative p-3 border-2 rounded-lg text-center transition-colors cursor-pointer block ${
                        selectedCompartment.config.mountingStyle === "inset"
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <RadioGroupItem value="inset" id="flap-inset" className="sr-only" />
                      <span className="text-sm font-medium">Inset</span>
                      <p className="text-xs text-gray-500">Fits within frame</p>
                    </Label>
                  </RadioGroup>
                </div>
              </>
            )}

            {(selectedCompartment.config.type === "single-door" ||
              selectedCompartment.config.type === "double-door") && (
              <>
                <Separator />

                <div>
                  <Label className="text-sm font-medium mb-3 block">Mounting Style</Label>
                  <RadioGroup
                    value={selectedCompartment.config.mountingStyle}
                    onValueChange={(value) => {
                      console.log(
                        "[v0] Fronts tab - Mounting style clicked:",
                        value,
                        "current:",
                        selectedCompartment.config.mountingStyle,
                      )
                      if (selectedCompartmentId && value !== selectedCompartment.config.mountingStyle) {
                        console.log("[v0] Fronts tab - Applying mounting style change to:", value)
                        handleFrontConfigUpdate(selectedCompartmentId, { mountingStyle: value as "overlay" | "inset" })
                      }
                    }}
                    className="grid grid-cols-2 gap-3"
                  >
                    <Label
                      htmlFor="overlay"
                      className={`relative p-3 border-2 rounded-lg text-center transition-colors cursor-pointer block ${
                        selectedCompartment.config.mountingStyle === "overlay"
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <RadioGroupItem value="overlay" id="overlay" className="sr-only" />
                      <div className="flex justify-center mb-1">
                        <svg width="32" height="24" viewBox="0 0 32 24" className="border-2 border-current rounded">
                          <rect
                            x="2"
                            y="2"
                            width="28"
                            height="20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                          <rect x="0" y="0" width="32" height="24" fill="none" stroke="currentColor" strokeWidth="2" />
                        </svg>
                      </div>
                      <span className="text-sm font-medium">Overlay</span>
                      <p className="text-xs text-gray-500">Covers frame edges</p>
                    </Label>

                    <Label
                      htmlFor="inset"
                      className={`relative p-3 border-2 rounded-lg text-center transition-colors cursor-pointer block ${
                        selectedCompartment.config.mountingStyle === "inset"
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <RadioGroupItem value="inset" id="inset" className="sr-only" />
                      <div className="flex justify-center mb-1">
                        <svg width="32" height="24" viewBox="0 0 32 24" className="border-2 border-current rounded">
                          <rect x="0" y="0" width="32" height="24" fill="none" stroke="currentColor" strokeWidth="2" />
                          <rect
                            x="4"
                            y="4"
                            width="24"
                            height="16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                        </svg>
                      </div>
                      <span className="text-sm font-medium">Inset</span>
                      <p className="text-xs text-gray-500">Fits within frame</p>
                    </Label>
                  </RadioGroup>
                </div>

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
                      {selectedCompartment.config.type === "double-door" && (
                        <SelectItem value="both">Both Sides</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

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
