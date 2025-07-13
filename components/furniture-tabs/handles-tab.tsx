"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Settings, Grip, Circle } from "lucide-react"

interface HandleConfig {
  type: "none" | "bar" | "knob" | "edge" | "rail" | "bow" | "shell"
  material: "stainless-steel" | "black-steel" | "brass" | "chrome" | "wood" | "leather"
  color: string
  size: "small" | "medium" | "large"
  position: "center" | "top" | "bottom"
  spacing?: number
}

interface HandlesTabProps {
  globalHandleConfig: HandleConfig
  individualHandleConfigs: Record<string, HandleConfig>
  useGlobalHandles: boolean
  onGlobalHandleConfigChange: (config: HandleConfig) => void
  onIndividualHandleConfigChange: (compartmentId: string, config: HandleConfig) => void
  onUseGlobalHandlesChange: (useGlobal: boolean) => void
  shelfCount: number
  columnCount: number
  frontConfigs: any[]
}

export function HandlesTab({
  globalHandleConfig,
  individualHandleConfigs,
  useGlobalHandles,
  onGlobalHandleConfigChange,
  onIndividualHandleConfigChange,
  onUseGlobalHandlesChange,
  shelfCount,
  columnCount,
  frontConfigs,
}: HandlesTabProps) {
  const [selectedCompartment, setSelectedCompartment] = useState<string | null>(null)

  // Generate compartment grid (only those with fronts)
  const compartments = []
  for (let row = 0; row <= shelfCount; row++) {
    for (let col = 0; col <= columnCount; col++) {
      const id = `compartment-${row}-${col}`
      const frontConfig = frontConfigs.find((c) => c.id === id)

      // Only include compartments that have fronts
      if (frontConfig && frontConfig.type !== "none") {
        compartments.push({
          id,
          row,
          col,
          frontType: frontConfig.type,
          handleConfig: useGlobalHandles ? globalHandleConfig : individualHandleConfigs[id] || globalHandleConfig,
        })
      }
    }
  }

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

  const materialColors = {
    "stainless-steel": "#C0C0C0",
    "black-steel": "#2C2C2C",
    brass: "#B5A642",
    chrome: "#E8E8E8",
    wood: "#8B4513",
    leather: "#654321",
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
                  <Badge variant="secondary">{compartments.length} with fronts</Badge>
                </div>

                {compartments.length > 0 ? (
                  <div
                    className="grid gap-2 mx-auto"
                    style={{
                      gridTemplateColumns: `repeat(${columnCount + 1}, 1fr)`,
                      maxWidth: "400px",
                    }}
                  >
                    {compartments.map((compartment) => (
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
                          {compartment.row},{compartment.col}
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
                            <Label className="text-sm font-medium mb-2 block">Position</Label>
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
                          </div>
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
                <Badge variant="outline">{compartments.length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">With Handles:</span>
                <Badge variant="outline">{compartments.filter((c) => c.handleConfig.type !== "none").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">No Handles:</span>
                <Badge variant="outline">{compartments.filter((c) => c.handleConfig.type === "none").length}</Badge>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Bar Handles:</span>
                <Badge variant="outline">{compartments.filter((c) => c.handleConfig.type === "bar").length}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Knobs:</span>
                <Badge variant="outline">{compartments.filter((c) => c.handleConfig.type === "knob").length}</Badge>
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
