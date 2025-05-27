"use client"

import { useState, useEffect, useRef } from "react"
import { Suspense } from "react"
import { Canvas } from "@react-three/fiber"
import { useGesture } from "@use-gesture/react"
import { OrbitControls, Grid, Environment, Stats } from "@react-three/drei"
import { useFurnitureStore } from "@/store/furniture-store"
import DraggableFurniture from "./furniture-parts/DraggableFurniture"
import GridToggleButton from "./ui/GridToggleButton"
import { DoorToggleButton } from "./furniture-controls/door-toggle-button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { FurnitureLibrary } from "@/components/furniture-library"
import { StructureTab } from "@/components/furniture-tabs/structure-tab"
import { CompartmentTab } from "@/components/furniture-tabs/compartment-tab"
import { SizeTab } from "@/components/furniture-tabs/size-tab"
import { MaterialTab } from "@/components/furniture-tabs/material-tab"
import { BackTab } from "@/components/furniture-tabs/back-tab"
import { BaseTab, type BaseConfig, type BaseType } from "@/components/furniture-tabs/base-tab"
import { DoorsTab, type DoorConfig } from "@/components/furniture-tabs/doors-tab"
import { DrawersTab, type DrawerConfig } from "@/components/furniture-tabs/drawers-tab"
import { calculateCompartmentLayout } from "@/utils/compartment-utils"
import { FurnitureTypeDropdown } from "@/components/ui/furniture-type-dropdown"
import { Separator } from "@/components/ui/separator"
import { ShoppingCart, RotateCcw, Save, Maximize, Minimize, Menu, Package, Settings, X } from "lucide-react"
import { OrderModal } from "@/components/order-modal"
import { CutListModal } from "@/components/cut-list-modal"
import { toast } from "@/components/ui/use-toast"
import { SaveConfigurationModal } from "@/components/save-configuration-modal"
import type { SavedConfiguration } from "@/utils/supabase-client"
import { FURNITURE_TYPES, MATERIAL_CATEGORIES, FINISHES } from "@/constants/furniture-constants"
import type React from "react"
import { useMemo, Component } from "react"

interface MaterialProps {
  material: string
  materialColor: string
  finish: string
}

// Define the BackPanelConfig interface to match what BackTab expects
interface BackPanelConfig {
  inset: boolean
  thickness: number
  noOffset?: boolean
  material?: string
  color?: string
}

// Define the template data interface for loading pre-built designs
interface TemplateData {
  type: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  material: string
  materialColor: string
  configuration: any
  id?: string // Add ID field to track existing configurations
}

// Base prices for different furniture types
const BASE_PRICES = {
  closet: 199,
  table: 299,
  cabinet: 249,
  desk: 279,
  sideboard: 349,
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
  isFullscreen?: boolean
}

interface HybridFurnitureBuilderProps {
  initialTemplate?: TemplateData | null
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
  isFullscreen,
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

  // Setup canvas interactions for furniture items
  const bind = useGesture({
    onDragOver: () => {
      setIsOver(true)
    },
    onDragLeave: () => {
      setIsOver(false)
    },
    onDrop: (state) => {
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
    setIsDraggingFurniture(true)
    // Only disable rotation, keep pan and zoom working
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enableRotate = false
    }
  }

  const handleFurnitureDragEnd = () => {
    setIsDraggingFurniture(false)
    // Re-enable all controls when dragging ends
    if (orbitControlsRef.current) {
      orbitControlsRef.current.enableRotate = true
    }
  }

  // Add keyboard modifier support
  useEffect(() => {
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
  }, [isDraggingFurniture])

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

  // Keyboard navigation for selected furniture
  useEffect(() => {
    if (!selectedFurnitureId) return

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
  }, [selectedFurnitureId, memoizedSelectedItem, updateFurniturePosition, updateFurnitureRotation])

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

  // Add a function to toggle doors open/closed
  const handleToggleDoors = () => {
    if (!selectedFurnitureId) return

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
      {...bind()}
      className={`relative w-full h-full furniture-canvas-drop-zone ${
        isOver ? "bg-blue-50" : isFullscreen ? "bg-black" : "bg-gray-50"
      } overflow-hidden`}
      tabIndex={0}
      aria-label="Furniture builder canvas. Use arrow keys to move selected furniture. Use E/R to rotate."
    >
      <Suspense fallback={<CanvasLoader />}>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          gl={{
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true,
            powerPreference: "high-performance",
            failIfMajorPerformanceCaveat: true,
          }}
          camera={{ position: [0, 3, 5], fov: 50 }}
          raycaster={{ far: 100 }}
          frameloop="demand"
          performance={{ min: 0.5 }}
          onCreated={({ gl }) => {
            gl.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
          }}
          legacy={false}
        >
          <ambientLight intensity={0.6} />
          <directionalLight
            position={[10, 10, 10]}
            intensity={0.8}
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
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
                    onSelect={() => selectFurniture(item.id)}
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
            ],
          )}

          <OrbitControls
            ref={orbitControlsRef}
            enablePan={true}
            enableZoom={true}
            enabled={true}
            minPolarAngle={0}
            maxPolarAngle={Math.PI / 2}
            target={[0, 0, 0]}
            makeDefault
            enableDamping={true}
            dampingFactor={0.1}
            rotateSpeed={0.8}
          />

          <Environment preset="apartment" background={false} />

          {process.env.NODE_ENV === "development" && <Stats />}
        </Canvas>
      </Suspense>

      {/* Visual indicator for drop target */}
      {isOver && <div className="absolute inset-0 border-2 border-blue-400 border-dashed pointer-events-none" />}

      {/* Alt key indicator */}
      {isAltKeyPressed && (
        <div className="absolute top-4 left-4 bg-blue-600 text-white px-3 py-1 rounded-md shadow-md text-sm animate-pulse">
          Camera Rotation Mode
        </div>
      )}

      {/* Hide UI elements in fullscreen except essential ones */}
      {!isFullscreen && (
        <>
          {/* Grid toggle button */}
          <div className="absolute bottom-16 right-2">
            <GridToggleButton />
          </div>

          {/* Door toggle button */}
          {selectedFurnitureHasDoors && (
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
            className="absolute top-4 right-4 bg-gray-800 text-white px-3 py-1 rounded-md shadow-md text-xs opacity-70 hover:opacity-100 transition-opacity cursor-help"
            title="Use mouse to drag furniture. Hold Alt to temporarily enable camera rotation while dragging."
          >
            {isDraggingFurniture ? "Dragging Mode" : "Edit Mode"}
            <div className="text-[10px] text-gray-300">Hold Alt for camera rotation</div>
          </div>

          {/* Accessibility instructions */}
          <div className="absolute bottom-2 right-2 text-xs text-gray-500 p-2 bg-white bg-opacity-70 rounded">
            <p>Press arrow keys to move selected item</p>
            <p>Press E/R to rotate</p>
            <p>Hold Alt while dragging to adjust camera view</p>
            <p>Hold Ctrl/Cmd to select multiple compartments</p>
          </div>
        </>
      )}

      {/* Fullscreen-specific UI */}
      {isFullscreen && (
        <>
          {/* Minimal controls overlay */}
          <div className="absolute top-4 left-4 flex space-x-2">
            <div className="bg-black/50 text-white px-3 py-1 rounded-md text-sm">Fullscreen Mode</div>
          </div>

          {/* Essential keyboard shortcuts */}
          <div className="absolute bottom-2 left-2 text-xs text-white/70 bg-black/50 p-2 rounded">
            <p>ESC: Exit • F11: Toggle • Arrows: Move • E/R: Rotate</p>
          </div>
        </>
      )}
    </div>
  )
}

export function HybridFurnitureBuilder({ initialTemplate = null }: HybridFurnitureBuilderProps) {
  const [furnitureType, setFurnitureType] = useState<string>(initialTemplate?.type || "closet")
  const [activeTab, setActiveTab] = useState<string>("size")
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [dimensions, setDimensions] = useState({
    width: initialTemplate?.dimensions?.width || FURNITURE_TYPES.closet.width,
    height: initialTemplate?.dimensions?.height || FURNITURE_TYPES.closet.height,
    depth: initialTemplate?.dimensions?.depth || FURNITURE_TYPES.closet.depth,
  })

  // Material states
  const [material, setMaterial] = useState<string>(initialTemplate?.material || "premium-decor")
  const [materialColor, setMaterialColor] = useState<string>(
    initialTemplate?.materialColor || MATERIAL_CATEGORIES[0].options[0].color,
  )
  const [finish, setFinish] = useState<string>("natural")

  // Back panel configuration state
  const [backPanelConfig, setBackPanelConfig] = useState<BackPanelConfig>(
    initialTemplate?.configuration?.backPanelConfig || {
      inset: false,
      thickness: 8,
      noOffset: false,
      material: "premium-decor",
      color: MATERIAL_CATEGORIES[0].options[0].color,
    },
  )

  // Base configuration state
  const [baseConfig, setBaseConfig] = useState<BaseConfig>(
    initialTemplate?.configuration?.baseConfig || {
      type: "standard" as BaseType,
      height: 0,
      legStyle: "round",
      legColor: "#222222",
      hasAdjustableFeet: false,
    },
  )

  // Doors configuration state
  const [doorConfig, setDoorConfig] = useState<DoorConfig>(
    initialTemplate?.configuration?.doorConfig || {
      hasDoors: initialTemplate?.configuration?.hasDoors || true,
      type: "double",
      material: initialTemplate?.material || "premium-decor",
      color: initialTemplate?.materialColor || MATERIAL_CATEGORIES[0].options[0].color,
      handleType: "bar",
      handleColor: "#C0C0C0",
      softClose: true,
    },
  )

  // Drawer configuration state
  const [drawerConfig, setDrawerConfig] = useState<DrawerConfig>(
    initialTemplate?.configuration?.drawerConfig || {
      hasDrawers: initialTemplate?.configuration?.hasDrawers || false,
      count: initialTemplate?.configuration?.drawerConfig?.count || 2,
      material: initialTemplate?.material || "premium-decor",
      color: initialTemplate?.materialColor || MATERIAL_CATEGORIES[0].options[0].color,
      handleType: "bar",
      handleColor: "#C0C0C0",
      softClose: true,
      fullExtension: false,
    },
  )

  // State for door open/close animation
  const [doorsOpen, setDoorsOpen] = useState(false)

  // State for mounting strip
  const [hasMountingStrip, setHasMountingStrip] = useState(false)

  // State for fasteners visibility
  const [showFasteners, setShowFasteners] = useState(true)

  // Add mobile responsive state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [activeMobilePanel, setActiveMobilePanel] = useState<"library" | "controls" | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [isTablet, setIsTablet] = useState(false)

  // Get state and actions from Zustand store
  const shelfCount = useFurnitureStore((state) => state.shelfPositions.length)
  const columnCount = useFurnitureStore((state) => state.columnPositions.length)
  const columnPositions = useFurnitureStore((state) => state.columnPositions)
  const setShelfCount = useFurnitureStore((state) => state.setShelfCount)
  const setColumnCount = useFurnitureStore((state) => state.setColumnCount)
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture)
  const removeFurniture = useFurnitureStore((state) => state.removeFurniture)
  const updateFurnitureDimensions = useFurnitureStore((state) => state.updateFurnitureDimensions)
  const updateFurnitureConfiguration = useFurnitureStore((state) => state.updateFurnitureConfiguration)
  const selectedCompartment = useFurnitureStore((state) => state.selectedCompartment)
  const selectedCompartments = useFurnitureStore((state) => state.selectedCompartments)
  const selectCompartment = useFurnitureStore((state) => state.selectCompartment)
  const compartmentOptions = useFurnitureStore((state) => state.compartmentOptions)
  const updateCompartmentOption = useFurnitureStore((state) => state.updateCompartmentOption)
  const isMagnetizationEnabled = useFurnitureStore((state) => state.isMagnetizationEnabled)
  const toggleMagnetization = useFurnitureStore((state) => state.toggleMagnetization)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)

  // Add canvas ref
  const canvasRef = useRef<HTMLDivElement>(null)

  // Add debugging state to visualize selection events
  const [lastSelectionEvent, setLastSelectionEvent] = useState<string | null>(null)

  // Add state for the save configuration modal
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false)

  // Add existingConfigId state
  const [existingConfigId, setExistingConfigId] = useState<string | undefined>(initialTemplate?.id)

  // Fullscreen functionality
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      setIsFullscreen(true)
    } else {
      document.exitFullscreen()
      setIsFullscreen(false)
    }
  }

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [])

  // Keyboard shortcuts for fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F11" || (e.ctrlKey && e.key === "f")) {
        e.preventDefault()
        toggleFullscreen()
      }
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isFullscreen])

  // Detect screen size changes
  useEffect(() => {
    const checkScreenSize = () => {
      const width = window.innerWidth
      setIsMobile(width < 768)
      setIsTablet(width >= 768 && width < 1024)
    }

    checkScreenSize()
    window.addEventListener("resize", checkScreenSize)
    return () => window.removeEventListener("resize", checkScreenSize)
  }, [])

  // Close mobile menu when screen size changes
  useEffect(() => {
    if (!isMobile) {
      setIsMobileMenuOpen(false)
      setActiveMobilePanel(null)
    }
  }, [isMobile])

  // Update material color when material type changes
  useEffect(() => {
    const category = MATERIAL_CATEGORIES.find((cat) => cat.id === material)
    if (category && category.options.length > 0) {
      setMaterialColor(category.options[0].color)
    }
  }, [material])

  // Initialize shelf and column positions when dimensions change
  useEffect(() => {
    setShelfCount(shelfCount, dimensions.height)
    setColumnCount(columnCount, dimensions.width)
  }, [dimensions, setShelfCount, setColumnCount])

  // Load saved furniture pieces if they exist in the initial template
  useEffect(() => {
    if (!initialTemplate) return

    // Check if there's an initial template with room furniture data
    if (initialTemplate.configuration?.roomFurniture?.length > 0) {
      // Clear any existing furniture first
      const existingFurniture = useFurnitureStore.getState().roomFurniture
      existingFurniture.forEach((item) => {
        useFurnitureStore.getState().removeFurniture(item.id)
      })

      // Add all furniture items from the template
      initialTemplate.configuration.roomFurniture.forEach((item: any) => {
        useFurnitureStore.getState().addFurniture(item)
      })

      // Set the selected furniture if specified
      if (initialTemplate.configuration.selectedFurnitureId) {
        useFurnitureStore.getState().selectFurniture(initialTemplate.configuration.selectedFurnitureId)
      }

      console.log("Loaded furniture configuration with", initialTemplate.configuration.roomFurniture.length, "pieces")
    } else {
      // If there is no roomFurniture but we have a template, create a default furniture item
      console.log("No roomFurniture found, creating default furniture from template")

      // Create a new furniture item using template data
      const newFurniture = {
        id: `furniture-${Date.now()}`,
        type: initialTemplate.type || "closet",
        position: [0, 0, 0] as [number, number, number],
        rotation: [0, 0, 0] as [number, number, number],
        dimensions: initialTemplate.dimensions || {
          width: FURNITURE_TYPES.closet.width,
          height: FURNITURE_TYPES.closet.height,
          depth: FURNITURE_TYPES.closet.depth,
        },
        configuration: {
          material: initialTemplate.material || "premium-decor",
          materialColor: initialTemplate.materialColor || "#FFFFFF",
          finish: "natural",
          backPanelConfig: initialTemplate.configuration?.backPanelConfig,
          baseConfig: initialTemplate.configuration?.baseConfig,
          doorConfig: initialTemplate.configuration?.doorConfig,
          drawerConfig: initialTemplate.configuration?.drawerConfig,
          doorsOpen: initialTemplate.configuration?.doorsOpen || false,
          hasMountingStrip: initialTemplate.configuration?.hasMountingStrip || false,
          shelfCount: initialTemplate.configuration?.shelfCount || 0,
          columnCount: initialTemplate.configuration?.columnCount || 0,
        },
      }

      // Add the new furniture to the store
      useFurnitureStore.getState().addFurniture(newFurniture)
      console.log("Created default furniture from template:", newFurniture)
    }
  }, [initialTemplate])

  // Update compartment count when columns change
  useEffect(() => {
    // Calculate how many compartments we should have based on columns
    const layout = calculateCompartmentLayout(dimensions.width, dimensions.height, dimensions.depth, columnPositions)

    // Initialize any new compartments with empty configuration
    for (let i = 0; i < layout.count; i++) {
      // If this compartment doesn't exist in our options yet, initialize it
      if (!compartmentOptions.some((option) => option.id === `compartment-${i}`)) {
        updateCompartmentOption(i, {
          id: `compartment-${i}`,
          type: "empty",
        })
      }
    }

    // If we've reduced the number of compartments (by removing columns)
    // we should deselect the current compartment if it's no longer valid
    if (selectedCompartment !== null && selectedCompartment >= layout.count) {
      selectCompartment(null)
    }
  }, [columnPositions, dimensions, compartmentOptions, updateCompartmentOption, selectedCompartment, selectCompartment])

  // Update the useEffect that syncs with selected furniture to include doorConfig
  useEffect(() => {
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        // Update dimensions state based on selected furniture
        setDimensions(selectedItem.dimensions)

        // Update furniture type if needed
        if (selectedItem.type !== furnitureType) {
          setFurnitureType(selectedItem.type)
        }

        // Sync back panel configuration
        if (selectedItem.configuration?.backPanelConfig) {
          setBackPanelConfig(selectedItem.configuration.backPanelConfig)
        }

        // Sync base configuration
        if (selectedItem.configuration?.baseConfig) {
          setBaseConfig(selectedItem.configuration.baseConfig)
        }

        // Sync doorConfig with selected furniture
        if (selectedItem?.configuration?.doorConfig) {
          setDoorConfig({
            ...selectedItem.configuration.doorConfig,
            // Ensure we have material and color if not set
            material: selectedItem.configuration.doorConfig.material || "premium-decor",
            color: selectedItem.configuration.doorConfig.color || "#FFFFFF",
          })
          setDoorsOpen(selectedItem.configuration.doorsOpen || false)
        } else {
          // Set default door configuration if none exists
          setDoorConfig({
            hasDoors: selectedItem?.configuration?.hasDoors || false,
            type: "double",
            material: "premium-decor",
            color: "#FFFFFF",
            handleType: "bar",
            handleColor: "#C0C0C0",
            softClose: true,
          })
          setDoorsOpen(selectedItem?.configuration?.doorsOpen || false)
        }

        // Sync drawerConfig with selected furniture
        if (selectedItem?.configuration?.drawerConfig) {
          setDrawerConfig({
            ...selectedItem.configuration.drawerConfig,
            // Ensure we have material and color if not set
            material: selectedItem.configuration.drawerConfig.material || "premium-decor",
            color: selectedItem.configuration.drawerConfig.color || "#FFFFFF",
          })
        } else {
          // Set default drawer configuration if none exists
          setDrawerConfig({
            hasDrawers: selectedItem?.configuration?.hasDrawers || false,
            count: 2,
            material: "premium-decor",
            color: "#FFFFFF",
            handleType: "bar",
            handleColor: "#C0C0C0",
            softClose: true,
            fullExtension: false,
          })
        }

        // Sync shelf and column count with selected furniture
        if (selectedItem?.configuration?.shelfCount !== undefined) {
          // We'll use setShelfCount to update the shelf positions
          setShelfCount(selectedItem.configuration.shelfCount, dimensions.height)
        }

        if (selectedItem?.configuration?.columnCount !== undefined) {
          // We'll use setColumnCount to update the column positions
          setColumnCount(selectedItem.configuration.columnCount, dimensions.width)
        }

        // Sync mountingStrip with selected furniture
        if (selectedItem?.configuration?.hasMountingStrip !== undefined) {
          setHasMountingStrip(selectedItem.configuration.hasMountingStrip)
        }
      }
    }
  }, [selectedFurnitureId, roomFurniture])

  // Initialize shelf and column counts from template if available
  useEffect(() => {
    if (initialTemplate?.configuration) {
      const config = initialTemplate.configuration

      // Set shelf count if specified in template
      if (config.shelfCount !== undefined) {
        setShelfCount(config.shelfCount, dimensions.height)
      }

      // Set column count if specified in template
      if (config.columnCount !== undefined) {
        setColumnCount(config.columnCount, dimensions.width)
      }

      // Set mounting strip if specified in template
      if (config.hasMountingStrip !== undefined) {
        setHasMountingStrip(config.hasMountingStrip)
      }
    }
  }, [initialTemplate, dimensions]) // Only run once when template or dimensions change

  // Handle changing furniture type
  const handleFurnitureTypeChange = (type: string) => {
    setFurnitureType(type)
    setDimensions({
      width: FURNITURE_TYPES[type].width,
      height: FURNITURE_TYPES[type].height,
      depth: FURNITURE_TYPES[type].depth,
    })

    // Reset selected compartment when changing furniture type
    selectCompartment(null)

    // Adjust base configuration based on furniture type
    if (type === "table" || type === "desk") {
      setBaseConfig({
        ...baseConfig,
        type: "legs",
        height: 15,
      })

      // Tables and desks typically don't have doors
      setDoorConfig({
        ...doorConfig,
        hasDoors: false,
      })

      // Tables and desks typically don't have drawers by default
      setDrawerConfig({
        ...drawerConfig,
        hasDrawers: type === "desk", // Only desks have drawers by default
      })
    } else if (type === "closet" || type === "cabinet") {
      // Default for cabinets, closets, etc.
      setBaseConfig({
        ...baseConfig,
        type: "standard",
        height: 0,
      })

      // Cabinets and closets typically have doors
      setDoorConfig({
        ...doorConfig,
        hasDoors: true,
      })

      // Cabinets might have drawers
      setDrawerConfig({
        ...drawerConfig,
        hasDrawers: type === "cabinet",
      })
    } else if (type === "sideboard") {
      // Sideboards, etc.
      setBaseConfig({
        ...baseConfig,
        type: "standard",
        height: 0,
      })

      // Sideboards typically have both doors and drawers
      setDoorConfig({
        ...doorConfig,
        hasDoors: true,
      })

      setDrawerConfig({
        ...drawerConfig,
        hasDrawers: true,
      })
    }
  }

  // Handle dimensions change
  const handleDimensionsChange = (newDimensions: {
    width: number
    height: number
    depth: number
  }) => {
    console.log("Dimensions changed:", newDimensions)
    setDimensions(newDimensions)

    // If there's a selected furniture piece, update its dimensions too
    if (selectedFurnitureId) {
      updateFurnitureDimensions(selectedFurnitureId, newDimensions)
    }
  }

  // Handle structure changes
  const handleShelfCountChange = (count: number) => {
    setShelfCount(count, dimensions.height)

    // Update shelf count for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          shelfCount: count,
        })
      }
    }
  }

  const handleColumnCountChange = (count: number) => {
    setColumnCount(count, dimensions.width)

    // Update column count for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          columnCount: count,
        })
      }
    }
  }

  // Toggle doors open/closed
  const toggleDoors = () => {
    setDoorsOpen(!doorsOpen)

    // Update doorsOpen configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          doorsOpen: !doorsOpen,
        })
      }
    }
  }

  // Toggle fasteners visibility
  const toggleFasteners = () => {
    setShowFasteners(!showFasteners)

    // Update showFasteners configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          showFasteners: !showFasteners,
        })
      }
    }
  }

  // Get the selected material price factor
  const getSelectedMaterialPrice = () => {
    const category = MATERIAL_CATEGORIES.find((cat) => cat.id === material)
    if (!category) return 1.0

    const option = category.options.find((opt) => opt.color === materialColor)
    return option ? option.price || 1.0 : 1.0
  }

  // Calculate price based on furniture configuration
  const calculatePrice = () => {
    const basePrice = BASE_PRICES[furnitureType as keyof typeof BASE_PRICES] || 199
    const materialFactor = getSelectedMaterialPrice()

    // Get finish factor
    const finishFactor = FINISHES.find((f) => f.id === finish)?.factor || 1.0

    // Calculate volume in cubic meters
    const volume = (dimensions.width * dimensions.height * dimensions.depth) / 1000000

    // Calculate component costs
    const doorCost = doorConfig.hasDoors ? (doorConfig.type === "double" ? 80 : 50) : 0
    const drawerCost = drawerConfig.hasDrawers ? drawerConfig.count * 40 : 0
    const shelfCost = shelfCount * 15
    const columnCost = columnCount * 20

    // More detailed back panel cost calculation
    let backCost = 20 // Base cost
    if (backPanelConfig.inset) {
      backCost += 10 // Inset construction costs more
    }
    if (backPanelConfig.thickness > 10) {
      backCost += (backPanelConfig.thickness - 10) * 2 // Thicker panels cost more
    }
    if (backPanelConfig.material === "solid-wood") {
      backCost *= 1.8 // Solid wood back panels are more expensive
    }

    const baseCost =
      baseConfig.type === "standard" ? 0 : baseConfig.type === "legs" ? 60 : baseConfig.type === "plinth" ? 40 : 50

    // Calculate total price
    const totalPrice =
      basePrice +
      volume * 1000 * materialFactor * finishFactor +
      doorCost +
      drawerCost +
      shelfCost +
      columnCost +
      backCost +
      baseCost

    return Math.round(totalPrice)
  }

  // Reset all configurations to defaults
  const handleReset = () => {
    // Reset furniture type and dimensions
    handleFurnitureTypeChange("closet")

    // Reset materials
    setMaterial("premium-decor")
    setMaterialColor(MATERIAL_CATEGORIES[0].options[0].color)
    setFinish("natural")

    // Reset back panel
    setBackPanelConfig({
      inset: false,
      thickness: 8,
      noOffset: false,
      material: "premium-decor",
      color: MATERIAL_CATEGORIES[0].options[0].color,
    })

    // Reset base
    setBaseConfig({
      type: "standard" as BaseType,
      height: 0,
      legStyle: "round",
      legColor: "#222222",
      hasAdjustableFeet: false,
    })

    // Reset doors
    setDoorConfig({
      hasDoors: true,
      type: "double",
      material: "premium-decor",
      color: MATERIAL_CATEGORIES[0].options[0].color,
      handleType: "bar",
      handleColor: "#C0C0C0",
      softClose: true,
    })

    // Reset drawers
    setDrawerConfig({
      hasDrawers: false,
      count: 2,
      material: "premium-decor",
      color: MATERIAL_CATEGORIES[0].options[0].color,
      handleType: "bar",
      handleColor: "#C0C0C0",
      softClose: true,
      fullExtension: false,
    })

    // Reset door animation
    setDoorsOpen(false)
  }

  // Prepare the current configuration for saving
  const prepareConfigurationForSave = () => {
    // Get the full collection of furniture in the room
    const allFurniture = roomFurniture.map((item) => ({
      id: item.id,
      type: item.type,
      position: item.position,
      rotation: item.rotation,
      dimensions: item.dimensions,
      configuration: item.configuration,
    }))

    // Main furniture configuration (focused on the active/selected piece)
    return {
      furniture_type: furnitureType,
      model_config: {
        type: furnitureType,
        shelfCount,
        columnCount,
        hasMountingStrip,
      },
      dimensions,
      materials: {
        material,
        materialColor,
        finish,
      },
      configuration: {
        backPanelConfig,
        baseConfig,
        doorConfig,
        drawerConfig,
        doorsOpen,
        hasMountingStrip,
        shelfCount,
        columnCount,
        // Include the full collection of furniture in the room
        roomFurniture: allFurniture,
        // Track which piece is currently selected
        selectedFurnitureId: selectedFurnitureId,
      },
    }
  }

  // Handle save configuration
  const handleSaveConfiguration = () => {
    setIsSaveModalOpen(true)
  }

  // Handle successful save
  const handleSaveSuccess = (savedConfig: SavedConfiguration) => {
    // Update existingConfigId to enable editing mode for future saves
    if (savedConfig.id) {
      setExistingConfigId(savedConfig.id)
    }

    // Provide feedback based on whether this was a new save or an update
    toast({
      title: existingConfigId ? "Design updated" : "Design saved",
      description: existingConfigId
        ? "Your furniture design has been updated successfully."
        : "Your furniture design has been saved successfully.",
    })
  }

  // Now add a function to update materials for the selected furniture
  const handleMaterialChange = (newMaterial: string) => {
    setMaterial(newMaterial)

    // Update material for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          material: newMaterial,
        })
      }
    }
  }

  const handleMaterialColorChange = (newColor: string) => {
    setMaterialColor(newColor)

    // Update material color for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          materialColor: newColor,
        })
      }
    }
  }

  const handleFinishChange = (newFinish: string) => {
    setFinish(newFinish)

    // Update finish for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          finish: newFinish,
        })
      }
    }
  }

  // Add handler function for back panel changes
  const handleBackPanelConfigChange = (newConfig: BackPanelConfig) => {
    setBackPanelConfig(newConfig)

    // Update back panel for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          backPanelConfig: newConfig,
        })
      }
    }
  }

  // Add handler function for base configuration changes
  const handleBaseConfigChange = (newConfig: BaseConfig) => {
    setBaseConfig(newConfig)

    // Update base configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          baseConfig: newConfig,
        })
      }
    }
  }

  // Add handler function for door configuration changes
  const handleDoorConfigChange = (newConfig: DoorConfig) => {
    setDoorConfig(newConfig)

    // Update door configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        // Log to verify the door config is being updated correctly
        console.log("Updating door config:", newConfig)

        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          doorConfig: newConfig,
          // Also update doorsOpen state to ensure consistency
          doorsOpen: doorsOpen,
        })
      }
    }
  }

  // Add handler function for drawer configuration changes
  const handleDrawerConfigChange = (newConfig: DrawerConfig) => {
    setDrawerConfig(newConfig)

    // Update drawer configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        console.log("Updating drawer config:", newConfig)

        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          drawerConfig: newConfig,
        })
      }
    }
  }

  // Handle mounting strip toggle
  const handleMountingStripChange = (hasStrip: boolean) => {
    setHasMountingStrip(hasStrip)

    // Update mounting strip for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          hasMountingStrip: hasStrip,
        })
      }
    }
  }

  // Add effect to monitor selected compartment changes
  useEffect(() => {
    if (selectedCompartment !== null) {
      setActiveTab("compartments")
      setLastSelectionEvent(`Compartment ${selectedCompartment + 1} selected as primary`)
      console.log("Primary compartment selection changed:", selectedCompartment)
    }
  }, [selectedCompartment])

  // Add separate effect for tracking multi-selection
  useEffect(() => {
    if (selectedCompartments.length > 0) {
      setActiveTab("compartments")
      setLastSelectionEvent(`${selectedCompartments.length} compartments selected`)
      console.log("Multiple compartments selected:", selectedCompartments)
    } else if (selectedCompartments.length === 0 && selectedCompartment === null) {
      setLastSelectionEvent("No compartments selected")
    }
  }, [selectedCompartments, selectedCompartment])

  // Add function to clear compartment selection
  const clearAllCompartmentSelections = () => {
    const clearCompartmentSelection = useFurnitureStore.getState().clearCompartmentSelection
    clearCompartmentSelection()
    setLastSelectionEvent("Cleared all selections")
  }

  // Render the debugging feedback component
  const renderDebugFeedback = () => {
    if (!lastSelectionEvent) return null

    return (
      <div className="fixed top-0 right-0 bg-blue-600 text-white p-2 text-sm z-50">
        {lastSelectionEvent}
        <button className="ml-2 bg-red-500 px-2 py-1 rounded" onClick={clearAllCompartmentSelections}>
          Clear
        </button>
      </div>
    )
  }

  // When initialTemplate changes, update the existingConfigId
  useEffect(() => {
    if (initialTemplate?.id) {
      setExistingConfigId(initialTemplate.id)
    }
  }, [initialTemplate])

  // Render fullscreen layout
  if (isFullscreen) {
    return (
      <div className="h-screen w-screen bg-black">
        <FurnitureBuilderCanvas
          materialProps={{
            material,
            materialColor,
            finish,
          }}
          dimensions={dimensions}
          furnitureType={furnitureType}
          baseConfig={baseConfig}
          doorsOpen={doorsOpen}
          doorConfig={doorConfig}
          drawerConfig={drawerConfig}
          showFasteners={showFasteners}
          isFullscreen={isFullscreen}
        />

        {/* Fullscreen exit button */}
        <Button
          variant="outline"
          size="sm"
          onClick={toggleFullscreen}
          className="absolute top-4 right-4 bg-black/50 text-white border-white/20 hover:bg-white/10"
        >
          <Minimize className="h-4 w-4 mr-2" />
          Exit Fullscreen
        </Button>
      </div>
    )
  }

  // Mobile Layout
  if (isMobile) {
    return (
      <div className="h-screen w-full flex flex-col">
        {/* Display debugging feedback */}
        {renderDebugFeedback()}

        {/* Mobile Header */}
        <div className="flex-shrink-0 bg-white border-b px-4 py-3">
          <div className="flex justify-between items-center">
            <h1 className="text-lg font-bold">Furniture Builder</h1>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="h-8 px-3"
              >
                <Menu className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={toggleFullscreen} className="h-8 px-3">
                <Maximize className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Canvas Area */}
        <div className="flex-1 relative">
          <div ref={canvasRef} className="h-full">
            <FurnitureBuilderCanvas
              materialProps={{
                material,
                materialColor,
                finish,
              }}
              dimensions={dimensions}
              furnitureType={furnitureType}
              baseConfig={baseConfig}
              doorsOpen={doorsOpen}
              doorConfig={doorConfig}
              drawerConfig={drawerConfig}
              showFasteners={showFasteners}
              isFullscreen={isFullscreen}
            />
          </div>

          {/* Mobile Floating Controls */}
          <div className="absolute top-4 right-4 flex flex-col gap-2">
            {doorConfig.hasDoors && (
              <Button variant="outline" size="sm" onClick={toggleDoors} className="text-xs h-8 px-3 bg-white/90">
                {doorsOpen ? "Close" : "Open"}
              </Button>
            )}

            <Button
              variant={isMagnetizationEnabled ? "default" : "outline"}
              size="sm"
              onClick={toggleMagnetization}
              className="text-xs h-8 px-3 bg-white/90"
            >
              Snap
            </Button>

            {selectedFurnitureId && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => removeFurniture(selectedFurnitureId)}
                className="text-xs h-8 px-3"
              >
                Remove
              </Button>
            )}
          </div>

          {/* Mobile Info Panel */}
          <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-sm p-3 rounded-lg shadow-lg">
            <div className="flex justify-between items-center text-sm">
              <div>
                <p className="font-medium">{furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1)}</p>
                <p className="text-xs text-gray-500">
                  {dimensions.width}×{dimensions.height}×{dimensions.depth} cm
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-lg">${calculatePrice()}</p>
                <p className="text-xs text-gray-500">Estimated</p>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <div className="flex-shrink-0 bg-white border-t">
          <div className="grid grid-cols-3 gap-1 p-2">
            <Button
              variant={activeMobilePanel === "library" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveMobilePanel(activeMobilePanel === "library" ? null : "library")}
              className="flex flex-col items-center gap-1 h-12"
            >
              <Package className="h-4 w-4" />
              <span className="text-xs">Library</span>
            </Button>

            <Button
              variant={activeMobilePanel === "controls" ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveMobilePanel(activeMobilePanel === "controls" ? null : "controls")}
              className="flex flex-col items-center gap-1 h-12"
            >
              <Settings className="h-4 w-4" />
              <span className="text-xs">Controls</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                toast({
                  title: "Added to cart",
                  description: `${furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1)} has been added to your cart.`,
                  variant: "default",
                })
              }}
              className="flex flex-col items-center gap-1 h-12"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="text-xs">Cart</span>
            </Button>
          </div>
        </div>

        {/* Mobile Slide-up Panels */}
        {activeMobilePanel && (
          <div className="fixed inset-0 z-50 bg-black/50" onClick={() => setActiveMobilePanel(null)}>
            <div
              className="absolute bottom-0 left-0 right-0 bg-white rounded-t-xl max-h-[70vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-medium">
                    {activeMobilePanel === "library" ? "Furniture Library" : "Controls"}
                  </h2>
                  <Button variant="ghost" size="sm" onClick={() => setActiveMobilePanel(null)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="overflow-y-auto max-h-[calc(70vh-80px)]">
                {activeMobilePanel === "library" ? (
                  <div className="p-4 space-y-4">
                    <FurnitureLibrary />

                    {/* Current Furniture Display */}
                    <div>
                      <h3 className="font-medium mb-2">Current Furniture</h3>
                      <div className="space-y-2">
                        {roomFurniture.length === 0 ? (
                          <p className="text-sm text-gray-500">No furniture added yet.</p>
                        ) : (
                          roomFurniture.map((item) => (
                            <div
                              key={item.id}
                              className={`p-3 rounded-md cursor-pointer ${selectedFurnitureId === item.id ? "bg-blue-50 border border-blue-200" : "hover:bg-gray-100"}`}
                              onClick={() => {
                                selectFurniture(item.id)
                                setActiveMobilePanel(null)
                              }}
                            >
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-medium capitalize">{item.type}</p>
                                  <p className="text-sm text-gray-500">
                                    {item.dimensions.width}×{item.dimensions.height}×{item.dimensions.depth} cm
                                  </p>
                                </div>
                                {selectedFurnitureId === item.id && (
                                  <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full">
                                    Selected
                                  </span>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4">
                    <Tabs value={activeTab} onValueChange={setActiveTab}>
                      <TabsList className="w-full grid grid-cols-2 mb-4">
                        <TabsTrigger value="size">Size</TabsTrigger>
                        <TabsTrigger value="materials">Materials</TabsTrigger>
                      </TabsList>

                      <TabsList className="w-full grid grid-cols-2 mb-4">
                        <TabsTrigger value="structure">Structure</TabsTrigger>
                        <TabsTrigger value="doors">Doors</TabsTrigger>
                      </TabsList>

                      <TabsContent value="size">
                        <SizeTab
                          furnitureType={furnitureType}
                          dimensions={dimensions}
                          setDimensions={handleDimensionsChange}
                        />
                      </TabsContent>

                      <TabsContent value="materials">
                        <MaterialTab
                          furnitureType={furnitureType}
                          material={material}
                          setMaterial={handleMaterialChange}
                          materialColor={materialColor}
                          setMaterialColor={handleMaterialColorChange}
                          finish={finish}
                          setFinish={handleFinishChange}
                        />
                      </TabsContent>

                      <TabsContent value="structure">
                        <StructureTab
                          furnitureType={furnitureType}
                          shelfCount={shelfCount}
                          setShelfCount={handleShelfCountChange}
                          columnCount={columnCount}
                          setColumnCount={handleColumnCountChange}
                          hasMountingStrip={hasMountingStrip}
                          setHasMountingStrip={handleMountingStripChange}
                          dimensions={dimensions}
                        />
                      </TabsContent>

                      <TabsContent value="doors">
                        <DoorsTab
                          furnitureType={furnitureType}
                          doorConfig={doorConfig}
                          setDoorConfig={handleDoorConfigChange}
                          columnCount={columnCount}
                        />
                      </TabsContent>
                    </Tabs>

                    <div className="mt-6 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <Button variant="outline" onClick={handleReset} className="h-10">
                          <RotateCcw className="h-4 w-4 mr-2" />
                          Reset
                        </Button>
                        <Button variant="outline" onClick={handleSaveConfiguration} className="h-10">
                          <Save className="h-4 w-4 mr-2" />
                          Save
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Save Configuration Modal */}
        <SaveConfigurationModal
          isOpen={isSaveModalOpen}
          onClose={() => setIsSaveModalOpen(false)}
          currentConfig={prepareConfigurationForSave()}
          onSaveSuccess={handleSaveSuccess}
          existingConfigId={existingConfigId}
        />
      </div>
    )
  }

  // Tablet Layout
  if (isTablet) {
    return (
      <div className="h-screen w-full">
        {renderDebugFeedback()}

        <div className="h-full flex flex-col">
          {/* Tablet Header */}
          <div className="flex-shrink-0 bg-white border-b px-4 py-2">
            <div className="flex justify-between items-center">
              <h1 className="text-xl font-bold">Furniture Builder</h1>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={toggleFullscreen}>
                  <Maximize className="h-4 w-4 mr-2" />
                  Fullscreen
                </Button>
              </div>
            </div>
          </div>

          {/* Tablet Main Content */}
          <div className="flex-1 flex overflow-hidden">
            {/* Tablet Left Panel - Collapsible */}
            <div
              className={`${isMobileMenuOpen ? "w-72" : "w-16"} transition-all duration-300 flex-shrink-0 bg-white border-r overflow-hidden`}
            >
              <div className="p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="w-full justify-start mb-4"
                >
                  <Menu className="h-4 w-4" />
                  {isMobileMenuOpen && <span className="ml-2">Hide Panel</span>}
                </Button>

                {isMobileMenuOpen && (
                  <div className="space-y-4 overflow-y-auto">
                    <FurnitureLibrary />

                    <div>
                      <h3 className="font-medium mb-2">Current Furniture</h3>
                      <div className="space-y-2">
                        {roomFurniture.map((item) => (
                          <div
                            key={item.id}
                            className={`p-2 rounded-md cursor-pointer text-sm ${selectedFurnitureId === item.id ? "bg-blue-50 border border-blue-200" : "hover:bg-gray-100"}`}
                            onClick={() => selectFurniture(item.id)}
                          >
                            <p className="font-medium capitalize">{item.type}</p>
                            <p className="text-xs text-gray-500">
                              {item.dimensions.width}×{item.dimensions.height}×{item.dimensions.depth} cm
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Tablet Canvas Area */}
            <div className="flex-1 flex flex-col">
              <div className="flex-1 bg-white relative">
                <div ref={canvasRef} className="h-full">
                  <FurnitureBuilderCanvas
                    materialProps={{
                      material,
                      materialColor,
                      finish,
                    }}
                    dimensions={dimensions}
                    furnitureType={furnitureType}
                    baseConfig={baseConfig}
                    doorsOpen={doorsOpen}
                    doorConfig={doorConfig}
                    drawerConfig={drawerConfig}
                    showFasteners={showFasteners}
                    isFullscreen={isFullscreen}
                  />
                </div>
              </div>

              {/* Tablet Bottom Controls */}
              <div className="h-48 bg-white border-t overflow-y-auto">
                <div className="p-4">
                  <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="w-full grid grid-cols-4 mb-4">
                      <TabsTrigger value="size" className="text-sm">
                        Size
                      </TabsTrigger>
                      <TabsTrigger value="materials" className="text-sm">
                        Materials
                      </TabsTrigger>
                      <TabsTrigger value="structure" className="text-sm">
                        Structure
                      </TabsTrigger>
                      <TabsTrigger value="doors" className="text-sm">
                        Doors
                      </TabsTrigger>
                    </TabsList>

                    <div className="h-32 overflow-y-auto">
                      <TabsContent value="size">
                        <SizeTab
                          furnitureType={furnitureType}
                          dimensions={dimensions}
                          setDimensions={handleDimensionsChange}
                        />
                      </TabsContent>

                      <TabsContent value="materials">
                        <MaterialTab
                          furnitureType={furnitureType}
                          material={material}
                          setMaterial={handleMaterialChange}
                          materialColor={materialColor}
                          setMaterialColor={handleMaterialColorChange}
                          finish={finish}
                          setFinish={handleFinishChange}
                        />
                      </TabsContent>

                      <TabsContent value="structure">
                        <StructureTab
                          furnitureType={furnitureType}
                          shelfCount={shelfCount}
                          setShelfCount={handleShelfCountChange}
                          columnCount={columnCount}
                          setColumnCount={handleColumnCountChange}
                          hasMountingStrip={hasMountingStrip}
                          setHasMountingStrip={handleMountingStripChange}
                          dimensions={dimensions}
                        />
                      </TabsContent>

                      <TabsContent value="doors">
                        <DoorsTab
                          furnitureType={furnitureType}
                          doorConfig={doorConfig}
                          setDoorConfig={handleDoorConfigChange}
                          columnCount={columnCount}
                        />
                      </TabsContent>
                    </div>
                  </Tabs>
                </div>
              </div>
            </div>
          </div>
        </div>

        <SaveConfigurationModal
          isOpen={isSaveModalOpen}
          onClose={() => setIsSaveModalOpen(false)}
          currentConfig={prepareConfigurationForSave()}
          onSaveSuccess={handleSaveSuccess}
          existingConfigId={existingConfigId}
        />
      </div>
    )
  }

  // Desktop Layout (existing code remains the same)
  return (
    <div className="h-screen w-full">
      {/* Display debugging feedback */}
      {renderDebugFeedback()}

      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="flex-shrink-0 bg-white border-b px-4 py-2">
          <div className="flex justify-between items-center">
            <h1 className="text-xl font-bold">Furniture Builder</h1>
            <Button variant="outline" size="sm" onClick={toggleFullscreen} className="flex items-center gap-2">
              <Maximize className="h-4 w-4" />
              Fullscreen
            </Button>
          </div>
        </div>

        {/* Main content area */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Panel - Library and Current Furniture */}
          <div className="w-80 flex-shrink-0 bg-white border-r overflow-y-auto">
            <div className="p-4 space-y-6">
              {/* Furniture Library */}
              <FurnitureLibrary className="bg-gray-50 p-4 rounded-lg" />

              {/* Current Furniture Display */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h2 className="text-lg font-medium mb-4">Current Furniture</h2>
                <div className="space-y-2">
                  {roomFurniture.length === 0 ? (
                    <p className="text-sm text-gray-500">No furniture added yet. Drag items from the library above.</p>
                  ) : (
                    roomFurniture.map((item) => (
                      <div
                        key={item.id}
                        className={`p-2 rounded-md cursor-pointer ${selectedFurnitureId === item.id ? "bg-blue-50 border border-blue-200" : "hover:bg-gray-100"}`}
                        onClick={() => selectFurniture(item.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium capitalize text-sm">{item.type}</p>
                            <p className="text-xs text-gray-500">
                              {item.dimensions.width}x{item.dimensions.height}x{item.dimensions.depth} cm
                            </p>
                          </div>
                          {selectedFurnitureId === item.id && (
                            <span className="text-xs bg-blue-500 text-white px-1.5 py-0.5 rounded-full">Selected</span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Furniture Type Selection */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h2 className="text-lg font-medium mb-4">Furniture Type</h2>
                <FurnitureTypeDropdown value={furnitureType} onValueChange={handleFurnitureTypeChange} />
              </div>
            </div>
          </div>

          {/* Main Canvas Area - Full width */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1 bg-white">
              <div className="h-full relative">
                <div className="flex justify-between items-center p-4 border-b">
                  <h2 className="text-lg font-medium">Design Canvas</h2>

                  <div className="flex gap-2">
                    {doorConfig.hasDoors && (
                      <Button variant="outline" size="sm" onClick={toggleDoors} className="text-xs h-8 px-3">
                        {doorsOpen ? "Close Doors" : "Open Doors"}
                      </Button>
                    )}

                    <Button
                      variant={isMagnetizationEnabled ? "default" : "outline"}
                      size="sm"
                      onClick={toggleMagnetization}
                      className="text-xs h-8 px-3"
                    >
                      {isMagnetizationEnabled ? "Magnetization: On" : "Magnetization: Off"}
                    </Button>

                    <Button
                      variant={showFasteners ? "default" : "outline"}
                      size="sm"
                      onClick={toggleFasteners}
                      className="text-xs h-8 px-3"
                    >
                      {showFasteners ? "Hide Fasteners" : "Show Fasteners"}
                    </Button>

                    {selectedFurnitureId && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => removeFurniture(selectedFurnitureId)}
                        className="text-xs h-8 px-3"
                      >
                        Remove Selected
                      </Button>
                    )}
                  </div>
                </div>

                <div ref={canvasRef} className="h-[calc(100%-4rem)]">
                  <FurnitureBuilderCanvas
                    materialProps={{
                      material,
                      materialColor,
                      finish,
                    }}
                    dimensions={dimensions}
                    furnitureType={furnitureType}
                    baseConfig={baseConfig}
                    doorsOpen={doorsOpen}
                    doorConfig={doorConfig}
                    drawerConfig={drawerConfig}
                    showFasteners={showFasteners}
                    isFullscreen={isFullscreen}
                  />
                </div>

                <div className="absolute bottom-4 left-4 text-xs text-gray-500 bg-white/80 p-2 rounded">
                  <p>Drag and drop furniture from the library. Drag items in the canvas to reposition them.</p>
                  <p className="mt-1">
                    Selected items: {selectedFurnitureId ? 1 : 0} | Total items: {roomFurniture.length}
                    {selectedCompartment !== null && (
                      <span className="ml-2 text-blue-600">Compartment {selectedCompartment + 1} selected</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Configuration Controls */}
          <div className="w-80 flex-shrink-0 bg-white border-l overflow-y-auto">
            <div className="p-4">
              <Tabs defaultValue="size" value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="w-full grid grid-cols-2 mb-4">
                  <TabsTrigger value="size" className="text-sm">
                    Size
                  </TabsTrigger>
                  <TabsTrigger value="structure" className="text-sm">
                    Structure
                  </TabsTrigger>
                </TabsList>

                <TabsList className="w-full grid grid-cols-2 mb-4">
                  <TabsTrigger
                    value="compartments"
                    className={`text-sm flex items-center justify-center ${selectedCompartments.length > 0 ? "bg-blue-50" : ""}`}
                  >
                    <span className="truncate">Compartments</span>
                    {selectedCompartments.length > 0 && (
                      <span className="ml-1 text-xs bg-blue-200 text-blue-800 px-1 py-0.5 rounded-full">
                        {selectedCompartments.length > 1 ? `${selectedCompartments.length}` : selectedCompartment! + 1}
                      </span>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="materials" className="text-sm">
                    Materials
                  </TabsTrigger>
                </TabsList>

                <TabsList className="w-full grid grid-cols-2 mb-4">
                  <TabsTrigger value="back" className="text-sm">
                    Back
                  </TabsTrigger>
                  <TabsTrigger value="base" className="text-sm">
                    Base
                  </TabsTrigger>
                </TabsList>

                <TabsList className="w-full grid grid-cols-2 mb-4">
                  <TabsTrigger value="doors" className="text-sm">
                    Doors
                  </TabsTrigger>
                  <TabsTrigger value="drawers" className="text-sm">
                    Drawers
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="size">
                  <SizeTab
                    furnitureType={furnitureType}
                    dimensions={dimensions}
                    setDimensions={handleDimensionsChange}
                  />
                </TabsContent>

                <TabsContent value="structure">
                  <StructureTab
                    furnitureType={furnitureType}
                    shelfCount={shelfCount}
                    setShelfCount={handleShelfCountChange}
                    columnCount={columnCount}
                    setColumnCount={handleColumnCountChange}
                    hasMountingStrip={hasMountingStrip}
                    setHasMountingStrip={handleMountingStripChange}
                    dimensions={dimensions}
                  />
                </TabsContent>

                <TabsContent value="compartments">
                  <CompartmentTab furnitureType={furnitureType} />
                </TabsContent>

                <TabsContent value="materials">
                  <MaterialTab
                    furnitureType={furnitureType}
                    material={material}
                    setMaterial={handleMaterialChange}
                    materialColor={materialColor}
                    setMaterialColor={handleMaterialColorChange}
                    finish={finish}
                    setFinish={handleFinishChange}
                  />
                </TabsContent>

                <TabsContent value="back">
                  <BackTab
                    furnitureType={furnitureType}
                    backPanelConfig={backPanelConfig}
                    setBackPanelConfig={handleBackPanelConfigChange}
                  />
                </TabsContent>

                <TabsContent value="base">
                  <BaseTab
                    furnitureType={furnitureType}
                    baseConfig={baseConfig}
                    setBaseConfig={handleBaseConfigChange}
                  />
                </TabsContent>

                <TabsContent value="doors">
                  <DoorsTab
                    furnitureType={furnitureType}
                    doorConfig={doorConfig}
                    setDoorConfig={handleDoorConfigChange}
                    columnCount={columnCount}
                  />
                </TabsContent>

                <TabsContent value="drawers">
                  <DrawersTab
                    furnitureType={furnitureType}
                    drawerConfig={drawerConfig}
                    setDrawerConfig={handleDrawerConfigChange}
                    compartmentHeight={selectedCompartment !== null ? 70 : dimensions.height}
                  />
                </TabsContent>
              </Tabs>

              <Separator className="my-6" />

              <div className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Estimated Price:</span>
                    <span className="text-2xl font-bold">${calculatePrice()}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Price includes materials, labor, and all selected components
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button
                    variant="outline"
                    onClick={handleReset}
                    className="flex items-center justify-center gap-2 text-sm h-10"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Reset</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleSaveConfiguration}
                    className="flex items-center justify-center gap-2 text-sm h-10"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save</span>
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button
                    variant="outline"
                    className="flex items-center justify-center gap-2 text-sm h-10"
                    onClick={() => {
                      toast({
                        title: "Added to cart",
                        description: `${furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1)} has been added to your cart.`,
                        variant: "default",
                      })
                    }}
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>Add to Cart</span>
                  </Button>

                  <CutListModal
                    furnitureType={furnitureType}
                    dimensions={dimensions}
                    hasDoors={doorConfig.hasDoors}
                    shelfCount={shelfCount}
                    columnCount={columnCount}
                    materialCategory={material}
                    materialOption={materialColor}
                    canvasRef={canvasRef}
                  />
                </div>

                <OrderModal
                  furnitureType={furnitureType}
                  dimensions={dimensions}
                  hasDoors={doorConfig.hasDoors}
                  hasDrawers={drawerConfig.hasDrawers}
                  shelfCount={shelfCount}
                  columnCount={columnCount}
                  material={material}
                  materialColor={materialColor}
                  drawerConfig={drawerConfig}
                  doorConfig={doorConfig}
                  baseConfig={baseConfig}
                  backPanelConfig={backPanelConfig}
                  canvasRef={canvasRef}
                  price={calculatePrice()}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add the SaveConfigurationModal component */}
      <SaveConfigurationModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        currentConfig={prepareConfigurationForSave()}
        onSaveSuccess={handleSaveSuccess}
        existingConfigId={existingConfigId}
      />
    </div>
  )
}
