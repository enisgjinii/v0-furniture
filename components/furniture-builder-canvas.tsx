"use client"

import type React from "react"
import { useRef, useState, Component, useCallback, useEffect } from "react"
import { useFurnitureStore } from "@/store/furniture-store"
import { Suspense } from "react"
import { cn } from "@/lib/utils"

import dynamic from "next/dynamic"

const Canvas = dynamic(async () => (await import("@react-three/fiber")).Canvas, { ssr: false })
const OrbitControls = dynamic(async () => (await import("@react-three/drei")).OrbitControls, { ssr: false })
const Grid = dynamic(async () => (await import("@react-three/drei")).Grid, { ssr: false })
const Environment = dynamic(async () => (await import("@react-three/drei")).Environment, { ssr: false })
const PerspectiveCamera = dynamic(async () => (await import("@react-three/drei")).PerspectiveCamera, { ssr: false })

interface MaterialProps {
  material: string
  materialColor: string
  finish: string
}

interface FurnitureBuilderCanvasProps {
  materialProps?: MaterialProps
  dimensions?: {
    width: number
    height: number
    depth: number
  }
  furnitureType?: string
  baseConfig?: {
    type: string
    height: number
    legStyle?: string
    legColor?: string
    hasAdjustableFeet?: boolean
  }
  doorsOpen?: boolean
  doorConfig?: {
    hasDoors: boolean
    type: string
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    softClose?: boolean
  }
  drawerConfig?: {
    hasDrawers: boolean
    count: number
    material?: string
    color?: string
    handleType?: string
    handleColor?: string
    softClose?: boolean
    fullExtension?: boolean
  }
  showFasteners?: boolean
  showWalls?: boolean
  customDividers?: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }>
  onSelectionChange?: (furnitureId: string | null) => void
}

class ErrorBoundary extends Component<{ children: React.ReactNode; fallback: React.ReactNode }> {
  state = { hasError: false, error: null }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error }
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Canvas rendering error:", error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }

    return this.props.children
  }
}

function ErrorFallback({ error }: { error: Error | null }) {
  return (
    <div className="w-full h-full flex items-center justify-center bg-red-50 rounded-lg p-4">
      <div className="text-center">
        <h2 className="text-lg font-bold text-red-600 mb-2">Rendering Error</h2>
        <p className="text-sm text-red-500 mb-4">
          {error?.message || "Unknown error occurred while rendering 3D view"}
        </p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Reload Page
        </button>
      </div>
    </div>
  )
}

function CanvasLoader() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-gray-50 rounded-lg">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
        <p className="text-sm text-gray-600">Loading 3D view...</p>
      </div>
    </div>
  )
}

// Room Walls Component
function RoomWalls({ showWalls }: { showWalls: boolean }) {
  if (!showWalls) return null

  const wallHeight = 3
  const roomSize = 5

  return (
    <group>
      {/* Floor */}
      <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, roomSize * 2]} />
        <meshStandardMaterial color="#f5f5f5" />
      </mesh>

      {/* Back Wall */}
      <mesh position={[0, wallHeight / 2, -roomSize]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial color="#e8e8e8" side={2} />
      </mesh>

      {/* Left Wall */}
      <mesh position={[-roomSize, wallHeight / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial color="#e8e8e8" side={2} />
      </mesh>

      {/* Right Wall */}
      <mesh position={[roomSize, wallHeight / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial color="#e8e8e8" side={2} />
      </mesh>

      {/* Front Wall (partial, with opening) */}
      <mesh position={[0, wallHeight / 2, roomSize]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[roomSize * 2, wallHeight]} />
        <meshStandardMaterial color="#e8e8e8" side={2} transparent opacity={0.3} />
      </mesh>
    </group>
  )
}

// Helper function to check if two dividers would overlap
function checkDividerOverlap(
  divider1: { type: string; position: number },
  divider2: { type: string; position: number },
  tolerance = 0.05,
): boolean {
  // Only check overlap for dividers of the same type
  if (divider1.type !== divider2.type) return false

  // Check if positions are too close (within tolerance)
  return Math.abs(divider1.position - divider2.position) < tolerance
}

// Helper function to filter out overlapping dividers
function filterOverlappingDividers(
  dividers: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }>,
): Array<{
  id: string
  type: "horizontal" | "vertical"
  position: number
  compartmentId: string
}> {
  const filtered: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }> = []

  dividers.forEach((divider) => {
    // Check if this divider overlaps with any already filtered divider
    const hasOverlap = filtered.some((existingDivider) =>
      checkDividerOverlap(
        { type: divider.type, position: divider.position },
        { type: existingDivider.type, position: existingDivider.position },
      ),
    )

    if (!hasOverlap) {
      filtered.push(divider)
    } else {
      console.log("🚫 Filtered out overlapping divider:", divider)
    }
  })

  return filtered
}

// Helper function to calculate compartment boundaries for 3D rendering
function calculateCompartmentBounds(
  compartmentId: string,
  dividers: Array<{ id: string; type: "horizontal" | "vertical"; position: number; compartmentId: string }>,
  furnitureWidth: number,
  furnitureHeight: number,
  furnitureDepth: number,
  panelThickness: number,
) {
  // Convert to meters for 3D calculations
  const width = furnitureWidth / 100
  const height = furnitureHeight / 100
  const depth = furnitureDepth / 100
  const thickness = panelThickness

  const interiorWidth = width - thickness * 2
  const interiorHeight = height - thickness * 2
  const interiorDepth = depth - thickness

  // Base bounds for root compartment in 3D space
  let bounds = {
    x: -width / 2 + thickness,
    y: -height / 2 + thickness,
    z: -depth / 2 + thickness,
    width: interiorWidth,
    height: interiorHeight,
    depth: interiorDepth,
    centerX: 0,
    centerY: 0,
    centerZ: 0,
  }

  if (compartmentId === "root") {
    return bounds
  }

  // Parse compartment path (e.g., "root-1", "root-1-2", etc.)
  const pathParts = compartmentId.split("-").slice(1) // Remove "root"

  // Traverse the compartment hierarchy
  let currentCompartmentId = "root"

  for (let i = 0; i < pathParts.length; i++) {
    const childIndex = Number.parseInt(pathParts[i])
    const parentDivider = dividers.find((d) => d.compartmentId === currentCompartmentId)

    if (!parentDivider) {
      console.warn(`No parent divider found for compartment: ${currentCompartmentId}`)
      break
    }

    if (parentDivider.type === "horizontal") {
      // Horizontal split in 2D becomes horizontal split in 3D
      // In 2D: position 0 = top, position 1 = bottom
      // In 3D: we need to match this with Y coordinates
      if (childIndex === 1) {
        // Top compartment (higher Y in 3D)
        const newHeight = bounds.height * parentDivider.position
        const newCenterY = bounds.y + bounds.height - newHeight / 2
        bounds = {
          ...bounds,
          height: newHeight,
          centerY: newCenterY,
          y: bounds.y + bounds.height - newHeight,
        }
      } else {
        // Bottom compartment (lower Y in 3D)
        const topHeight = bounds.height * parentDivider.position
        const newHeight = bounds.height * (1 - parentDivider.position)
        bounds = {
          ...bounds,
          height: newHeight,
          centerY: bounds.y + newHeight / 2,
        }
      }
    } else {
      // Vertical split - child 1 is left, child 2 is right
      if (childIndex === 1) {
        // Left compartment
        const newWidth = bounds.width * parentDivider.position
        bounds = {
          ...bounds,
          width: newWidth,
          centerX: bounds.x + newWidth / 2,
        }
      } else {
        // Right compartment
        const leftWidth = bounds.width * parentDivider.position
        const newWidth = bounds.width * (1 - parentDivider.position)
        bounds = {
          ...bounds,
          x: bounds.x + leftWidth,
          width: newWidth,
          centerX: bounds.x + leftWidth + newWidth / 2,
        }
      }
    }

    currentCompartmentId += `-${childIndex}`
  }

  return bounds
}

// Detailed Furniture Model Component with proper panels and custom dividers
function DetailedFurnitureModel({
  type,
  dimensions,
  position,
  materialColor = "#FFFFFF",
  baseConfig,
  isSelected = false,
  shelfCount = 0,
  columnCount = 0,
  customDividers = [],
}: {
  type: string
  dimensions: { width: number; height: number; depth: number }
  position: [number, number, number]
  materialColor?: string
  baseConfig?: any
  isSelected?: boolean
  shelfCount?: number
  columnCount?: number
  customDividers?: Array<{
    id: string
    type: "horizontal" | "vertical"
    position: number
    compartmentId: string
  }>
}) {
  // Convert cm to meters for 3D scene
  const width = dimensions.width / 100
  const height = dimensions.height / 100
  const depth = dimensions.depth / 100
  const panelThickness = 0.018 // 18mm panels

  const baseHeight = baseConfig?.height ? baseConfig.height / 100 : 0

  // Fix positioning - furniture should sit on ground (y=0) plus base height
  const furnitureY = baseHeight + height / 2

  // Filter out overlapping dividers
  const filteredDividers = filterOverlappingDividers(customDividers)

  console.log("🎨 DetailedFurnitureModel rendering with filtered custom dividers:", filteredDividers)

  return (
    <group position={position}>
      {/* Base/Plinth - positioned on ground */}
      {baseConfig?.type !== "standard" && baseHeight > 0 && (
        <mesh position={[0, baseHeight / 2, 0]} castShadow>
          <boxGeometry args={[width, baseHeight, depth]} />
          <meshStandardMaterial color={baseConfig.legColor || "#8B4513"} />
        </mesh>
      )}

      {/* Main furniture structure - positioned above base */}
      <group position={[0, furnitureY, 0]}>
        {/* Left side panel */}
        <mesh position={[-width / 2 + panelThickness / 2, 0, 0]} castShadow>
          <boxGeometry args={[panelThickness, height, depth]} />
          <meshStandardMaterial color={materialColor} />
        </mesh>

        {/* Right side panel */}
        <mesh position={[width / 2 - panelThickness / 2, 0, 0]} castShadow>
          <boxGeometry args={[panelThickness, height, depth]} />
          <meshStandardMaterial color={materialColor} />
        </mesh>

        {/* Top panel */}
        <mesh position={[0, height / 2 - panelThickness / 2, 0]} castShadow>
          <boxGeometry args={[width, panelThickness, depth]} />
          <meshStandardMaterial color={materialColor} />
        </mesh>

        {/* Bottom panel */}
        <mesh position={[0, -height / 2 + panelThickness / 2, 0]} castShadow>
          <boxGeometry args={[width, panelThickness, depth]} />
          <meshStandardMaterial color={materialColor} />
        </mesh>

        {/* Back panel */}
        <mesh position={[0, 0, -depth / 2 + panelThickness / 2]} castShadow>
          <boxGeometry args={[width - panelThickness * 2, height - panelThickness * 2, panelThickness]} />
          <meshStandardMaterial color={materialColor} opacity={0.9} transparent />
        </mesh>

        {/* Fixed horizontal shelves */}
        {Array.from({ length: shelfCount }, (_, i) => {
          const shelfY = -height / 2 + panelThickness + ((height - panelThickness * 2) / (shelfCount + 1)) * (i + 1)
          return (
            <mesh key={`shelf-${i}`} position={[0, shelfY, 0]} castShadow>
              <boxGeometry args={[width - panelThickness * 2, panelThickness, depth - panelThickness]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
          )
        })}

        {/* Fixed vertical dividers */}
        {Array.from({ length: columnCount }, (_, i) => {
          const dividerX = -width / 2 + panelThickness + ((width - panelThickness * 2) / (columnCount + 1)) * (i + 1)
          return (
            <mesh key={`divider-${i}`} position={[dividerX, 0, 0]} castShadow>
              <boxGeometry args={[panelThickness, height - panelThickness * 2, depth - panelThickness]} />
              <meshStandardMaterial color={materialColor} />
            </mesh>
          )
        })}

        {/* Custom dividers from 2D editor - render as proper furniture panels within compartments */}
        {filteredDividers.map((divider) => {
          console.log("🎨 Rendering custom divider:", divider)

          // Calculate the bounds of the compartment this divider belongs to
          const compartmentBounds = calculateCompartmentBounds(
            divider.compartmentId,
            filteredDividers,
            dimensions.width,
            dimensions.height,
            dimensions.depth,
            panelThickness,
          )

          if (divider.type === "horizontal") {
            // Horizontal divider within the specific compartment
            // In 2D: position 0 = top, position 1 = bottom
            // In 3D: we need to place the divider correctly within the compartment bounds
            const dividerY = compartmentBounds.y + compartmentBounds.height * (1 - divider.position)

            return (
              <mesh
                key={divider.id}
                position={[compartmentBounds.centerX, dividerY, compartmentBounds.centerZ]}
                castShadow
              >
                <boxGeometry args={[compartmentBounds.width, panelThickness, compartmentBounds.depth]} />
                <meshStandardMaterial color={materialColor} />
              </mesh>
            )
          } else {
            // Vertical divider within the specific compartment
            const dividerX = compartmentBounds.x + compartmentBounds.width * divider.position

            return (
              <mesh
                key={divider.id}
                position={[dividerX, compartmentBounds.centerY, compartmentBounds.centerZ]}
                castShadow
              >
                <boxGeometry args={[panelThickness, compartmentBounds.height, compartmentBounds.depth]} />
                <meshStandardMaterial color={materialColor} />
              </mesh>
            )
          }
        })}

        {/* Selection indicator - subtle blue glow */}
        {isSelected && (
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[width + 0.02, height + 0.02, depth + 0.02]} />
            <meshBasicMaterial color="#3b82f6" transparent opacity={0.15} />
          </mesh>
        )}
      </group>
    </group>
  )
}

export function FurnitureBuilderCanvas({
  materialProps,
  dimensions,
  furnitureType,
  baseConfig,
  doorsOpen = false,
  doorConfig,
  drawerConfig,
  showFasteners,
  showWalls = false,
  customDividers = [],
  onSelectionChange,
}: FurnitureBuilderCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const orbitControlsRef = useRef<any>(null)
  const [isDraggingFurniture, setIsDraggingFurniture] = useState(false)
  const [showGrid] = useState(true)
  const [isOver, setIsOver] = useState(false)
  const [isClient, setIsClient] = useState(false)

  // Get furniture data from store
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const updateFurnitureRotation = useFurnitureStore((state) => state.updateFurnitureRotation)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const addFurniture = useFurnitureStore((state) => state.addFurniture)

  // Set client-side flag
  useEffect(() => {
    setIsClient(true)
  }, [])

  console.log("🎨 FurnitureBuilderCanvas received custom dividers:", customDividers)

  // Handle furniture dragging state - disable camera controls during drag
  const handleFurnitureDragStart = useCallback(() => {
    setIsDraggingFurniture(true)
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enabled = false
    }
  }, [])

  const handleFurnitureDragEnd = useCallback(() => {
    setIsDraggingFurniture(false)
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enabled = true
    }
  }, [])

  // Handle drag and drop from furniture library
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "copy"
    setIsOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (!canvasRef.current?.contains(e.relatedTarget as Node)) {
      setIsOver(false)
    }
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsOver(false)

      const furnitureData = e.dataTransfer?.getData("application/json")
      if (!furnitureData) return

      try {
        const furniture = JSON.parse(furnitureData)

        // Get canvas dimensions
        const canvasRect = canvasRef.current?.getBoundingClientRect()
        if (!canvasRect) return

        // Calculate normalized position (-1 to 1)
        const x = ((e.clientX - canvasRect.left) / canvasRect.width) * 2 - 1
        const z = ((e.clientY - canvasRect.top) / canvasRect.height) * 2 - 1

        // Scale to room size (5m x 5m)
        const roomSize = 2.5
        const position: [number, number, number] = [
          x * roomSize,
          0, // Place on ground level
          z * roomSize,
        ]

        // Create new furniture item
        const newItem = {
          id: `furniture-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: furniture.type,
          position,
          rotation: [0, 0, 0] as [number, number, number],
          dimensions: {
            width: furniture.width,
            height: furniture.height,
            depth: furniture.depth,
          },
          configuration: {
            material: materialProps?.material || "premium-decor",
            materialColor: materialProps?.materialColor || "#FFFFFF",
            finish: materialProps?.finish || "matte",
            doorConfig: {
              hasDoors: ["closet", "cabinet", "sideboard", "wardrobe"].includes(furniture.type),
              type: "double",
              material: "premium-decor",
              color: "#FFFFFF",
              handleType: "bar",
              handleColor: "#C0C0C0",
              softClose: true,
            },
            drawerConfig: {
              hasDrawers: furniture.id === "wardrobe-drawers" || furniture.type === "desk",
              count: 2,
              material: "premium-decor",
              color: "#FFFFFF",
              handleType: "bar",
              handleColor: "#C0C0C0",
              softClose: true,
              fullExtension: false,
            },
            baseConfig: baseConfig || {
              type: furniture.type === "table" || furniture.type === "desk" ? "legs" : "standard",
              height: 10,
              legStyle: "square",
              legColor: "#8B4513",
              hasAdjustableFeet: false,
            },
            doorsOpen: false,
            hasMountingStrip: false,
            shelfCount: furniture.type === "bookshelf" ? 4 : 0,
            columnCount: 0,
            showFasteners: showFasteners !== undefined ? showFasteners : true,
            customDividers: [],
          },
        }

        addFurniture(newItem)
        selectFurniture(newItem.id) // Auto-select the newly added furniture
        onSelectionChange?.(newItem.id)
        console.log("Furniture placed:", newItem)
      } catch (error) {
        console.error("Error placing furniture:", error)
      }
    },
    [materialProps, baseConfig, showFasteners, addFurniture, selectFurniture, onSelectionChange],
  )

  // Handle functions
  const handleFurnitureSelect = useCallback(
    (id: string) => {
      selectFurniture(id)
      onSelectionChange?.(id)
    },
    [selectFurniture, onSelectionChange],
  )

  const handlePositionUpdate = useCallback(
    (id: string, position: [number, number, number]) => {
      updateFurniturePosition(id, position)
    },
    [updateFurniturePosition],
  )

  const handleRotationUpdate = useCallback(
    (id: string, rotation: [number, number, number]) => {
      updateFurnitureRotation(id, rotation)
    },
    [updateFurnitureRotation],
  )

  // Handle canvas click to deselect furniture
  const handleCanvasClick = useCallback(
    (e: any) => {
      // Only deselect if clicking on the ground plane or empty space
      if (e.eventObject && e.eventObject.name === "ground-plane") {
        selectFurniture("")
        onSelectionChange?.(null)
      }
    },
    [selectFurniture, onSelectionChange],
  )

  return (
    <div
      ref={canvasRef}
      className={cn(
        "relative w-full h-full rounded-lg overflow-hidden min-h-[400px] furniture-canvas-drop-zone",
        isOver ? "bg-blue-50 border-2 border-blue-400 border-dashed" : "bg-gray-50",
      )}
      tabIndex={0}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <ErrorBoundary fallback={<ErrorFallback error={null} />}>
        <Suspense fallback={<CanvasLoader />}>
          <Canvas shadows camera={{ position: [5, 5, 5], fov: 50 }} gl={{ antialias: true, alpha: false }}>
            <PerspectiveCamera makeDefault position={[5, 5, 5]} />

            {/* Lighting */}
            <ambientLight intensity={0.6} />
            <directionalLight
              position={[10, 10, 5]}
              intensity={1.0}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-far={50}
              shadow-camera-left={-10}
              shadow-camera-right={10}
              shadow-camera-top={10}
              shadow-camera-bottom={-10}
            />

            {/* Environment */}
            <Environment preset="apartment" />

            {/* Room Walls */}
            <RoomWalls showWalls={showWalls} />

            {/* Grid */}
            {showGrid && !showWalls && (
              <Grid
                position={[0, 0, 0]}
                args={[20, 20]}
                cellSize={0.5}
                cellThickness={0.5}
                cellColor="#e0e0e0"
                sectionSize={5}
                sectionThickness={1}
                sectionColor="#c0c0c0"
                fadeDistance={25}
                fadeStrength={1}
                followCamera={false}
                infiniteGrid={true}
              />
            )}

            {/* Invisible ground plane for click detection */}
            <mesh
              name="ground-plane"
              position={[0, -0.01, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              visible={false}
              onClick={handleCanvasClick}
            >
              <planeGeometry args={[50, 50]} />
              <meshBasicMaterial transparent opacity={0} />
            </mesh>

            {/* Render all furniture pieces */}
            {roomFurniture.map((item) => {
              const isSelected = selectedFurnitureId === item.id
              const itemCustomDividers = item.configuration?.customDividers || []

              console.log(`🎨 Rendering furniture ${item.id} with custom dividers:`, itemCustomDividers)

              return (
                <group key={item.id}>
                  <DetailedFurnitureModel
                    type={item.type}
                    dimensions={item.dimensions}
                    position={item.position}
                    materialColor={item.configuration?.materialColor || "#FFFFFF"}
                    baseConfig={item.configuration?.baseConfig}
                    isSelected={isSelected}
                    shelfCount={item.configuration?.shelfCount || 0}
                    columnCount={item.configuration?.columnCount || 0}
                    customDividers={itemCustomDividers}
                  />

                  {/* Clickable area for selection */}
                  <mesh
                    position={item.position}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleFurnitureSelect(item.id)
                    }}
                    visible={false}
                  >
                    <boxGeometry
                      args={[item.dimensions.width / 100, item.dimensions.height / 100, item.dimensions.depth / 100]}
                    />
                    <meshBasicMaterial transparent opacity={0} />
                  </mesh>
                </group>
              )
            })}

            {/* Camera Controls */}
            <OrbitControls
              ref={orbitControlsRef}
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              minDistance={2}
              maxDistance={20}
              minPolarAngle={0}
              maxPolarAngle={Math.PI / 2}
              target={[0, 1, 0]}
              enabled={!isDraggingFurniture}
            />
          </Canvas>
        </Suspense>
      </ErrorBoundary>

      {/* Drop zone indicator */}
      {isOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-blue-100/50 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-lg shadow-lg border-2 border-blue-400 border-dashed">
            <p className="text-lg font-medium text-blue-600">Drop furniture here to place it in the scene</p>
          </div>
        </div>
      )}

      {/* Debug info */}
      <div className="absolute top-4 left-4 bg-black/75 text-white px-3 py-1 rounded text-sm">
        Furniture: {roomFurniture.length} | Selected: {selectedFurnitureId || "none"}
      </div>
    </div>
  )
}
