"use client"

import type React from "react"

import { useRef, useState, useEffect, useMemo, Component } from "react"
import { Canvas } from "@react-three/fiber"
import { useGesture } from "@use-gesture/react"
import { OrbitControls, Grid, Environment, Stats } from "@react-three/drei"
import { useFurnitureStore } from "@/store/furniture-store"
import DraggableFurniture from "./furniture-parts/DraggableFurniture"
import GridToggleButton from "./ui/GridToggleButton"
import { DoorToggleButton } from "./furniture-controls/door-toggle-button"
import { Suspense } from "react"
import { cn } from "@/lib/utils"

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
  isStructureMode?: boolean // New prop to indicate structure editing mode
}

// Add a custom ErrorBoundary component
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

// Then modify the ErrorFallback component to be standalone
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

export function FurnitureBuilderCanvas({
  materialProps,
  dimensions,
  furnitureType,
  baseConfig,
  doorsOpen = false,
  doorConfig,
  drawerConfig,
  showFasteners,
  isStructureMode = false, // Default to false
}: FurnitureBuilderCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const orbitControlsRef = useRef<any>(null)
  const [isDraggingFurniture, setIsDraggingFurniture] = useState(false)
  const [isAltKeyPressed, setIsAltKeyPressed] = useState(false)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture)
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const updateFurniturePosition = useFurnitureStore((state) => state.updateFurniturePosition)
  const updateFurnitureRotation = useFurnitureStore((state) => state.updateFurnitureRotation)
  const updateFurnitureConfiguration = useFurnitureStore((state) => state.updateFurnitureConfiguration)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const isGridVisible = useFurnitureStore((state) => state.isGridVisible)
  const [isOver, setIsOver] = useState(false)

  // Setup canvas interactions for furniture items - disabled in structure mode
  const bind = useGesture({
    onDragOver: () => {
      if (!isStructureMode) {
        setIsOver(true)
      }
    },
    onDragLeave: () => {
      if (!isStructureMode) {
        setIsOver(false)
      }
    },
    onDrop: (state) => {
      if (isStructureMode) return // Disable drop in structure mode

      setIsOver(false)
      const event = state.event as DragEvent

      // Get canvas dimensions
      const canvasRect = canvasRef.current?.getBoundingClientRect()
      if (!canvasRect) return

      // Get drop position relative to canvas
      const dropPosX = event.clientX
      const dropPosY = event.clientY

      // Calculate normalized position (-1 to 1)
      const x = ((dropPosX - canvasRect.left) / canvasRect.width) * 2 - 1
      const z = ((dropPosY - canvasRect.top) / canvasRect.height) * 2 - 1

      // Scale to room size (5m x 5m)
      const roomSize = 5
      const position = {
        x: x * roomSize,
        z: z * roomSize,
      }

      // Here you would handle the dropped item
      console.log("Item dropped at:", position)
    },
  })

  // Add handler to track furniture dragging state with selective disabling
  const handleFurnitureDragStart = () => {
    if (isStructureMode) return // Disable dragging in structure mode

    setIsDraggingFurniture(true)
    // Disable camera rotation but keep pan and zoom
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enableRotate = false
      orbitControlsRef.current.enablePan = false // Disable pan to prevent conflicts
    }
  }

  const handleFurnitureDragEnd = () => {
    if (isStructureMode) return // Disable dragging in structure mode

    setIsDraggingFurniture(false)
    // Re-enable all camera controls
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enableRotate = true
      orbitControlsRef.current.enablePan = true
    }
  }

  // Add keyboard modifier support - disabled in structure mode
  useEffect(() => {
    if (isStructureMode) return // Disable keyboard controls in structure mode

    const handleKeyDown = (e: KeyboardEvent) => {
      // When Alt is pressed, re-enable camera rotation
      if (e.key === "Alt") {
        setIsAltKeyPressed(true)
        if (orbitControlsRef.current) {
          orbitControlsRef.current.enableRotate = true
        }
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      // When Alt is released, check if dragging and disable rotation if needed
      if (e.key === "Alt") {
        setIsAltKeyPressed(false)
        if (isDraggingFurniture && orbitControlsRef.current) {
          orbitControlsRef.current.enableRotate = false
        }
      }
    }

    // Add event listeners for Alt key
    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)

    // Cleanup on unmount
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
    }
  }, [isDraggingFurniture, isStructureMode])

  // Add a useEffect to update the preview model
  useEffect(() => {
    if (dimensions && furnitureType) {
      console.log("Dimensions updated:", dimensions)
      // We could also update the store here if needed
    }
  }, [dimensions, furnitureType])

  // Avoid reacting to state changes that can occur too frequently
  // by debouncing or memoizing values when necessary
  const memoizedSelectedItem = useMemo(() => {
    return roomFurniture.find((item) => item.id === selectedFurnitureId)
  }, [roomFurniture, selectedFurnitureId])

  // Keyboard navigation for selected furniture - disabled in structure mode
  useEffect(() => {
    if (!selectedFurnitureId || isStructureMode) return

    const selectedItem = memoizedSelectedItem
    if (!selectedItem) return

    const handleKeyDown = (e: KeyboardEvent) => {
      const MOVE_STEP = 0.1 // 10cm movement per key press
      const ROTATION_STEP = Math.PI / 12 // 15 degrees rotation

      // Only handle keys if canvas is focused
      if (!canvasRef.current?.contains(document.activeElement)) return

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
  }, [selectedFurnitureId, memoizedSelectedItem, updateFurniturePosition, updateFurnitureRotation, isStructureMode])

  // Add a custom event handler that makes sure compartment selection is not blocked
  const handleCanvasClick = (e: React.MouseEvent) => {
    // Only stop propagation if the click was directly on the canvas background
    // and not on any furniture or compartment objects
    if (e.target === e.currentTarget) {
      e.stopPropagation()
      console.log("Canvas background clicked")
    } else {
      console.log("Clicked on an object inside canvas, allowing event to propagate")
    }
  }

  // Add a function to toggle doors open/closed - disabled in structure mode
  const handleToggleDoors = () => {
    if (!selectedFurnitureId || isStructureMode) return

    // Find the selected furniture item
    const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)

    if (selectedItem) {
      // Toggle doors open/closed
      const newDoorsOpen = !(doorsOpen !== undefined ? doorsOpen : selectedItem.configuration?.doorsOpen)

      // Update furniture configuration
      updateFurnitureConfiguration(selectedFurnitureId, {
        ...selectedItem.configuration,
        doorsOpen: newDoorsOpen,
      })
    }
  }

  // Determine if selected furniture has doors
  const selectedFurnitureHasDoors = useMemo(() => {
    if (!selectedFurnitureId) return false

    const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)

    return (
      selectedItem &&
      ((doorConfig && doorConfig.hasDoors) ||
        (selectedItem.configuration?.doorConfig && selectedItem.configuration?.doorConfig.hasDoors) ||
        selectedItem.configuration?.hasDoors)
    )
  }, [selectedFurnitureId, roomFurniture, doorConfig])

  return (
    <div
      ref={canvasRef}
      {...(isStructureMode ? {} : bind())} // Disable gesture binding in structure mode
      className={cn(
        "relative w-full h-full rounded-lg overflow-hidden min-h-[400px]",
        isStructureMode
          ? "bg-gray-50 cursor-default" // Different styling for structure mode
          : isOver
            ? "bg-blue-50 furniture-canvas-drop-zone"
            : "bg-gray-50 furniture-canvas-drop-zone",
      )}
      tabIndex={isStructureMode ? -1 : 0} // Make div non-focusable in structure mode
      aria-label={
        isStructureMode
          ? "3D furniture preview (view only)"
          : "Furniture builder canvas. Use arrow keys to move selected furniture. Use E/R to rotate."
      }
      onClick={handleCanvasClick}
    >
      <ErrorBoundary fallback={<ErrorFallback error={null} />}>
        <Suspense fallback={<CanvasLoader />}>
          <Canvas
            shadows
            dpr={[1, 1.5]}
            gl={{
              antialias: true,
              alpha: true,
              preserveDrawingBuffer: true,
              powerPreference: "high-performance",
            }}
            camera={{ position: [0, 3, 5], fov: 50 }}
            raycaster={{
              far: 100,
              // Improve raycasting precision for furniture selection
              params: {
                Mesh: { threshold: 0.1 },
                Line: { threshold: 0.1 },
                Points: { threshold: 0.1 },
              },
            }}
            frameloop="demand"
            performance={{ min: 0.5 }}
            style={{ width: "100%", height: "100%" }}
            onCreated={({ gl, camera, size }) => {
              gl.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
              // Ensure camera is properly positioned
              camera.position.set(0, 3, 5)
              camera.lookAt(0, 0, 0)
              // Update camera aspect ratio based on canvas size
              camera.aspect = size.width / size.height
              camera.updateProjectionMatrix()
            }}
            // Prevent default canvas interactions that might interfere
            onPointerMissed={(event) => {
              // Only deselect if we actually clicked on empty space and not in structure mode
              if (event && event.type === "click" && !isStructureMode) {
                selectFurniture(null)
              }
            }}
          >
            <ambientLight intensity={0.6} />
            <directionalLight
              position={[10, 10, 10]}
              intensity={0.8}
              castShadow
              shadow-mapSize-width={1024} // Reduced from 2048 for performance
              shadow-mapSize-height={1024} // Reduced from 2048 for performance
            />

            {/* Room floor */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
              <planeGeometry args={[10, 10]} />
              <meshStandardMaterial color="#f0f0f0" />
            </mesh>

            {/* Room grid - Only show when isGridVisible is true */}
            {isGridVisible && (
              <Grid
                args={[10, 10]}
                position={[0, 0.001, 0]}
                cellSize={0.5}
                cellThickness={0.5}
                cellColor="#e0e0e0"
                sectionSize={1}
                sectionThickness={1}
                sectionColor="#a0a0a0"
                fadeDistance={10}
                fadeStrength={1}
              />
            )}

            {/* Furniture items - memoized to prevent unnecessary rerenders */}
            {useMemo(
              () => (
                <>
                  {roomFurniture.map((item) => (
                    <DraggableFurniture
                      key={item.id}
                      item={item}
                      isSelected={selectedFurnitureId === item.id}
                      onSelect={() => !isStructureMode && selectFurniture(item.id)} // Disable selection in structure mode
                      materialProps={{
                        material: materialProps?.material || "premium-decor",
                        materialColor: materialProps?.materialColor || "#FFFFFF",
                        finish: materialProps?.finish || "matte",
                        baseConfig: baseConfig,
                      }}
                      doorsOpen={selectedFurnitureId === item.id ? doorsOpen : item.configuration?.doorsOpen}
                      doorConfig={selectedFurnitureId === item.id ? doorConfig : item.configuration?.doorConfig}
                      drawerConfig={selectedFurnitureId === item.id ? drawerConfig : item.configuration?.drawerConfig}
                      onDragStart={handleFurnitureDragStart}
                      onDragEnd={handleFurnitureDragEnd}
                      isAltKeyPressed={isAltKeyPressed}
                      showFasteners={showFasteners}
                      isDraggingDisabled={isStructureMode} // Disable dragging in structure mode
                    />
                  ))}
                </>
              ),
              [
                roomFurniture,
                selectedFurnitureId,
                doorsOpen,
                doorConfig,
                drawerConfig,
                materialProps,
                baseConfig,
                isAltKeyPressed,
                showFasteners,
                isStructureMode,
              ],
            )}

            <OrbitControls
              ref={orbitControlsRef}
              enablePan={!isStructureMode} // Disable pan in structure mode
              enableZoom={true}
              enableRotate={!isDraggingFurniture || isAltKeyPressed}
              minPolarAngle={0}
              maxPolarAngle={Math.PI / 2}
              target={[0, 0, 0]}
              makeDefault
              enableDamping={true}
              dampingFactor={0.05}
              rotateSpeed={0.5}
              panSpeed={isStructureMode ? 0 : 0.8} // Disable pan speed in structure mode
              zoomSpeed={1.0}
            />

            {/* Optimize environment map */}
            <Environment
              preset="apartment"
              background={false} // Don't render background for performance
            />

            {/* Performance monitoring for development */}
            {process.env.NODE_ENV === "development" && <Stats />}
          </Canvas>
        </Suspense>
      </ErrorBoundary>

      {/* Visual indicator for drop target - hidden in structure mode */}
      {isOver && !isStructureMode && (
        <div className="absolute inset-0 border-2 border-blue-400 border-dashed pointer-events-none" />
      )}

      {/* Alt key indicator - hidden in structure mode */}
      {isAltKeyPressed && !isStructureMode && (
        <div className="absolute top-4 left-4 bg-blue-600 text-white px-3 py-1 rounded-md shadow-md text-sm animate-pulse">
          Camera Rotation Mode
        </div>
      )}

      {/* Grid toggle button */}
      <div className="absolute bottom-16 right-2">
        <GridToggleButton />
      </div>

      {/* Door toggle button - only show when selected furniture has doors and not in structure mode */}
      {selectedFurnitureHasDoors && !isStructureMode && (
        <div className="absolute bottom-28 right-2">
          <DoorToggleButton
            isOpen={
              doorsOpen !== undefined
                ? doorsOpen
                : roomFurniture.find((item) => item.id === selectedFurnitureId)?.configuration?.doorsOpen || false
            }
            onClick={handleToggleDoors}
          />
        </div>
      )}

      {/* Mode tooltip */}
      <div
        className={cn(
          "absolute top-4 right-4 px-3 py-1 rounded-md shadow-md text-xs transition-opacity cursor-help",
          isStructureMode
            ? "bg-orange-800 text-white opacity-90"
            : "bg-gray-800 text-white opacity-70 hover:opacity-100",
        )}
        title={
          isStructureMode
            ? "Structure editing mode - 3D view is for preview only"
            : "Use mouse to drag furniture. Hold Alt to temporarily enable camera rotation while dragging."
        }
      >
        {isStructureMode ? (
          <div>
            <div>Preview Mode</div>
            <div className="text-[10px] text-orange-200">View only - edit in 2D</div>
          </div>
        ) : isDraggingFurniture ? (
          <div>
            <div>Dragging Mode</div>
            <div className="text-[10px] text-gray-300">Hold Alt for camera rotation</div>
          </div>
        ) : (
          <div>
            <div>Edit Mode</div>
            <div className="text-[10px] text-gray-300">Hold Alt for camera rotation</div>
          </div>
        )}
      </div>

      {/* Accessibility instructions with Alt key usage hint - hidden in structure mode */}
      {!isStructureMode && (
        <div className="absolute bottom-2 right-2 text-xs text-gray-500 p-2 bg-white bg-opacity-70 rounded">
          <p>Press arrow keys to move selected item</p>
          <p>Press E/R to rotate</p>
          <p>Hold Alt while dragging to adjust camera view</p>
          <p>Hold Ctrl/Cmd to select multiple compartments</p>
        </div>
      )}

      {/* Structure mode instructions */}
      {isStructureMode && (
        <div className="absolute bottom-2 right-2 text-xs text-gray-500 p-2 bg-white bg-opacity-70 rounded">
          <p className="font-medium text-orange-600">Structure Mode</p>
          <p>3D view is for preview only</p>
          <p>Use the 2D editor to modify structure</p>
        </div>
      )}

      {/* Add a help message to the canvas - updated for structure mode */}
      <div className="absolute top-4 left-4 bg-white bg-opacity-80 p-2 rounded-md shadow-sm text-xs max-w-xs">
        {isStructureMode ? (
          <div>
            <p className="font-medium text-orange-600">Preview Mode</p>
            <p className="text-gray-600">View your furniture structure. Use the 2D editor to make changes.</p>
          </div>
        ) : (
          <div>
            <p className="font-medium">Drag furniture to position it</p>
            <p className="text-gray-600">Use the sidebar to edit shelves, columns, and other details</p>
          </div>
        )}
      </div>
    </div>
  )
}
