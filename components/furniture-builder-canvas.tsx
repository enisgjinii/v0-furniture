"use client"

import type React from "react"

import { useRef, useState, useEffect, useMemo, Component } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Grid, Environment, PerspectiveCamera, Box, Plane } from "@react-three/drei"
import { useFurnitureStore } from "@/store/furniture-store"
import DraggableFurniture from "./furniture-parts/DraggableFurniture"
import { Suspense } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { GridIcon, CameraIcon, RotateCcwIcon } from "lucide-react"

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

  const roomSize = 5 // 5m x 5m room
  const wallHeight = 3 // 3m high walls
  const wallThickness = 0.1 // 10cm thick walls

  return (
    <group>
      {/* Floor */}
      <Plane args={[roomSize, roomSize]} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <meshStandardMaterial color="#f5f5f5" />
      </Plane>

      {/* Back Wall */}
      <Box args={[roomSize, wallHeight, wallThickness]} position={[0, wallHeight / 2, -roomSize / 2]}>
        <meshStandardMaterial color="#e8e8e8" />
      </Box>

      {/* Front Wall (partial - with opening) */}
      <Box args={[roomSize, wallHeight, wallThickness]} position={[0, wallHeight / 2, roomSize / 2]}>
        <meshStandardMaterial color="#e8e8e8" transparent opacity={0.3} />
      </Box>

      {/* Left Wall */}
      <Box args={[wallThickness, wallHeight, roomSize]} position={[-roomSize / 2, wallHeight / 2, 0]}>
        <meshStandardMaterial color="#e8e8e8" />
      </Box>

      {/* Right Wall */}
      <Box args={[wallThickness, wallHeight, roomSize]} position={[roomSize / 2, wallHeight / 2, 0]}>
        <meshStandardMaterial color="#e8e8e8" />
      </Box>

      {/* Ceiling (optional, semi-transparent) */}
      <Plane args={[roomSize, roomSize]} rotation={[Math.PI / 2, 0, 0]} position={[0, wallHeight, 0]}>
        <meshStandardMaterial color="#ffffff" transparent opacity={0.1} />
      </Plane>

      {/* Room corner indicators */}
      <Box args={[0.05, 0.05, 0.05]} position={[-roomSize / 2, 0, -roomSize / 2]}>
        <meshStandardMaterial color="#666666" />
      </Box>
      <Box args={[0.05, 0.05, 0.05]} position={[roomSize / 2, 0, -roomSize / 2]}>
        <meshStandardMaterial color="#666666" />
      </Box>
      <Box args={[0.05, 0.05, 0.05]} position={[-roomSize / 2, 0, roomSize / 2]}>
        <meshStandardMaterial color="#666666" />
      </Box>
      <Box args={[0.05, 0.05, 0.05]} position={[roomSize / 2, 0, roomSize / 2]}>
        <meshStandardMaterial color="#666666" />
      </Box>
    </group>
  )
}

// Camera preset positions for smooth movement
const cameraPresets = [
  { name: "Front", position: [0, 3, 5], description: "Standard front view" },
  { name: "Back", position: [0, 3, -5], description: "Back view" },
  { name: "Left", position: [-5, 3, 0], description: "Left side view" },
  { name: "Right", position: [5, 3, 0], description: "Right side view" },
  { name: "Top", position: [0, 8, 0], description: "Top-down view" },
  { name: "Diagonal", position: [4, 4, 4], description: "Diagonal perspective" },
]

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
}: FurnitureBuilderCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const orbitControlsRef = useRef<any>(null)
  const [isDraggingFurniture, setIsDraggingFurniture] = useState(false)
  const [showGrid, setShowGrid] = useState(true)
  const [isOver, setIsOver] = useState(false)
  const [currentCameraPosition, setCurrentCameraPosition] = useState([5, 5, 5])
  const [cameraInfo, setCameraInfo] = useState({ angle: 0, distance: 0 })

  // Get furniture data from store
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const updateFurnitureRotation = useFurnitureStore((state) => state.updateFurnitureRotation)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const addFurniture = useFurnitureStore((state) => state.addFurniture)

  // Update camera info when camera moves
  useEffect(() => {
    const updateCameraInfo = () => {
      if (orbitControlsRef.current) {
        const camera = orbitControlsRef.current.object
        const angle = (Math.atan2(camera.position.x, camera.position.z) * 180) / Math.PI
        const distance = camera.position.distanceTo(orbitControlsRef.current.target)
        setCameraInfo({ angle: Math.round(angle), distance: Math.round(distance * 10) / 10 })
        setCurrentCameraPosition([camera.position.x, camera.position.y, camera.position.z])
      }
    }

    const interval = setInterval(updateCameraInfo, 100)
    return () => clearInterval(interval)
  }, [])

  // Handle furniture dragging state - disable camera controls during drag
  const handleFurnitureDragStart = () => {
    setIsDraggingFurniture(true)
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enabled = false
    }
  }

  const handleFurnitureDragEnd = () => {
    setIsDraggingFurniture(false)
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enabled = true
    }
  }

  // Set camera to preset position with smooth transition
  const setCameraPreset = (preset: (typeof cameraPresets)[0]) => {
    if (orbitControlsRef.current) {
      orbitControlsRef.current.object.position.set(...preset.position)
      orbitControlsRef.current.target.set(0, 0, 0)
      orbitControlsRef.current.update()
      console.log(`📷 Camera set to ${preset.name}: ${preset.description}`)
    }
  }

  // Reset camera to default position
  const resetCamera = () => {
    setCameraPreset({ name: "Default", position: [5, 5, 5], description: "Default view" })
  }

  // Memoize selected item to avoid unnecessary re-renders
  const memoizedSelectedItem = useMemo(() => {
    return roomFurniture.find((item) => item.id === selectedFurnitureId)
  }, [roomFurniture, selectedFurnitureId])

  // Enhanced keyboard navigation for selected furniture
  useEffect(() => {
    if (!selectedFurnitureId) return

    const selectedItem = memoizedSelectedItem
    if (!selectedItem) return

    const handleKeyDown = (e: KeyboardEvent) => {
      const MOVE_STEP = 0.1 // 10cm movement per key press
      const ROTATION_STEP = Math.PI / 8 // 22.5 degrees rotation

      // Only handle keys if canvas is focused or no other input is focused
      if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA") return

      switch (e.key) {
        case "ArrowLeft":
          updateFurniturePosition(selectedFurnitureId, [
            selectedItem.position[0] - MOVE_STEP,
            selectedItem.position[1],
            selectedItem.position[2],
          ])
          e.preventDefault()
          break
        case "ArrowRight":
          updateFurniturePosition(selectedFurnitureId, [
            selectedItem.position[0] + MOVE_STEP,
            selectedItem.position[1],
            selectedItem.position[2],
          ])
          e.preventDefault()
          break
        case "ArrowUp":
          updateFurniturePosition(selectedFurnitureId, [
            selectedItem.position[0],
            selectedItem.position[1],
            selectedItem.position[2] - MOVE_STEP,
          ])
          e.preventDefault()
          break
        case "ArrowDown":
          updateFurniturePosition(selectedFurnitureId, [
            selectedItem.position[0],
            selectedItem.position[1],
            selectedItem.position[2] + MOVE_STEP,
          ])
          e.preventDefault()
          break
        case "q":
        case "Q":
          // Rotate counter-clockwise
          updateFurnitureRotation(selectedFurnitureId, [
            selectedItem.rotation[0],
            selectedItem.rotation[1] - ROTATION_STEP,
            selectedItem.rotation[2],
          ])
          e.preventDefault()
          break
        case "e":
        case "E":
          // Rotate clockwise
          updateFurnitureRotation(selectedFurnitureId, [
            selectedItem.rotation[0],
            selectedItem.rotation[1] + ROTATION_STEP,
            selectedItem.rotation[2],
          ])
          e.preventDefault()
          break
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [selectedFurnitureId, memoizedSelectedItem, updateFurniturePosition, updateFurnitureRotation])

  // Handle drag and drop from furniture library
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "copy"
    setIsOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    if (!canvasRef.current?.contains(e.relatedTarget as Node)) {
      setIsOver(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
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
        furniture.height / 200, // Convert height to meters and position at half height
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
            hasDoors: furniture.type === "closet" || furniture.type === "cabinet",
            type: "double",
            material: "premium-decor",
            color: "#FFFFFF",
            handleType: "bar",
            handleColor: "#C0C0C0",
            softClose: true,
          },
          drawerConfig: {
            hasDrawers: furniture.type === "desk",
            count: furniture.type === "desk" ? 2 : 0,
            material: "premium-decor",
            color: "#FFFFFF",
            handleType: "bar",
            handleColor: "#C0C0C0",
            softClose: true,
            fullExtension: true,
          },
          baseConfig: baseConfig || {
            type: furniture.type === "table" || furniture.type === "desk" ? "legs" : "standard",
            height: 10,
            legStyle: "square",
            legColor: "#8B4513",
            hasAdjustableFeet: false,
          },
          doorsOpen: false,
          showFasteners: showFasteners !== undefined ? showFasteners : true,
        },
      }

      addFurniture(newItem)
      selectFurniture(newItem.id) // Auto-select the newly added furniture
      console.log("Furniture placed:", newItem)
    } catch (error) {
      console.error("Error placing furniture:", error)
    }
  }

  // Declare the missing functions
  const handleFurnitureSelect = (id: string) => {
    selectFurniture(id)
  }

  const handlePositionUpdate = (id: string, position: [number, number, number]) => {
    updateFurniturePosition(id, position)
  }

  const handleRotationUpdate = (id: string, rotation: [number, number, number]) => {
    updateFurnitureRotation(id, rotation)
  }

  return (
    <div
      ref={canvasRef}
      className={cn(
        "relative w-full h-full rounded-lg overflow-hidden min-h-[400px] furniture-canvas-drop-zone",
        isOver ? "bg-blue-50 border-2 border-blue-400 border-dashed" : "bg-gray-50",
      )}
      tabIndex={0}
      aria-label="Design canvas. Drag furniture from library to place. Click and hold furniture to move. Camera moves when dragging empty space."
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <ErrorBoundary fallback={<ErrorFallback error={null} />}>
        <Suspense fallback={<CanvasLoader />}>
          <Canvas
            shadows
            camera={{ position: [5, 5, 5], fov: 50 }}
            gl={{ antialias: true, alpha: false }}
            frameloop="always" // Always render for smooth animations
          >
            <PerspectiveCamera makeDefault position={[5, 5, 5]} />

            {/* Enhanced Lighting for better visuals */}
            <ambientLight intensity={0.5} />
            <directionalLight
              position={[10, 10, 5]}
              intensity={1.2}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-far={50}
              shadow-camera-left={-10}
              shadow-camera-right={10}
              shadow-camera-top={10}
              shadow-camera-bottom={-10}
            />
            <pointLight position={[-10, 10, -10]} intensity={0.3} />

            {/* Environment */}
            <Environment preset="apartment" />

            {/* Room Walls */}
            <RoomWalls showWalls={showWalls} />

            {/* Enhanced Grid */}
            {showGrid && (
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

            {/* Render all furniture pieces with enhanced controls */}
            {roomFurniture.map((furniture) => (
              <DraggableFurniture
                key={furniture.id}
                id={furniture.id}
                type={furniture.type}
                position={furniture.position}
                rotation={furniture.rotation}
                dimensions={furniture.dimensions}
                materialProps={{
                  material: furniture.configuration?.material || materialProps?.material || "premium-decor",
                  materialColor: furniture.configuration?.materialColor || materialProps?.materialColor || "#FFFFFF",
                  finish: furniture.configuration?.finish || materialProps?.finish || "matte",
                }}
                baseConfig={furniture.configuration?.baseConfig || baseConfig}
                doorsOpen={furniture.configuration?.doorsOpen || doorsOpen || false}
                doorConfig={furniture.configuration?.doorConfig || doorConfig}
                drawerConfig={furniture.configuration?.drawerConfig || drawerConfig}
                showFasteners={
                  furniture.configuration?.showFasteners !== undefined
                    ? furniture.configuration.showFasteners
                    : showFasteners !== undefined
                      ? showFasteners
                      : true
                }
                isSelected={selectedFurnitureId === furniture.id}
                onSelect={handleFurnitureSelect}
                onPositionUpdate={handlePositionUpdate}
                onRotationUpdate={handleRotationUpdate}
                onDragStart={handleFurnitureDragStart}
                onDragEnd={handleFurnitureDragEnd}
                enableEditing={true}
              />
            ))}

            <OrbitControls
              ref={orbitControlsRef}
              enablePan={true}
              enableZoom={true}
              enableRotate={true}
              enabled={!isDraggingFurniture}
              minDistance={2}
              maxDistance={20}
              maxPolarAngle={Math.PI / 2}
              enableDamping={true}
              dampingFactor={0.05}
              rotateSpeed={0.5}
              zoomSpeed={0.8}
              panSpeed={0.8}
            />
          </Canvas>
        </Suspense>
      </ErrorBoundary>

      {/* Drop zone indicator */}
      {isOver && (
        <div className="absolute inset-4 border-2 border-blue-400 border-dashed rounded-lg pointer-events-none bg-blue-50/50 flex items-center justify-center">
          <div className="text-blue-600 font-medium text-lg">Drop furniture here</div>
        </div>
      )}

      {/* Enhanced Camera Info Display */}
      <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm p-3 rounded-lg shadow-lg text-sm max-w-xs border">
        <div className="flex items-center gap-2 mb-2">
          <CameraIcon className="h-4 w-4 text-blue-600" />
          <span className="font-medium text-gray-800">Camera Position</span>
        </div>
        <div className="text-gray-600 space-y-1">
          <div>
            Angle: <span className="font-mono">{cameraInfo.angle}°</span>
          </div>
          <div>
            Distance: <span className="font-mono">{cameraInfo.distance}m</span>
          </div>
          <div className="text-xs">
            Position: [{currentCameraPosition.map((p) => Math.round(p * 10) / 10).join(", ")}]
          </div>
          {showWalls && <div className="text-xs text-green-600 font-medium">🏠 Room walls visible</div>}
        </div>
      </div>

      {/* Enhanced Camera Preset Buttons */}
      <div className="absolute bottom-4 right-4 z-10 space-y-2">
        <div className="flex gap-2">
          <Button
            variant={showGrid ? "default" : "outline"}
            size="sm"
            onClick={() => setShowGrid(!showGrid)}
            className="bg-white/90 backdrop-blur-sm"
          >
            <GridIcon className="h-4 w-4 mr-2" />
            {showGrid ? "Hide Grid" : "Show Grid"}
          </Button>
          <Button variant="outline" size="sm" onClick={resetCamera} className="bg-white/90 backdrop-blur-sm">
            <RotateCcwIcon className="h-4 w-4 mr-2" />
            Reset
          </Button>
        </div>

        <div className="bg-white/95 backdrop-blur-sm rounded-lg p-3 shadow-lg border">
          <div className="text-xs font-medium text-gray-700 mb-2">Camera Presets:</div>
          <div className="grid grid-cols-3 gap-1">
            {cameraPresets.map((preset) => (
              <Button
                key={preset.name}
                variant="outline"
                size="sm"
                onClick={() => setCameraPreset(preset)}
                className="text-xs h-8 hover:bg-blue-50"
                title={preset.description}
              >
                {preset.name}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Enhanced Movement Instructions */}
      <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-sm p-3 rounded-lg shadow-lg text-sm max-w-xs border">
        <p className="font-medium text-gray-800 mb-2">🎯 Smooth Furniture Controls</p>
        <div className="text-gray-600 space-y-1">
          <p>
            • <strong>Click furniture</strong> to select and show controls
          </p>
          <p>
            • <strong>Blue sphere</strong> - drag to move smoothly
          </p>
          <p>
            • <strong>Red/Green buttons</strong> - click to rotate left/right
          </p>
          <p>
            • <strong>Arrow keys</strong> - fine positioning
          </p>
          <p>
            • <strong>Q/E keys</strong> - keyboard rotation
          </p>
          <div className="text-xs mt-2 p-2 bg-blue-50 rounded border">
            All movements are smoothly animated with magnetic snapping!
          </div>
        </div>
      </div>

      {/* Movement status with enhanced feedback */}
      {isDraggingFurniture && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-medium">
          🔄 Moving Furniture - Smooth & Responsive
        </div>
      )}

      {/* Enhanced walls status indicator */}
      {showWalls && (
        <div className="absolute top-20 left-4 bg-green-100 border border-green-300 text-green-800 px-3 py-2 rounded-lg shadow-lg text-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="font-medium">4 Walls Active</span>
          </div>
          <div className="text-xs mt-1">Room: 5m × 5m × 3m</div>
          <div className="text-xs">Smooth movement enabled</div>
        </div>
      )}

      {/* Selected furniture indicator */}
      {selectedFurnitureId && (
        <div className="absolute top-20 right-4 bg-blue-100 border border-blue-300 text-blue-800 px-3 py-2 rounded-lg shadow-lg text-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
            <span className="font-medium">Furniture Selected</span>
          </div>
          <div className="text-xs mt-1">3D controls visible</div>
        </div>
      )}
    </div>
  )
}
