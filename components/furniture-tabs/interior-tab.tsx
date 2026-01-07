"use client"

import { useCallback, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ShoppingBasket, Grid3X3, RotateCcw } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { useFurnitureStore } from "@/store/furniture-store"
import { calculateCompartmentsFromDividers } from "@/utils/compartment-helpers"
import { Furniture2DStructureVisualizer } from "@/components/furniture-2d-structure-visualizer"

interface CompartmentConfig {
  id: string
  type: "empty" | "shelves" | "drawers" | "hanging-rod" | "shoe-rack" | "pull-out-basket" | "clothes-lift" | "flap"
  shelfCount?: number
  drawerCount?: number
  rodHeight?: number
  hasLighting?: boolean
  flapDirection?: "up" | "down"
  clothesLiftHeight?: number
}

const DEFAULT_SHELF_COUNT = 2
const DEFAULT_DRAWER_COUNT = 3
const DEFAULT_ROD_HEIGHT = 170
const DEFAULT_CLOTHES_LIFT_HEIGHT = 100
const DEFAULT_FLAP_DIRECTION = "up"

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

const createBaseConfig = (id: string, type: CompartmentConfig["type"]): CompartmentConfig => {
  const base: CompartmentConfig = {
    id,
    type,
    hasLighting: false,
  }

  if (type === "shelves") {
    base.shelfCount = DEFAULT_SHELF_COUNT
  } else if (type === "drawers") {
    base.drawerCount = DEFAULT_DRAWER_COUNT
  } else if (type === "hanging-rod") {
    base.rodHeight = DEFAULT_ROD_HEIGHT
  } else if (type === "clothes-lift") {
    base.clothesLiftHeight = DEFAULT_CLOTHES_LIFT_HEIGHT
  } else if (type === "flap") {
    base.flapDirection = DEFAULT_FLAP_DIRECTION
  }

  return base
}

const sanitizeConfig = (config: CompartmentConfig): CompartmentConfig => {
  const sanitized: CompartmentConfig = {
    id: config.id,
    type: config.type,
    hasLighting: config.hasLighting ?? false,
  }

  switch (config.type) {
    case "shelves":
      sanitized.shelfCount = clamp(Math.round(config.shelfCount ?? DEFAULT_SHELF_COUNT), 1, 6)
      break
    case "drawers":
      sanitized.drawerCount = clamp(Math.round(config.drawerCount ?? DEFAULT_DRAWER_COUNT), 1, 8)
      break
    case "hanging-rod":
      sanitized.rodHeight = clamp(Math.round(config.rodHeight ?? DEFAULT_ROD_HEIGHT), 100, 200)
      break
    case "clothes-lift":
      sanitized.clothesLiftHeight = clamp(Math.round(config.clothesLiftHeight ?? DEFAULT_CLOTHES_LIFT_HEIGHT), 50, 150)
      break
    case "flap":
      sanitized.flapDirection = config.flapDirection ?? DEFAULT_FLAP_DIRECTION
      break
  }

  return sanitized
}

interface InteriorTabProps {
  shelfCount: number
  columnCount: number
  compartmentConfigs: CompartmentConfig[]
  onCompartmentConfigChange: (compartmentId: string, config: CompartmentConfig) => void
  dimensions: {
    width: number
    height: number
    depth: number
  }
  baseConfig?: {
    type: "standard" | "legs" | "plinth" | "floating"
    height: number
    legStyle: string
    legColor: string
    hasAdjustableFeet: boolean
  }
  bevelConfig?: {
    bevel: "without" | "left" | "right" | "back"
    leftSideHeight?: number
    rightSideHeight?: number
  }
  onCustomDividersChange?: (
    dividers: Array<{
      id: string
      type: "horizontal" | "vertical"
      position: number
      compartmentId: string
    }>,
  ) => void
}

export function InteriorTab({
  shelfCount,
  columnCount,
  compartmentConfigs,
  onCompartmentConfigChange,
  dimensions,
  baseConfig = {
    type: "standard",
    height: 0,
    legStyle: "",
    legColor: "",
    hasAdjustableFeet: false,
  },
  bevelConfig,
  onCustomDividersChange,
}: InteriorTabProps) {
  const [selectedCompartmentForConfig, setSelectedCompartmentForConfig] = useState<string | null>(null)
  const [isConfigDialogOpen, setIsConfigDialogOpen] = useState(false)

  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const corpusDividers = selectedFurniture?.configuration?.customDividers || []

  const normalizedConfigs = useMemo(() => {
    const map = new Map<string, CompartmentConfig>()
    compartmentConfigs.forEach((config) => {
      map.set(config.id, sanitizeConfig(config))
    })
    return map
  }, [compartmentConfigs])

  const compartments = useMemo(
    () =>
      calculateCompartmentsFromDividers(dimensions, corpusDividers).map((comp) => {
        const stored = normalizedConfigs.get(comp.id)
        const fallback = createBaseConfig(comp.id, stored?.type ?? "empty")
        return {
          ...comp,
          config: sanitizeConfig(stored ?? fallback),
        }
      }),
    [dimensions, corpusDividers, normalizedConfigs],
  )

  const totalCompartments = compartments.length

  const handleCompartmentClick = (compartmentId: string) => {
    setSelectedCompartmentForConfig(compartmentId)
    setIsConfigDialogOpen(true)
  }

  const handleReset = () => {
    compartments.forEach((comp) => {
      onCompartmentConfigChange(comp.id, sanitizeConfig(createBaseConfig(comp.id, "empty")))
    })
  }

  const handleCompartmentTypeChange = useCallback(
    (compartmentId: string, type: CompartmentConfig["type"]) => {
      const baseConfig = sanitizeConfig(createBaseConfig(compartmentId, type))
      const previous = normalizedConfigs.get(compartmentId)
      const nextConfig = {
        ...baseConfig,
        hasLighting: previous?.hasLighting ?? baseConfig.hasLighting ?? false,
      }
      onCompartmentConfigChange(compartmentId, nextConfig)
    },
    [normalizedConfigs, onCompartmentConfigChange],
  )

  const renderCompartmentInterior = (config: CompartmentConfig) => {
    const elements = []

    switch (config.type) {
      case "hanging-rod":
        elements.push(<div key="hanging-rod" className="absolute top-2 left-1 right-1 h-1 bg-red-500 rounded-full" />)
        break
      case "shelves":
        const shelfCount = config.shelfCount || 2
        for (let i = 0; i < shelfCount; i++) {
          const topPosition = 10 + (i * 80) / shelfCount
          elements.push(
            <div
              key={`shelf-${i}`}
              className="absolute left-1 right-1 h-0.5 bg-amber-700 rounded"
              style={{ top: `${topPosition}%` }}
            />,
          )
        }
        break
      case "drawers":
        const drawerCount = config.drawerCount || 3
        for (let i = 0; i < drawerCount; i++) {
          const topPosition = 5 + (i * 90) / drawerCount
          const height = 80 / drawerCount
          elements.push(
            <div
              key={`drawer-${i}`}
              className="absolute left-1 right-1 bg-gray-300 border border-gray-400 rounded-sm"
              style={{
                top: `${topPosition}%`,
                height: `${height}%`,
              }}
            />,
          )
        }
        break
      case "shoe-rack":
        for (let i = 0; i < 4; i++) {
          const topPosition = 15 + i * 20
          elements.push(
            <div
              key={`shoe-${i}`}
              className="absolute left-1 right-1 h-0.5 bg-gray-600 rounded"
              style={{ top: `${topPosition}%` }}
            />,
          )
        }
        break
      case "pull-out-basket":
        elements.push(
          <div key="basket" className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <ShoppingBasket className="w-6 h-6 text-gray-600" />
          </div>,
        )
        break
      case "clothes-lift":
        // Clothes lift visualization - horizontal bar with pull-down mechanism
        elements.push(
          <div key="clothes-lift" className="absolute top-3 left-2 right-2 flex flex-col items-center">
            <div className="w-full h-1 bg-gray-500 rounded-full" />
            <div className="w-0.5 h-4 bg-gray-400" />
            <div className="w-3/4 h-0.5 bg-gray-600 rounded-full" />
            <div className="text-[8px] text-gray-500 mt-1">Lift</div>
          </div>,
        )
        break
      case "flap":
        // Flap visualization - hinged panel
        const isUpFlap = config.flapDirection === "up"
        elements.push(
          <div
            key="flap"
            className={`absolute ${isUpFlap ? "top-1" : "bottom-1"} left-1 right-1 h-1/3 border-2 border-gray-400 bg-gray-100 rounded-sm flex items-center justify-center`}
          >
            <div className={`w-4 h-0.5 bg-gray-500 rounded ${isUpFlap ? "mt-auto mb-1" : "mb-auto mt-1"}`} />
          </div>,
        )
        break
      default:
        break
    }

    if (config.hasLighting) {
      elements.push(<div key="lighting" className="absolute top-1 right-1 w-2 h-2 bg-yellow-400 rounded-full" />)
    }

    return elements
  }

  const renderInteriorStructure = () => {
    const containerWidth = 260
    const containerHeight = 520

    const scaleByWidth = containerWidth / dimensions.width
    const scaleByHeight = containerHeight / dimensions.height
    const scale = Math.min(scaleByWidth, scaleByHeight)
    const displayWidth = dimensions.width * scale
    const displayHeight = dimensions.height * scale

    return (
      <div className="relative mx-auto max-w-full" style={{ width: "fit-content" }}>
        <div className="text-center mb-2">
          <span className="text-sm font-medium text-blue-600">{dimensions.width} cm</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Height label */}
          <div className="flex items-center" style={{ writingMode: "vertical-lr", transform: "rotate(180deg)" }}>
            <span className="text-sm font-medium text-blue-600">{dimensions.height} cm</span>
          </div>

          <div className="relative" style={{ width: displayWidth, height: displayHeight }}>
            <Furniture2DStructureVisualizer
              dimensions={dimensions}
              shelfCount={shelfCount}
              columnCount={columnCount}
              divisions={[]}
              onDivisionAdd={() => {}}
              onDivisionMove={() => {}}
              onDivisionRemove={() => {}}
              onDividersChange={onCustomDividersChange}
              existingDividers={corpusDividers}
              bevelConfig={bevelConfig}
              resetTrigger={0}
              showStats={false}
              showInstructions={false}
              containerSize={{ width: displayWidth, height: displayHeight }}
            />

            <div
              className="absolute pointer-events-none"
              style={{
                left: 0,
                top: 0,
                width: displayWidth,
                height: displayHeight,
              }}
            >
              {compartments.map((compartment) => {
                const left = compartment.x * scale
                const top = compartment.y * scale
                const width = compartment.width * scale
                const height = compartment.height * scale

                return (
                  <div
                    key={compartment.id}
                    className="absolute cursor-pointer hover:bg-blue-100 hover:bg-opacity-30 transition-colors pointer-events-auto"
                    style={{
                      left: `${left}px`,
                      top: `${top}px`,
                      width: `${width}px`,
                      height: `${height}px`,
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleCompartmentClick(compartment.id)
                    }}
                  >
                    <div className="relative w-full h-full pointer-events-none">
                      {renderCompartmentInterior(compartment.config)}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const stats = useMemo(
    () => ({
      horizontal: corpusDividers.filter((d) => d.type === "horizontal").length,
      vertical: corpusDividers.filter((d) => d.type === "vertical").length,
      compartments: totalCompartments,
      baseType: baseConfig?.type || "standard",
    }),
    [baseConfig?.type, corpusDividers, totalCompartments],
  )

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Grid3X3 className="w-5 h-5" />
              Compartment Configuration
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
        <CardContent className="space-y-6">
          <div className="relative mx-auto w-full flex justify-center">{renderInteriorStructure()}</div>
        </CardContent>
      </Card>

      <Dialog open={isConfigDialogOpen} onOpenChange={setIsConfigDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Configure Compartment</DialogTitle>
          </DialogHeader>
          {selectedCompartmentForConfig && (
            <div className="space-y-4">
              {(() => {
                const activeCompartment = compartments.find((comp) => comp.id === selectedCompartmentForConfig)
                const config =
                  activeCompartment?.config ?? sanitizeConfig(createBaseConfig(selectedCompartmentForConfig, "empty"))

                const updateConfig = (updates: Partial<CompartmentConfig>) => {
                  const nextConfig = sanitizeConfig({ ...config, ...updates, id: config.id })
                  onCompartmentConfigChange(config.id, nextConfig)
                }

                return (
                  <>
                    <div>
                      <Label className="text-sm font-medium mb-2 block">Interior Type</Label>
                      <Select
                        value={config.type}
                        onValueChange={(value) => {
                          handleCompartmentTypeChange(selectedCompartmentForConfig, value as CompartmentConfig["type"])
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="empty">Empty Space</SelectItem>
                          <SelectItem value="shelves">Fixed Shelves</SelectItem>
                          <SelectItem value="drawers">Drawers</SelectItem>
                          <SelectItem value="hanging-rod">Hanging Rod</SelectItem>
                          <SelectItem value="shoe-rack">Shoe Rack</SelectItem>
                          <SelectItem value="pull-out-basket">Pull-out Basket</SelectItem>
                          <SelectItem value="clothes-lift">Clothes Lift</SelectItem>
                          <SelectItem value="flap">Flap Door</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {config.type === "shelves" && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label className="text-sm font-medium">Number of Shelves</Label>
                          <Badge variant="secondary">{config.shelfCount || 2}</Badge>
                        </div>
                        <Slider
                          value={[config.shelfCount || 2]}
                          onValueChange={(value) => updateConfig({ shelfCount: value[0] })}
                          min={1}
                          max={6}
                          step={1}
                          className="w-full"
                        />
                      </div>
                    )}

                    {config.type === "drawers" && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label className="text-sm font-medium">Number of Drawers</Label>
                          <Badge variant="secondary">{config.drawerCount || 3}</Badge>
                        </div>
                        <Slider
                          value={[config.drawerCount || 3]}
                          onValueChange={(value) => updateConfig({ drawerCount: value[0] })}
                          min={1}
                          max={8}
                          step={1}
                          className="w-full"
                        />
                      </div>
                    )}

                    {config.type === "hanging-rod" && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label className="text-sm font-medium">Rod Height</Label>
                          <Badge variant="secondary">{config.rodHeight || 170}cm</Badge>
                        </div>
                        <Slider
                          value={[config.rodHeight || 170]}
                          onValueChange={(value) => updateConfig({ rodHeight: value[0] })}
                          min={100}
                          max={200}
                          step={5}
                          className="w-full"
                        />
                      </div>
                    )}

                    {config.type === "clothes-lift" && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label className="text-sm font-medium">Lift Height</Label>
                          <Badge variant="secondary">{config.clothesLiftHeight || 100}cm</Badge>
                        </div>
                        <Slider
                          value={[config.clothesLiftHeight || 100]}
                          onValueChange={(value) => updateConfig({ clothesLiftHeight: value[0] })}
                          min={50}
                          max={150}
                          step={5}
                          className="w-full"
                        />
                        <p className="text-xs text-gray-500 mt-2">
                          Pull-down clothes lift for easy access to hanging garments
                        </p>
                      </div>
                    )}

                    {config.type === "flap" && (
                      <div>
                        <Label className="text-sm font-medium mb-2 block">Flap Direction</Label>
                        <Select
                          value={config.flapDirection || "up"}
                          onValueChange={(value) => updateConfig({ flapDirection: value as "up" | "down" })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="up">Opens Upward</SelectItem>
                            <SelectItem value="down">Opens Downward</SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500 mt-2">Hinged flap door for compartment access</p>
                      </div>
                    )}

                    <Separator />

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex-1">
                        <Label className="text-sm font-medium">LED Lighting</Label>
                        <p className="text-xs text-gray-500">Add interior lighting to this compartment</p>
                      </div>
                      <Switch
                        checked={config.hasLighting ?? false}
                        onCheckedChange={(checked) => updateConfig({ hasLighting: checked })}
                        aria-label="Toggle LED lighting"
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button variant="outline" onClick={() => setIsConfigDialogOpen(false)}>
                        Close
                      </Button>
                    </div>
                  </>
                )
              })()}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
