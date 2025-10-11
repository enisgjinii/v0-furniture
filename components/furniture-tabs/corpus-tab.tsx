"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Furniture2DStructureVisualizer } from "@/components/furniture-2d-structure-visualizer"
import { Package, Grid3X3, Palette, Ruler, Settings } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"
import { Button } from "@/components/ui/button"
import { getHardwareComponentsByType, type HardwareComponent } from "@/utils/hardware-components-service"
import { Badge } from "@/components/ui/badge"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, useGLTF } from "@react-three/drei"
import { Suspense } from "react"
import type { BaseConfig } from "@/components/furniture-tabs/base-tab"
import type { BevelConfig } from "@/types/furniture-types"

type BaseType = BaseConfig["type"]

type DividerConfig = {
  id: string
  type: "horizontal" | "vertical"
  position: number
  compartmentId: string
}

interface CorpusTabProps {
  furnitureType: string
  baseConfig: BaseConfig
  onBaseConfigChange: (config: BaseConfig) => void
  shelfCount: number
  onShelfCountChange: (count: number) => void
  columnCount: number
  onColumnCountChange: (count: number) => void
  hasMountingStrip: boolean
  onMountingStripChange: (hasMountingStrip: boolean) => void
  dimensions: {
    width: number
    height: number
    depth: number
  }
  bevelConfig?: BevelConfig
  onCustomDividersChange?: (
    dividers: Array<{
      id: string
      type: "horizontal" | "vertical"
      position: number
      compartmentId: string
    }>,
  ) => void
}

function LegModelPreview({ modelUrl, height = 100 }: { modelUrl?: string; height?: number }) {
  // Quick client-side existence check: avoid passing a 404 URL into useGLTF which
  // causes the GLTFLoader to emit an uncaught error. We do a lightweight HEAD
  // request and render a placeholder if the model is missing.
  const [available, setAvailable] = useState<boolean | null>(null)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let mounted = true
    if (!modelUrl || !modelUrl.endsWith(".glb")) {
      setAvailable(false)
      return
    }

    // Try a HEAD request first (faster when supported), fall back to GET on failure.
    const check = async () => {
      try {
        const res = await fetch(modelUrl, { method: "HEAD" })
        if (!mounted) return
        if (res.ok) {
          setAvailable(true)
        } else {
          // Some hosts don't support HEAD; try GET as fallback
          const res2 = await fetch(modelUrl, { method: "GET" })
          setAvailable(res2.ok)
        }
      } catch (err) {
        if (!mounted) return
        setAvailable(false)
      }
    }

    check()

    return () => {
      mounted = false
    }
  }, [modelUrl])

  if (!available || loadError) {
    return (
      <div className="w-20 h-20 bg-gray-100 rounded-md flex items-center justify-center">
        <Package className="w-8 h-8 text-gray-400" />
      </div>
    )
  }

  return (
    <div className="w-20 h-20 bg-gray-50 rounded-md overflow-hidden">
      <Canvas camera={{ position: [0, 0, 3], fov: 50 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <Suspense fallback={null}>
          {modelUrl && <LegModel url={modelUrl} onError={() => setLoadError(true)} />}
        </Suspense>
        <OrbitControls enableZoom={false} enablePan={false} />
      </Canvas>
    </div>
  )
}

function LegModel({ url, onError }: { url: string; onError?: () => void }) {
  try {
    const { scene } = useGLTF(url)
    return <primitive object={scene} scale={[0.8, 0.8, 0.8]} />
  } catch (error) {
    console.error("Error loading leg model:", url, error)
    onError?.()
    return null
  }
}

export function CorpusTab({
  furnitureType,
  baseConfig,
  onBaseConfigChange,
  shelfCount,
  onShelfCountChange,
  columnCount,
  onColumnCountChange,
  hasMountingStrip,
  onMountingStripChange,
  dimensions,
  bevelConfig,
  onCustomDividersChange,
}: CorpusTabProps) {
  // Get existing custom dividers from the furniture store
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const existingDividers = selectedFurniture?.configuration?.customDividers || []

  // Initialize divisions from existing custom dividers if available
  const [divisions, setDivisions] = useState<DividerConfig[]>([])

  // State to track which base option is expanded
  const [expandedOption, setExpandedOption] = useState<BaseType | null>(null)

  // State to store hardware leg components
  const [legComponents, setLegComponents] = useState<HardwareComponent[]>([])
  const [loadingLegs, setLoadingLegs] = useState(false)

  const [selectedLegComponent, setSelectedLegComponent] = useState<HardwareComponent | null>(null)

  useEffect(() => {
    const fetchLegComponents = async () => {
      if (expandedOption === "legs") {
        setLoadingLegs(true)
        try {
          const legs = await getHardwareComponentsByType("leg")
          setLegComponents(legs)

          if (baseConfig.selectedLegId) {
            const selected = legs.find((leg) => leg.id === baseConfig.selectedLegId)
            setSelectedLegComponent(selected || null)
          }
        } catch (error) {
          console.error("Failed to fetch leg components:", error)
        } finally {
          setLoadingLegs(false)
        }
      }
    }

    fetchLegComponents()
  }, [expandedOption, baseConfig.selectedLegId])

  const handleDivisionAdd = (_type: "horizontal" | "vertical") => {
    // Visualizer manages divider creation internally and will emit updated
    // divider collections via onDividersChange. No direct state update needed here.
  }

  const handleDivisionMove = (_id: string, _newPosition: number) => {
    // Movement is reflected through onDividersChange events emitted by the visualizer.
  }

  const handleDivisionRemove = (_id: string) => {
    // Removal is handled within the visualizer; state stays in sync via onDividersChange.
  }

  const handleCustomDividersChange = (dividers: DividerConfig[]) => {
    setDivisions(dividers)
    onCustomDividersChange?.(dividers)
  }

  const handleBaseTypeChange = (type: BaseType) => {
    onBaseConfigChange({
      ...baseConfig,
      type,
      height: type === "standard" ? 0 : type === "legs" ? 15 : type === "plinth" ? 10 : type === "wall-mounted" ? 0 : 5,
    })
    setExpandedOption(expandedOption === type ? null : type)
  }

  const handleBaseHeightChange = (height: number) => {
    onBaseConfigChange({
      ...baseConfig,
      height,
    })
  }

  const handleLegStyleChange = (legStyle: string) => {
    onBaseConfigChange({
      ...baseConfig,
      legStyle,
    })
  }

  const handleLegColorChange = (legColor: string) => {
    onBaseConfigChange({
      ...baseConfig,
      legColor,
    })
  }

  const handleAdjustableFeetChange = (hasAdjustableFeet: boolean) => {
    onBaseConfigChange({
      ...baseConfig,
      hasAdjustableFeet,
    })
  }

  // Handler for selecting hardware leg components
  const handleLegComponentSelect = (legId: string) => {
    const selectedLeg = legComponents.find((leg) => leg.id === legId)
    setSelectedLegComponent(selectedLeg || null)

    console.log("[v0] Selecting leg component:", {
      legId,
      selectedLeg: selectedLeg?.name,
      currentBaseConfig: baseConfig,
    })

    const newBaseConfig = {
      ...baseConfig,
      selectedLegId: legId,
      furnitureLegId: legId,
      legStyle: "furniture-leg",
      height: selectedLeg?.dimensions?.height || baseConfig.height,
      legColor: selectedLeg?.color || baseConfig.legColor,
    }

    console.log("[v0] New baseConfig after leg selection:", newBaseConfig)

    onBaseConfigChange(newBaseConfig)
  }

  return (
    <div className="space-y-6">
      {/* 2D Structure Visualizer */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Grid3X3 className="w-5 h-5" />
            Structure Layout
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Furniture2DStructureVisualizer
            dimensions={dimensions}
            shelfCount={shelfCount}
            columnCount={columnCount}
            divisions={divisions}
            onDivisionAdd={handleDivisionAdd}
            onDivisionMove={handleDivisionMove}
            onDivisionRemove={handleDivisionRemove}
            onDividersChange={handleCustomDividersChange}
            baseConfig={baseConfig}
            existingDividers={existingDividers}
            bevelConfig={bevelConfig}
          />
        </CardContent>
      </Card>

      {/* Base Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="w-5 h-5" />
            Base Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="mb-3 block text-sm font-medium">Base Options</Label>
            <div className="space-y-2">
              {/* No Base Option */}
              <div>
                <Button
                  variant={baseConfig.type === "standard" ? "default" : "outline"}
                  size="sm"
                  className={`w-full justify-start text-sm ${
                    baseConfig.type === "standard" ? "bg-blue-600 hover:bg-blue-700" : ""
                  }`}
                  onClick={() => handleBaseTypeChange("standard")}
                >
                  No base
                </Button>
              </div>

              {/* Legs Option */}
              <div>
                <Button
                  variant={baseConfig.type === "legs" ? "default" : "outline"}
                  size="sm"
                  className={`w-full justify-start text-sm ${
                    baseConfig.type === "legs" ? "bg-blue-600 hover:bg-blue-700" : ""
                  }`}
                  onClick={() => handleBaseTypeChange("legs")}
                >
                  Legs
                </Button>

                {expandedOption === "legs" && (
                  <div className="mt-2 ml-4 p-3 bg-gray-50 rounded-md space-y-4">
                    {loadingLegs ? (
                      <div className="text-xs text-gray-500">Loading leg options...</div>
                    ) : legComponents.length > 0 ? (
                      <div>
                        <Label className="text-xs font-medium mb-3 block flex items-center gap-1">
                          <Package className="w-3 h-3" />
                          Available Hardware Legs
                        </Label>
                        <div className="grid grid-cols-1 gap-3">
                          {legComponents.map((leg) => (
                            <div
                              key={leg.id}
                              className={`p-3 border rounded-lg cursor-pointer transition-all ${
                                baseConfig.selectedLegId === leg.id
                                  ? "border-blue-500 bg-blue-50"
                                  : "border-gray-200 hover:border-gray-300"
                              }`}
                              onClick={() => handleLegComponentSelect(leg.id)}
                            >
                              <div className="flex gap-3 mb-2">
                                <LegModelPreview modelUrl={leg.model_3d_url} height={leg.dimensions?.height} />
                                <div className="flex-1">
                                  <div className="flex justify-between items-start">
                                    <div>
                                      <h4 className="text-sm font-medium">{leg.name}</h4>
                                      <p className="text-xs text-gray-500 mt-1">{leg.description}</p>
                                    </div>
                                    <Badge variant="secondary" className="text-xs">
                                      ${leg.price}
                                    </Badge>
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap gap-2 mt-2">
                                {leg.dimensions?.height && (
                                  <Badge variant="outline" className="text-xs flex items-center gap-1">
                                    <Ruler className="w-3 h-3" />
                                    {leg.dimensions.height}mm
                                  </Badge>
                                )}

                                {leg.color && (
                                  <Badge variant="outline" className="text-xs flex items-center gap-1">
                                    <Palette className="w-3 h-3" />
                                    {leg.color}
                                  </Badge>
                                )}

                                {leg.adjustment_range && (
                                  <Badge variant="outline" className="text-xs flex items-center gap-1">
                                    <Settings className="w-3 h-3" />±{leg.adjustment_range}mm
                                  </Badge>
                                )}

                                {leg.available_colors && leg.available_colors.length > 1 && (
                                  <Badge variant="outline" className="text-xs">
                                    {leg.available_colors.length} colors
                                  </Badge>
                                )}

                                {leg.height_variants && leg.height_variants.length > 1 && (
                                  <Badge variant="outline" className="text-xs">
                                    {leg.height_variants.length} heights
                                  </Badge>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        {selectedLegComponent && (
                          <div className="mt-4 p-3 bg-white border rounded-lg">
                            <div className="flex gap-4 mb-4">
                              <div className="w-32 h-32 bg-gray-50 rounded-md overflow-hidden">
                                <Canvas camera={{ position: [0, 0, 4], fov: 50 }}>
                                  <ambientLight intensity={0.6} />
                                  <directionalLight position={[10, 10, 5]} intensity={1} />
                                  <pointLight position={[-10, -10, -5]} intensity={0.3} />
                                  <Suspense fallback={null}>
                                    {selectedLegComponent.model_3d_url &&
                                    selectedLegComponent.model_3d_url.endsWith(".glb") ? (
                                      <LegModel url={selectedLegComponent.model_3d_url} onError={() => {
                                        console.error("Failed to load leg model:", selectedLegComponent.model_3d_url)
                                      }} />
                                    ) : (
                                      <mesh>
                                        <cylinderGeometry args={[0.2, 0.2, 1, 8]} />
                                        <meshStandardMaterial color="#888888" />
                                      </mesh>
                                    )}
                                  </Suspense>
                                  <OrbitControls enableZoom={true} enablePan={false} />
                                </Canvas>
                              </div>
                              <div className="flex-1">
                                <Label className="text-xs font-medium mb-3 block">
                                  Customize: {selectedLegComponent.name}
                                </Label>
                                <p className="text-xs text-gray-600 mb-2">{selectedLegComponent.description}</p>
                                {selectedLegComponent.specifications && (
                                  <div className="text-xs text-gray-500">
                                    <strong>Specifications:</strong> {selectedLegComponent.specifications}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Height variants */}
                            {selectedLegComponent.height_variants &&
                              selectedLegComponent.height_variants.length > 1 && (
                                <div className="mb-3">
                                  <Label className="text-xs font-medium mb-2 block flex items-center gap-1">
                                    <Ruler className="w-3 h-3" />
                                    Height Options
                                  </Label>
                                  <div className="flex gap-2 flex-wrap">
                                    {selectedLegComponent.height_variants.map((height) => (
                                      <Button
                                        key={height}
                                        variant={baseConfig.height === height ? "default" : "outline"}
                                        size="sm"
                                        className="text-xs"
                                        onClick={() => handleBaseHeightChange(height)}
                                      >
                                        {height}mm
                                        {selectedLegComponent.adjustment_range && (
                                          <span className="ml-1 opacity-70">
                                            (±{selectedLegComponent.adjustment_range}mm)
                                          </span>
                                        )}
                                      </Button>
                                    ))}
                                  </div>
                                </div>
                              )}

                            {/* Color variants */}
                            {selectedLegComponent.available_colors &&
                              selectedLegComponent.available_colors.length > 1 && (
                                <div className="mb-3">
                                  <Label className="text-xs font-medium mb-2 block flex items-center gap-1">
                                    <Palette className="w-3 h-3" />
                                    Color Options
                                  </Label>
                                  <div className="flex gap-2 flex-wrap">
                                    {selectedLegComponent.available_colors.map((color) => (
                                      <Button
                                        key={color}
                                        variant={baseConfig.legColor === color ? "default" : "outline"}
                                        size="sm"
                                        className="text-xs capitalize"
                                        onClick={() => handleLegColorChange(color)}
                                      >
                                        {color}
                                      </Button>
                                    ))}
                                  </div>
                                </div>
                              )}

                            {/* Adjustable feet option */}
                            {selectedLegComponent.adjustment_range && (
                              <div>
                                <Label className="text-xs font-medium mb-2 block flex items-center gap-1">
                                  <Settings className="w-3 h-3" />
                                  Adjustment Features
                                </Label>
                                <Button
                                  variant={baseConfig.hasAdjustableFeet ? "default" : "outline"}
                                  size="sm"
                                  className="text-xs"
                                  onClick={() => handleAdjustableFeetChange(!baseConfig.hasAdjustableFeet)}
                                >
                                  {baseConfig.hasAdjustableFeet ? "Adjustable Feet Enabled" : "Enable Adjustable Feet"}
                                </Button>
                                {baseConfig.hasAdjustableFeet && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    Height can be adjusted ±{selectedLegComponent.adjustment_range}mm
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-gray-500">No leg components available</div>
                    )}

                    {!selectedLegComponent && (
                      <>
                        <div>
                          <Label className="text-xs font-medium mb-2 block">Height</Label>
                          <div className="flex gap-2">
                            <Button
                              variant={baseConfig.height === 10 ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleBaseHeightChange(10)}
                            >
                              10cm
                            </Button>
                            <Button
                              variant={baseConfig.height === 15 ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleBaseHeightChange(15)}
                            >
                              15cm
                            </Button>
                            <Button
                              variant={baseConfig.height === 20 ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleBaseHeightChange(20)}
                            >
                              20cm
                            </Button>
                          </div>
                        </div>

                        <div>
                          <Label className="text-xs font-medium mb-2 block">Color</Label>
                          <div className="flex gap-2">
                            <Button
                              variant={baseConfig.legColor === "black" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("black")}
                            >
                              Black
                            </Button>
                            <Button
                              variant={baseConfig.legColor === "white" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("white")}
                            >
                              White
                            </Button>
                            <Button
                              variant={baseConfig.legColor === "chrome" ? "default" : "outline"}
                              size="sm"
                              className="text-xs"
                              onClick={() => handleLegColorChange("chrome")}
                            >
                              Chrome
                            </Button>
                          </div>
                        </div>

                        <div>
                          <Label className="text-xs font-medium mb-2 block">Adjustable Feet</Label>
                          <Button
                            variant={baseConfig.hasAdjustableFeet ? "default" : "outline"}
                            size="sm"
                            className="text-xs"
                            onClick={() => handleAdjustableFeetChange(!baseConfig.hasAdjustableFeet)}
                          >
                            {baseConfig.hasAdjustableFeet ? "Enabled" : "Disabled"}
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Plinth Base Option */}
              <div>
                <Button
                  variant={baseConfig.type === "plinth" ? "default" : "outline"}
                  size="sm"
                  className={`w-full justify-start text-sm ${
                    baseConfig.type === "plinth" ? "bg-blue-600 hover:bg-blue-700" : ""
                  }`}
                  onClick={() => handleBaseTypeChange("plinth")}
                >
                  Plinth base
                </Button>

                {expandedOption === "plinth" && (
                  <div className="mt-2 ml-4 p-3 bg-gray-50 rounded-md space-y-3">
                    <div>
                      <Label className="text-xs font-medium mb-2 block">Height Range</Label>
                      <div className="flex gap-2">
                        <Button
                          variant={baseConfig.height === 8 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(8)}
                        >
                          8cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 10 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(10)}
                        >
                          10cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 12 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(12)}
                        >
                          12cm
                        </Button>
                        <Button
                          variant={baseConfig.height === 15 ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => handleBaseHeightChange(15)}
                        >
                          15cm
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Wall Mounted Option */}
              <div>
                <Button
                  variant={baseConfig.type === "wall-mounted" ? "default" : "outline"}
                  size="sm"
                  className={`w-full justify-start text-sm ${
                    baseConfig.type === "wall-mounted" ? "bg-blue-600 hover:bg-blue-700" : ""
                  }`}
                  onClick={() => handleBaseTypeChange("wall-mounted")}
                >
                  Wall mounted
                </Button>

                {expandedOption === "wall-mounted" && (
                  <div className="mt-2 ml-4 p-3 bg-gray-50 rounded-md space-y-3">
                    <div>
                      <Label className="text-xs font-medium mb-2 block">Mounting Options</Label>
                      <div className="space-y-2">
                        <div className="text-xs text-gray-600">
                          • Hidden wall brackets included
                        </div>
                        <div className="text-xs text-gray-600">
                          • Requires wall studs for mounting
                        </div>
                        <div className="text-xs text-gray-600">
                          • Recommended for cabinets up to 200cm height
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 bg-gray-50 rounded-md">
            <h3 className="text-xs font-medium mb-2 flex items-center gap-1">
              <Package className="w-3 h-3" />
              Current Selection
            </h3>
            <div className="text-xs text-gray-600 space-y-1">
              <div>
                <span className="font-medium">
                  {baseConfig.type === "standard" ? "No base" : 
                   baseConfig.type === "legs" ? "Legs" : 
                   baseConfig.type === "plinth" ? "Plinth base" :
                   baseConfig.type === "wall-mounted" ? "Wall mounted" : "Unknown"}
                </span>
                {baseConfig.height > 0 && <span> • {baseConfig.height}mm height</span>}
              </div>

              {baseConfig.type === "legs" && selectedLegComponent && (
                <div className="flex flex-wrap gap-1 mt-1">
                  <Badge variant="secondary" className="text-xs">
                    {selectedLegComponent.name}
                  </Badge>
                  {baseConfig.legColor && (
                    <Badge variant="outline" className="text-xs">
                      {baseConfig.legColor}
                    </Badge>
                  )}
                  {baseConfig.hasAdjustableFeet && selectedLegComponent.adjustment_range && (
                    <Badge variant="outline" className="text-xs">
                      ±{selectedLegComponent.adjustment_range}mm adjustable
                    </Badge>
                  )}
                </div>
              )}

              {baseConfig.type === "legs" && !selectedLegComponent && baseConfig.legColor && (
                <div>
                  <span> • {baseConfig.legColor} color</span>
                  {baseConfig.hasAdjustableFeet && <span> • Adjustable feet</span>}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
