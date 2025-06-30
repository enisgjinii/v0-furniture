"use client"

import type React from "react"

import { useRef, useState, useEffect, useMemo, Component } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Grid, Environment, PerspectiveCamera } from "@react-three/drei"
import { useFurnitureStore } from "@/store/furniture-store"
import DraggableFurniture from "./furniture-parts/DraggableFurniture"
import { Suspense } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { GridIcon, CameraIcon, RotateCcwIcon } from 'lucide-react'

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

// Camera preset positions for testing
const cameraPresets = [
  { name: "Front", position: [0, 3, 5], description: "Standard front view" },
  { name: "Back", position: [0, 3, -5], description: "Back view - movement inverted" },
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
        const angle = Math.atan2(camera.position.x, camera.position.z) * 180 / Math.PI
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

  // Set camera to preset position
  const setCameraPreset = (preset: typeof cameraPresets[0]) => {
    if (orbitControlsRef.current) {
      orbitControlsRef.current.object.position.set(...preset.position)
      orbitControlsRef.current.target.set(0, 0, 0)
      orbitControlsRef.current.update()
      console.log(`📷 Camera set to ${preset.name}: ${preset.description}`)
    }
  }

  // Reset camera to default position
  const resetCamera = () => {
    if (orbitControlsRef.current) {
      orbitControlsRef.current.object.position.set(5, 5, 5)
      orbitControlsRef.current.target.set(0, 0, 0)
      orbitControlsRef.current.update()
    }
  }

  // Memoize selected item to avoid unnecessary re-renders
  const memoizedSelectedItem = useMemo(() => {
    return roomFurniture.find((item) => item.id === selectedFurnitureId)
  }, [roomFurniture, selectedFurnitureId])

  // Keyboard navigation for selected furniture - POSITION ONLY
  useEffect(() => {
    if (!selectedFurnitureId) return

    const selectedItem = memoizedSelectedItem
    if (!selectedItem) return

    const handleKeyDown = (e: KeyboardEvent) => {
      const MOVE_STEP = 0.1 // 10cm movement per key press
      const ROTATION_STEP = Math.PI / 12 // 15 degrees rotation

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
        case "r":
        case "R":
          // Rotate clockwise
          updateFurnitureRotation?.(selectedFurnitureId, [
            selectedItem.rotation[0],
            selectedItem.rotation[1] + ROTATION_STEP,
            selectedItem.rotation[2],
          ])
          e.preventDefault()
          break
        case "e":
        case "E":
          // Rotate counter-clockwise
          updateFurnitureRotation?.(selectedFurnitureId, [
            selectedItem.rotation[0],
            selectedItem.rotation[1] - ROTATION_STEP,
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
    // Only set isOver to false if we're actually leaving the canvas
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
          <Canvas shadows camera={{ position: [5, 5, 5], fov: 50 }} gl={{ antialias: true, alpha: false }}>
            <PerspectiveCamera makeDefault position={[5, 5, 5]} />

            {/* Lighting */}
            <ambientLight intensity={0.4} />
            <directionalLight
              position={[10, 10, 5]}
              intensity={1}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
            />

            {/* Environment */}
            <Environment preset="apartment" />

            {/* Grid */}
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

            {/* Render all furniture pieces */}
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

      {/* Camera Info Display */}
      <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm p-3 rounded-lg shadow-sm text-sm max-w-xs">
        <div className="flex items-center gap-2 mb-2">
          <CameraIcon className="h-4 w-4 text-blue-600" />
          <span className="font-medium text-gray-800">Camera Position</span>
        </div>
        <div className="text-gray-600 space-y-1">
          <div>Angle: <span className="font-mono">{cameraInfo.angle}°</span></div>
          <div>Distance: <span className="font-mono">{cameraInfo.distance}m</span></div>
          <div className="text-xs">
            Position: [{currentCameraPosition.map(p => Math.round(p * 10) / 10).join(', ')}]
          </div>
        </div>
      </div>

      {/* Camera Preset Buttons */}
      <div className="absolute top-4 right-4 z-10 space-y-2">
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
          <Button
            variant="outline"
            size="sm"
            onClick={resetCamera}
            className="bg-white/90 backdrop-blur-sm"
          >
            <RotateCcwIcon className="h-4 w-4 mr-2" />
            Reset
          </Button>
        </div>
        
        <div className="bg-white/90 backdrop-blur-sm rounded-lg p-2 shadow-sm">
          <div className="text-xs font-medium text-gray-700 mb-2">Camera Presets:</div>
          <div className="grid grid-cols-3 gap-1">
            {cameraPresets.map((preset) => (
              <Button
                key={preset.name}
                variant="outline"
                size="sm"
                onClick={() => setCameraPreset(preset)}
                className="text-xs h-8"
                title={preset.description}
              >
                {preset.name}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Movement Instructions */}
      <div className="absolute bottom-4 left-4 bg-white bg-opacity-90 p-3 rounded-md shadow-sm text-sm max-w-xs">
        <p className="font-medium text-gray-800 mb-2">🎯 Test Camera Movement</p>
        <div className="text-gray-600 space-y-1">
          <p>1. <strong>Set camera position</strong> using presets above</p>
          <p>2. <strong>Click furniture</strong> to select</p>
          <p>3. <strong>Drag furniture</strong> to test movement</p>
          <p>4. <strong>Check console</strong> for movement logs</p>
          <div className="text-xs mt-2 p-2 bg-blue-50 rounded">
            Movement should feel natural from any camera angle!
          </div>
        </div>
      </div>

      {/* Movement status */}
      {isDraggingFurniture && (
        <div className="absolute bottom-4 right-4 bg-green-600 text-white px-3 py-1 rounded-md shadow-md text-sm">
          🔄 Moving Furniture - Check Console
        </div>
      )}
    </div>
  )
}
