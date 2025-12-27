"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Settings, Grip, Circle } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"
import { calculateCompartmentsFromDividers } from "@/utils/compartment-helpers"
import type { DividerConfig } from "@/utils/compartment-helpers"
import type { FrontConfig } from "@/types/front-config"
import type { HandleConfig } from "@/types/handle-config"

interface HandlesTabProps {
  globalHandleConfig: HandleConfig
  individualHandleConfigs: Record<string, HandleConfig>
  useGlobalHandles: boolean
  onGlobalHandleConfigChange: (config: HandleConfig) => void
  onIndividualHandleConfigChange: (compartmentId: string, config: HandleConfig) => void
  onUseGlobalHandlesChange: (useGlobal: boolean) => void
  columnCount: number
  frontConfigs: FrontConfig[]
  dimensions: {
    width: number
    height: number
    depth: number
  }
}

export function HandlesTab({
  globalHandleConfig,
  individualHandleConfigs,
  useGlobalHandles,
  onGlobalHandleConfigChange,
  onIndividualHandleConfigChange,
  onUseGlobalHandlesChange,
  columnCount,
  frontConfigs,
  dimensions,
}: HandlesTabProps) {
  const [selectedCompartment, setSelectedCompartment] = useState<string | null>(null)

  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const rawDividers = selectedFurniture?.configuration?.customDividers
  const customDividers: DividerConfig[] = Array.isArray(rawDividers) ? (rawDividers as DividerConfig[]) : []

  const compartments = useMemo(
    () => calculateCompartmentsFromDividers(dimensions, customDividers),
    [dimensions, customDividers],
  )

  const tolerance = 0.1

  const uniqueSortedValues = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b)
    return sorted.reduce((acc: number[], value) => {
      if (acc.length === 0) {
        acc.push(value)
        return acc
      }
      const last = acc[acc.length - 1]
      if (Math.abs(last - value) > tolerance) {
        acc.push(value)
      }
      return acc
    }, [])
  }

  const columnPositions = useMemo(() => uniqueSortedValues(compartments.map((comp) => comp.x)), [compartments])
  const rowPositions = useMemo(() => uniqueSortedValues(compartments.map((comp) => comp.y)), [compartments])

  const frontConfigMap = useMemo(() => {
    const map = new Map<string, FrontConfig>()
    for (const config of frontConfigs || []) {
      if (config?.id) {
        map.set(config.id, config)
      }
    }
    return map
  }, [frontConfigs])

  const compartmentsWithFronts = useMemo(() => {
    const results = compartments
      .map((compartment) => {
        const frontConfig = frontConfigMap.get(compartment.id)
        if (!frontConfig || frontConfig.type === "none") {
          return null
        }

        const rowIndex = rowPositions.findIndex((y) => Math.abs(y - compartment.y) <= tolerance)
        const colIndex = columnPositions.findIndex((x) => Math.abs(x - compartment.x) <= tolerance)

        const handleConfig = useGlobalHandles
          ? globalHandleConfig
          : individualHandleConfigs[compartment.id] || globalHandleConfig

        return {
          id: compartment.id,
          row: rowIndex === -1 ? 0 : rowIndex,
          col: colIndex === -1 ? 0 : colIndex,
          frontType: frontConfig.type,
          handleConfig,
        }
      })
      .filter(
        (
          entry,
        ): entry is {
          id: string
          row: number
          col: number
          frontType: FrontConfig["type"]
          handleConfig: HandleConfig
        } => entry !== null,
      )

    return results.sort((a, b) => (a.row === b.row ? a.col - b.col : a.row - b.row))
  }, [
    compartments,
    frontConfigMap,
    globalHandleConfig,
    individualHandleConfigs,
    useGlobalHandles,
    rowPositions,
    columnPositions,
  ])

  const gridColumnCount = columnPositions.length || Math.max(columnCount + 1, 1)
  const gridTemplateColumns = `repeat(${gridColumnCount}, minmax(0, 1fr))`

  // Generate compartment grid (only those with fronts)
  const handleGlobalConfigChange = (updates: Partial<HandleConfig>) => {
    onGlobalHandleConfigChange({ ...globalHandleConfig, ...updates })
  }

  const handleIndividualConfigChange = (compartmentId: string, updates: Partial<HandleConfig>) => {
    const existing = individualHandleConfigs[compartmentId] || globalHandleConfig
    onIndividualHandleConfigChange(compartmentId, { ...existing, ...updates })
  }

  const getHandleIcon = (type: HandleConfig["type"]) => {
    switch (type) {
      case "bar":
        return <Grip className="w-4 h-4" />
      case "knob":
        return <Circle className="w-4 h-4" />
      case "edge":
        return <div className="w-4 h-1 bg-current rounded" />
      case "rail":
        return <div className="w-4 h-0.5 bg-current" />
      case "bow":
        return <div className="w-4 h-3 border-2 border-current rounded-full border-b-transparent" />
      case "shell":
        return <div className="w-4 h-3 bg-current rounded-t-full" />
      default:
        return <div className="w-4 h-4 border border-dashed border-gray-400 rounded" />
    }
  }

  const getHandleColor = (type: HandleConfig["type"]) => {
    if (type === "none") return "bg-gray-100 border-gray-300 text-gray-600"
    return "bg-blue-100 border-blue-300 text-blue-800"
  }

  const materialColors: Record<string, string> = {
    "stainless-steel": "#C0C0C0",
    "black-steel": "#2C2C2C",
    brass: "#B5A642",
    chrome: "#E8E8E8",
    wood: "#8B4513",
    leather: "#654321",
  }

  // Material properties for 3D rendering
  const materialProperties: Record<string, { metalness: number; roughness: number }> = {
    "stainless-steel": { metalness: 0.8, roughness: 0.2 },
    "black-steel": { metalness: 0.7, roughness: 0.3 },
    brass: { metalness: 0.9, roughness: 0.15 },
    chrome: { metalness: 0.95, roughness: 0.1 },
    wood: { metalness: 0.0, roughness: 0.7 },
    leather: { metalness: 0.0, roughness: 0.8 },
  }

  return (
    <div className="space-y-6">
      {/* Global vs Individual Toggle */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Handle Configuration Mode
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Use Global Handle Settings</Label>
              <p className="text-xs text-gray-500 mt-1">Apply the same handle configuration to all compartments</p>
            </div>
            <Switch checked={useGlobalHandles} onCheckedChange={onUseGlobalHandlesChange} />
          </div>
        </CardContent>
      </Card>

      {/* Global Handle Configuration */}
      {useGlobalHandles && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Global Handle Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium mb-2 block">Handle Type</Label>
              <Select
                value={globalHandleConfig.type}
                onValueChange={(value) => handleGlobalConfigChange({ type: value as HandleConfig["type"] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Handle</SelectItem>
                  <SelectItem value="bar">Bar Handle</SelectItem>
                  <SelectItem value="knob">Knob</SelectItem>
                  <SelectItem value="edge">Edge Handle</SelectItem>
                  <SelectItem value="rail">Rail Handle</SelectItem>
                  <SelectItem value="bow">Bow Handle</SelectItem>
                  <SelectItem value="shell">Shell Handle</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {globalHandleConfig.type !== "none" && (
              <>
                <div>
                  <Label className="text-sm font-medium mb-2 block">Material</Label>
                  <Select
                    value={globalHandleConfig.material}
                    onValueChange={(value) =>
                      handleGlobalConfigChange({
                        material: value as HandleConfig["material"],
                        color: materialColors[value as keyof typeof materialColors],
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="stainless-steel">Stainless Steel</SelectItem>
                      <SelectItem value="black-steel">Black Steel</SelectItem>
                      <SelectItem value="brass">Brass</SelectItem>
                      <SelectItem value="chrome">Chrome</SelectItem>
                      <SelectItem value="wood">Wood</SelectItem>
                      <SelectItem value="leather">Leather</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-sm font-medium mb-2 block">Size</Label>
                  <Select
                    value={globalHandleConfig.size}
                    onValueChange={(value) => handleGlobalConfigChange({ size: value as HandleConfig["size"] })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="large">Large</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-sm font-medium mb-2 block">Position</Label>
                  <Select
                    value={globalHandleConfig.position}
                    onValueChange={(value) => handleGlobalConfigChange({ position: value as HandleConfig["position"] })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="center">Center</SelectItem>
                      <SelectItem value="top">Top</SelectItem>
                      <SelectItem value="bottom">Bottom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {globalHandleConfig.type === "bar" && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label className="text-sm font-medium">Handle Length</Label>
                      <Badge variant="secondary">{globalHandleConfig.spacing || 128}mm</Badge>
                    </div>
                    <Slider
                      value={[globalHandleConfig.spacing || 128]}
                      onValueChange={(value) => handleGlobalConfigChange({ spacing: value[0] })}
                      min={64}
                      max={320}
                      step={32}
                      className="w-full"
                    />
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Individual Handle Configuration */}
      {!useGlobalHandles && (
        <>
          {/* Compartment Grid */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Individual Handle Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Configure handles for each compartment individually</span>
                  <Badge variant="secondary">{compartmentsWithFronts.length} with fronts</Badge>
                </div>

                {compartmentsWithFronts.length > 0 ? (
                  <div
                    className="grid gap-2 mx-auto"
                    style={{ gridTemplateColumns: gridTemplateColumns, maxWidth: "min(400px, 100%)" }}
                  >
                    {compartmentsWithFronts.map((compartment) => (
                      <div
                        key={compartment.id}
                        className={`
                          relative aspect-square border-2 rounded-lg p-2 cursor-pointer transition-all
                          ${getHandleColor(compartment.handleConfig.type)}
                          ${selectedCompartment === compartment.id ? "ring-2 ring-blue-500" : ""}
                          hover:shadow-md
                        `}
                        onClick={() => setSelectedCompartment(compartment.id)}
                      >
                        <div className="flex flex-col items-center justify-center h-full">
                          {getHandleIcon(compartment.handleConfig.type)}
                          <span className="text-xs mt-1 text-center">
                            {compartment.handleConfig.type === "none"
                              ? "No Handle"
                              : compartment.handleConfig.type.replace("-", " ")}
                          </span>
                        </div>

                        {/* Material indicator */}
                        {compartment.handleConfig.type !== "none" && (
                          <div
                            className="absolute top-1 right-1 w-3 h-3 rounded-full border border-white"
                            style={{ backgroundColor: compartment.handleConfig.color }}
                          />
                        )}

                        {/* Position label */}
                        <div className="absolute -top-2 -left-2 bg-white border border-gray-300 rounded px-1 text-xs">
                          {compartment.row + 1},{compartment.col + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No compartments with fronts found.</p>
                    <p className="text-sm">Add doors in the Fronts tab first.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Selected Compartment Configuration */}
          {selectedCompartment && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  Configure Handle {selectedCompartment.split("-").slice(1).join(",")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(() => {
                  const config = individualHandleConfigs[selectedCompartment] || globalHandleConfig

                  return (
                    <>
                      <div>
                        <Label className="text-sm font-medium mb-2 block">Handle Type</Label>
                        <Select
                          value={config.type}
                          onValueChange={(value) =>
                            handleIndividualConfigChange(selectedCompartment, { type: value as HandleConfig["type"] })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No Handle</SelectItem>
                            <SelectItem value="bar">Bar Handle</SelectItem>
                            <SelectItem value="knob">Knob</SelectItem>
                            <SelectItem value="edge">Edge Handle</SelectItem>
                            <SelectItem value="rail">Rail Handle</SelectItem>
                            <SelectItem value="bow">Bow Handle</SelectItem>
                            <SelectItem value="shell">Shell Handle</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {config.type !== "none" && (
                        <>
                          <div>
                            <Label className="text-sm font-medium mb-2 block">Material</Label>
                            <Select
                              value={config.material}
                              onValueChange={(value) =>
                                handleIndividualConfigChange(selectedCompartment, {
                                  material: value as HandleConfig["material"],
                                  color: materialColors[value as keyof typeof materialColors],
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="stainless-steel">Stainless Steel</SelectItem>
                                <SelectItem value="black-steel">Black Steel</SelectItem>
                                <SelectItem value="brass">Brass</SelectItem>
                                <SelectItem value="chrome">Chrome</SelectItem>
                                <SelectItem value="wood">Wood</SelectItem>
                                <SelectItem value="leather">Leather</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label className="text-sm font-medium mb-2 block">Size</Label>
                            <Select
                              value={config.size}
                              onValueChange={(value) =>
                                handleIndividualConfigChange(selectedCompartment, {
                                  size: value as HandleConfig["size"],
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="small">Small</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="large">Large</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label className="text-sm font-medium mb-2 block">Vertical Position</Label>
                            <Select
                              value={config.position}
                              onValueChange={(value) =>
                                handleIndividualConfigChange(selectedCompartment, {
                                  position: value as HandleConfig["position"],
                                })
                              }
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="center">Center</SelectItem>
                                <SelectItem value="top">Top</SelectItem>
                                <SelectItem value="bottom">Bottom</SelectItem>
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-gray-500 mt-1">
                              Handle is automatically positioned on the opposite side of the hinge
                            </p>
                          </div>

                          {config.type === "bar" && (
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <Label className="text-sm font-medium">Handle Length</Label>
                                <Badge variant="secondary">{config.spacing || 128}mm</Badge>
                              </div>
                              <Slider
                                value={[config.spacing || 128]}
                                onValueChange={(value) =>
                                  handleIndividualConfigChange(selectedCompartment, { spacing: value[0] })
                                }
                                min={64}
                                max={320}
                                step={32}
                                className="w-full"
                              />
                            </div>
                          )}
                        </>
                      )}

                      <Separator />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleIndividualConfigChange(selectedCompartment, globalHandleConfig)}
                        >
                          Use Global
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleIndividualConfigChange(selectedCompartment, { ...config, type: "none" })}
                        >
                          Remove Handle
                        </Button>
                      </div>
                    </>
                  )
                })()}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Drawer & Flap Handles Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Grip className="w-5 h-5" />
            Drawer & Flap Handles
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <p className="text-sm text-gray-600">
              Handles for drawers and flaps are configured in the Interior tab when you select those options.
            </p>
            <div className="bg-blue-50 p-3 rounded-md">
              <p className="text-sm text-blue-800">
                <strong>Drawer handles:</strong> Automatically centered horizontally, positioned near the top of each
                drawer front.
              </p>
            </div>
            <div className="bg-green-50 p-3 rounded-md">
              <p className="text-sm text-green-800">
                <strong>Flap handles:</strong> Positioned on the edge opposite to the hinge for easy grip.
              </p>
            </div>
            <p className="text-xs text-gray-500">
              Handle type and material follow the global or individual door handle settings.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Handle Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Handle Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Fronts:</span>
                <Badge variant="outline">{compartmentsWithFronts.length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">With Handles:</span>
                <Badge variant="outline">
                  {compartmentsWithFronts.filter((c) => c.handleConfig.type !== "none").length}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">No Handles:</span>
                <Badge variant="outline">
                  {compartmentsWithFronts.filter((c) => c.handleConfig.type === "none").length}
                </Badge>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Bar Handles:</span>
                <Badge variant="outline">
                  {compartmentsWithFronts.filter((c) => c.handleConfig.type === "bar").length}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Knobs:</span>
                <Badge variant="outline">
                  {compartmentsWithFronts.filter((c) => c.handleConfig.type === "knob").length}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Configuration:</span>
                <Badge variant="outline">{useGlobalHandles ? "Global" : "Individual"}</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
