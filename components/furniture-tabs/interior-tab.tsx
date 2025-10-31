"use client"

import { useCallback, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ShoppingBasket, Grid3X3, Plus } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"
import { Furniture2DStandardLayout } from "@/components/furniture-2d-base"
import { calculateCompartmentsFromDividers } from "@/utils/compartment-helpers"

interface CompartmentConfig {
  id: string
  type: "empty" | "shelves" | "drawers" | "hanging-rod" | "shoe-rack" | "pull-out-basket"
  shelfCount?: number
  drawerCount?: number
  rodHeight?: number
  hasLighting?: boolean
}

const DEFAULT_SHELF_COUNT = 2
const DEFAULT_DRAWER_COUNT = 3
const DEFAULT_ROD_HEIGHT = 170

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
      default:
        elements.push(
          <div key="empty" className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <Plus className="w-6 h-6 text-gray-400" />
          </div>,
        )
    }

    if (config.hasLighting) {
      elements.push(<div key="lighting" className="absolute top-1 right-1 w-2 h-2 bg-yellow-400 rounded-full" />)
    }

    return elements
  }

  const renderCompartmentsWithDividers = () => {
    return (
      <div className="relative w-full h-full">
        {/* Render visual dividers */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 160 400" preserveAspectRatio="none">
          {corpusDividers.map((divider) => {
            // Find the compartment that contains this divider
            const parentCompartment = compartments.find((comp) => {
              // Check if this compartment or its parent contains the divider
              return (
                divider.compartmentId === comp.id ||
                divider.compartmentId.startsWith(comp.id.split("-").slice(0, -1).join("-")) ||
                comp.id.startsWith(divider.compartmentId)
              )
            })

            if (!parentCompartment) return null

            // Calculate the actual compartment bounds that this divider applies to
            let compartmentX = 0,
              compartmentY = 0,
              compartmentWidth = dimensions.width,
              compartmentHeight = dimensions.height

            // For dividers with specific compartmentIds, find the correct bounds
            if (divider.compartmentId !== "root") {
              // Find all compartments that could be the parent
              const allCompartments = calculateCompartmentsFromDividers(
                dimensions,
                corpusDividers.filter((d) => d.id !== divider.id),
              )
              const targetCompartment = allCompartments.find((c) => c.id === divider.compartmentId)

              if (targetCompartment) {
                compartmentX = targetCompartment.x
                compartmentY = targetCompartment.y
                compartmentWidth = targetCompartment.width
                compartmentHeight = targetCompartment.height
              }
            }

            // Scale to SVG coordinates
            const scaledX = (compartmentX / dimensions.width) * 160
            const scaledY = (compartmentY / dimensions.height) * 400
            const scaledWidth = (compartmentWidth / dimensions.width) * 160
            const scaledHeight = (compartmentHeight / dimensions.height) * 400

            if (divider.type === "vertical") {
              const lineX = scaledX + scaledWidth * divider.position
              return (
                <line
                  key={divider.id}
                  x1={lineX}
                  y1={scaledY}
                  x2={lineX}
                  y2={scaledY + scaledHeight}
                  stroke="#666"
                  strokeWidth="2"
                />
              )
            } else {
              const lineY = scaledY + scaledHeight * divider.position
              return (
                <line
                  key={divider.id}
                  x1={scaledX}
                  y1={lineY}
                  x2={scaledX + scaledWidth}
                  y2={lineY}
                  stroke="#666"
                  strokeWidth="2"
                />
              )
            }
          })}
        </svg>

        {/* Render compartments */}
        {compartments.map((compartment) => {
          return (
            <div
              key={compartment.id}
              className="absolute border border-gray-300 cursor-pointer hover:bg-blue-50 transition-colors"
              style={{
                left: `${(compartment.x / dimensions.width) * 100}%`,
                top: `${(compartment.y / dimensions.height) * 100}%`,
                width: `${(compartment.width / dimensions.width) * 100}%`,
                height: `${(compartment.height / dimensions.height) * 100}%`,
              }}
              onClick={() => handleCompartmentClick(compartment.id)}
            >
              {renderCompartmentInterior(compartment.config)}
            </div>
          )
        })}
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
          <CardTitle className="text-lg flex items-center gap-2">
            <Grid3X3 className="w-5 h-5" />
            Compartment Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-medium">Interior Layout</h3>
                <p className="text-sm text-gray-600">Click on compartments to customize their interior</p>
              </div>
              <Badge variant="secondary">{totalCompartments} compartments</Badge>
            </div>

            <Furniture2DStandardLayout
              title=""
              instructions=""
              dimensions={dimensions}
              stats={stats}
              showStats={false}
              className="relative bg-gray-50 rounded-lg p-4 pt-0"
            >
              {renderCompartmentsWithDividers()}
            </Furniture2DStandardLayout>
          </div>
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
                const config = activeCompartment?.config ?? sanitizeConfig(createBaseConfig(selectedCompartmentForConfig, "empty"))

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

                    <Separator />

                    <div className="flex items-center justify-between">
                      <div>
                        <Label className="text-sm font-medium">LED Lighting</Label>
                        <p className="text-xs text-gray-500">Add interior lighting to this compartment</p>
                      </div>
                      <Switch
                        checked={config.hasLighting || false}
                        onCheckedChange={(checked) => updateConfig({ hasLighting: checked })}
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-4">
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

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Interior Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Empty:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "empty").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Shelves:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "shelves").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Drawers:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "drawers").length}</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Hanging:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "hanging-rod").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Shoe Racks:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.type === "shoe-rack").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">With Lighting:</span>
                <Badge variant="outline">{compartments.filter((c) => c.config.hasLighting).length}</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
