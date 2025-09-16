"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import type React from "react"

import { Separator } from "@/components/ui/separator"
import { useFurnitureStore } from "@/store/furniture-store"
import { FURNITURE_TYPES, MATERIAL_CATEGORIES } from "@/constants/furniture-constants"
import type { BaseConfig, BaseType } from "@/components/furniture-tabs/base-tab"
import type { DoorConfig } from "@/components/furniture-tabs/doors-tab"
import type { DrawerConfig } from "@/components/furniture-tabs/drawers-tab"
import { toast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Home, Grid3X3, RotateCcw, Save, ShoppingCart, FileText, Package, Settings, Library } from "lucide-react"
import { FurnitureBuilderCanvas } from "@/components/furniture-builder-canvas"
import SaveDesignDialog, { type SaveDesignDialogValues } from "@/components/save-design-dialog"
import SignInDialog from "@/components/sign-in-dialog"
import { getSupabaseClient } from "@/utils/supabase-client"
import { CutListModal } from "@/components/cut-list-modal"

// Import new configuration tabs
import { DimensionsTab } from "@/components/furniture-tabs/dimensions-tab"
import { CorpusTab } from "@/components/furniture-tabs/corpus-tab"
import { InteriorTab } from "@/components/furniture-tabs/interior-tab"
import { FrontsTab } from "@/components/furniture-tabs/fronts-tab"
import { ColorsTab } from "@/components/furniture-tabs/colors-tab"
import { HandlesTab } from "@/components/furniture-tabs/handles-tab"

// Simple Furniture Library Component
function FurnitureLibrary({ className }: { className?: string }) {
  const furnitureModels = [
    {
      id: "wardrobe-basic",
      name: "Basic Wardrobe",
      type: "wardrobe",
      width: 80,
      height: 200,
      depth: 60,
      icon: (
        <svg viewBox="0 0 100 120" className="w-16 h-20">
          <rect x="10" y="10" width="80" height="100" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="50" y1="10" x2="50" y2="110" stroke="currentColor" strokeWidth="1" />
          <circle cx="35" cy="60" r="2" fill="currentColor" />
          <circle cx="65" cy="60" r="2" fill="currentColor" />
        </svg>
      ),
    },
    {
      id: "wardrobe-drawers",
      name: "Wardrobe with Drawers",
      type: "wardrobe",
      width: 80,
      height: 200,
      depth: 60,
      icon: (
        <svg viewBox="0 0 100 120" className="w-16 h-20">
          <rect x="10" y="10" width="80" height="100" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="50" y1="10" x2="50" y2="70" stroke="currentColor" strokeWidth="1" />
          <rect x="10" y="70" width="80" height="10" fill="none" stroke="currentColor" strokeWidth="1" />
          <rect x="10" y="80" width="80" height="10" fill="none" stroke="currentColor" strokeWidth="1" />
          <rect x="10" y="90" width="80" height="10" fill="none" stroke="currentColor" strokeWidth="1" />
          <rect x="10" y="100" width="80" height="10" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="35" cy="40" r="2" fill="currentColor" />
          <circle cx="65" cy="40" r="2" fill="currentColor" />
          <line x1="85" y1="75" x2="88" y2="75" stroke="currentColor" strokeWidth="1" />
          <line x1="85" y1="85" x2="88" y2="85" stroke="currentColor" strokeWidth="1" />
          <line x1="85" y1="95" x2="88" y2="95" stroke="currentColor" strokeWidth="1" />
          <line x1="85" y1="105" x2="88" y2="105" stroke="currentColor" strokeWidth="1" />
        </svg>
      ),
    },
    {
      id: "closet-tall",
      name: "Tall Closet",
      type: "closet",
      width: 60,
      height: 220,
      depth: 50,
      icon: (
        <svg viewBox="0 0 100 120" className="w-16 h-20">
          <rect x="15" y="5" width="70" height="110" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="50" y1="5" x2="50" y2="115" stroke="currentColor" strokeWidth="1" />
          <circle cx="40" cy="60" r="2" fill="currentColor" />
          <circle cx="60" cy="60" r="2" fill="currentColor" />
        </svg>
      ),
    },
    {
      id: "bookshelf-5tier",
      name: "5-Tier Bookshelf",
      type: "bookshelf",
      width: 80,
      height: 180,
      depth: 30,
      icon: (
        <svg viewBox="0 0 100 120" className="w-16 h-20">
          <rect x="10" y="10" width="80" height="100" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="10" y1="30" x2="90" y2="30" stroke="currentColor" strokeWidth="1" />
          <line x1="10" y1="50" x2="90" y2="50" stroke="currentColor" strokeWidth="1" />
          <line x1="10" y1="70" x2="90" y2="70" stroke="currentColor" strokeWidth="1" />
          <line x1="10" y1="90" x2="90" y2="90" stroke="currentColor" strokeWidth="1" />
        </svg>
      ),
    },
    {
      id: "cabinet-kitchen",
      name: "Kitchen Cabinet",
      type: "cabinet",
      width: 60,
      height: 90,
      depth: 35,
      icon: (
        <svg viewBox="0 0 100 120" className="w-16 h-20">
          <rect x="10" y="30" width="80" height="80" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="50" y1="30" x2="50" y2="110" stroke="currentColor" strokeWidth="1" />
          <circle cx="35" cy="70" r="2" fill="currentColor" />
          <circle cx="65" cy="70" r="2" fill="currentColor" />
        </svg>
      ),
    },
    {
      id: "table-dining",
      name: "Dining Table",
      type: "table",
      width: 160,
      height: 75,
      depth: 90,
      icon: (
        <svg viewBox="0 0 100 120" className="w-16 h-20">
          <rect x="10" y="40" width="80" height="8" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="20" y1="48" x2="20" y2="100" stroke="currentColor" strokeWidth="2" />
          <line x1="80" y1="48" x2="80" y2="100" stroke="currentColor" strokeWidth="2" />
          <line x1="20" y1="100" x2="25" y2="100" stroke="currentColor" strokeWidth="2" />
          <line x1="75" y1="100" x2="80" y2="100" stroke="currentColor" strokeWidth="2" />
        </svg>
      ),
    },
    {
      id: "desk-office",
      name: "Office Desk",
      type: "desk",
      width: 120,
      height: 75,
      depth: 60,
      icon: (
        <svg viewBox="0 0 100 120" className="w-16 h-20">
          <rect x="10" y="40" width="80" height="8" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="15" y1="48" x2="15" y2="100" stroke="currentColor" strokeWidth="2" />
          <line x1="85" y1="48" x2="85" y2="100" stroke="currentColor" strokeWidth="2" />
          <rect x="65" y="55" width="20" height="30" fill="none" stroke="currentColor" strokeWidth="1" />
          <line x1="75" y1="55" x2="75" y2="85" stroke="currentColor" strokeWidth="1" />
          <line x1="65" y1="70" x2="85" y2="70" stroke="currentColor" strokeWidth="1" />
        </svg>
      ),
    },
    {
      id: "sideboard-low",
      name: "Low Sideboard",
      type: "sideboard",
      width: 150,
      height: 80,
      depth: 45,
      icon: (
        <svg viewBox="0 0 100 120" className="w-16 h-20">
          <rect x="5" y="50" width="90" height="40" fill="none" stroke="currentColor" strokeWidth="2" />
          <line x1="35" y1="50" x2="35" y2="90" stroke="currentColor" strokeWidth="1" />
          <line x1="65" y1="50" x2="65" y2="90" stroke="currentColor" strokeWidth="1" />
          <circle cx="20" cy="70" r="2" fill="currentColor" />
          <circle cx="50" cy="70" r="2" fill="currentColor" />
          <circle cx="80" cy="70" r="2" fill="currentColor" />
        </svg>
      ),
    },
  ]

  const handleDragStart = (e: React.DragEvent, model: any) => {
    const dragData = {
      id: model.id,
      name: model.name,
      type: model.type,
      width: model.width,
      height: model.height,
      depth: model.depth,
    }
    e.dataTransfer.setData("application/json", JSON.stringify(dragData))
  }

  const handleAddFurniture = (model: any) => {
    const roomFurniture = useFurnitureStore.getState().furniture || []

    console.log("[v0] Room furniture count:", roomFurniture.length)
    console.log("[v0] Adding furniture - triggering 3D model refresh")

    // Collision detection function (same as in furniture-builder-canvas.tsx)
    function checkFurnitureCollision(
      furniture1: { position: [number, number, number]; dimensions: { width: number; height: number; depth: number } },
      furniture2: { position: [number, number, number]; dimensions: { width: number; height: number; depth: number } },
      tolerance = 0.1, // Larger tolerance for better separation
    ): boolean {
      const [x1, y1, z1] = furniture1.position
      const [x2, y2, z2] = furniture2.position

      // Convert dimensions from cm to meters and get half dimensions for bounding box
      const halfWidth1 = furniture1.dimensions.width / 100 / 2
      const halfDepth1 = furniture1.dimensions.depth / 100 / 2
      const halfWidth2 = furniture2.dimensions.width / 100 / 2
      const halfDepth2 = furniture2.dimensions.depth / 100 / 2

      // Calculate bounding box edges
      const left1 = x1 - halfWidth1 - tolerance
      const right1 = x1 + halfWidth1 + tolerance
      const front1 = z1 - halfDepth1 - tolerance
      const back1 = z1 + halfDepth1 + tolerance

      const left2 = x2 - halfWidth2
      const right2 = x2 + halfWidth2
      const front2 = z2 - halfDepth2
      const back2 = z2 + halfDepth2

      // Check if bounding boxes overlap
      const xOverlap = !(right1 < left2 || right2 < left1)
      const zOverlap = !(back1 < front2 || back2 < front1)

      return xOverlap && zOverlap
    }

    // Find non-overlapping position function (same logic as handleCloneFurniture)
    const findNonOverlappingPosition = (dimensions: any): [number, number, number] => {
      const width = (dimensions?.width || 80) / 100 // Convert cm to meters
      const depth = (dimensions?.depth || 60) / 100 // Convert cm to meters
      const minGap = 0.2 // 20cm minimum gap between furniture pieces

      // Start from origin and keep increasing offset until no collision
      let offsetMultiplier = 0
      const maxAttempts = 20

      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const testPosition: [number, number, number] = [(width + minGap) * offsetMultiplier, 0, 0]

        const testFurniture = {
          position: testPosition,
          dimensions: dimensions || { width: 80, height: 180, depth: 60 },
        }

        let hasCollision = false
        if (Array.isArray(roomFurniture) && roomFurniture.length > 0) {
          for (const existingFurniture of roomFurniture) {
            if (
              checkFurnitureCollision(testFurniture, {
                position: existingFurniture.position,
                dimensions: existingFurniture.dimensions || { width: 80, height: 180, depth: 60 },
              })
            ) {
              hasCollision = true
              break
            }
          }
        }

        if (!hasCollision) {
          console.log(`[v0] Found collision-free position at attempt ${attempt + 1}: [${testPosition.join(", ")}]`)
          return testPosition
        }

        // Increase offset for next attempt
        offsetMultiplier += 1
        console.log(`[v0] Attempt ${attempt + 1} failed, trying offset multiplier: ${offsetMultiplier}`)
      }

      // Final fallback - place very far to the right
      const fallbackPosition: [number, number, number] = [
        width * 10, // Very far to the right
        0,
        0,
      ]
      console.log(`[v0] Using extreme fallback position: [${fallbackPosition.join(", ")}]`)
      return fallbackPosition
    }

    const newFurniture = {
      id: `furniture-${Date.now()}`,
      type: model.type,
      position: findNonOverlappingPosition({
        width: model.width,
        height: model.height,
        depth: model.depth,
      }),
      rotation: [0, 0, 0] as [number, number, number],
      dimensions: {
        width: model.width,
        height: model.height,
        depth: model.depth,
      },
      configuration: {
        material: "premium-decor",
        materialColor: "#FFFFFF",
        finish: "natural",
        doorConfig: {
          hasDoors: ["closet", "cabinet", "sideboard", "wardrobe"].includes(model.type),
          type: "double",
          material: "premium-decor",
          color: "#FFFFFF",
          handleType: "bar",
          handleColor: "#C0C0C0",
          softClose: true,
        },
        drawerConfig: {
          hasDrawers: model.id === "wardrobe-drawers" || model.type === "desk",
          count: 2,
          material: "premium-decor",
          color: "#FFFFFF",
          handleType: "bar",
          handleColor: "#C0C0C0",
          softClose: true,
          fullExtension: false,
        },
        doorsOpen: false,
        hasMountingStrip: false,
        shelfCount: model.type === "bookshelf" ? 4 : 0,
        columnCount: 0,
        customDividers: [],
      },
    }

    useFurnitureStore.getState().addFurniture(newFurniture)
    useFurnitureStore.getState().selectFurniture(newFurniture.id)
    
    // Force 3D model refresh by updating a refresh trigger
    useFurnitureStore.getState().triggerModelRefresh()
    
    toast({
      title: "Furniture added",
      description: `${model.name} has been added to your design.`,
    })
  }

  return (
    <div className={className}>
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-lg font-medium">Furniture Library</h3>
        <p className="text-sm text-gray-500 mt-1">Drag items to the canvas or click to add</p>
      </div>

      <div className="p-4 space-y-3 overflow-y-auto">
        {furnitureModels.map((model) => (
          <div
            key={model.id}
            className="border border-gray-200 rounded-lg p-2 sm:p-3 cursor-pointer hover:bg-gray-50 transition-colors"
            draggable
            onDragStart={(e) => handleDragStart(e, model)}
            onClick={() => handleAddFurniture(model)}
          >
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="text-gray-600 flex-shrink-0 w-12 h-12 sm:w-auto sm:h-auto flex items-center justify-center">
                {model.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-xs sm:text-sm text-gray-900 truncate">{model.name}</p>
                <p className="text-xs text-gray-500 mt-1">
                  W/H/D (cm): {model.width} / {model.height} / {model.depth}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Define interfaces for new configuration system
interface BackPanelConfig {
  inset: boolean
  thickness: number
  noOffset?: boolean
  material?: string
  color?: string
}

interface CompartmentConfig {
  id: string
  type: "empty" | "shelves" | "drawers" | "hanging-rod" | "shoe-rack" | "pull-out-basket"
  shelfCount?: number
  drawerCount?: number
  rodHeight?: number
  hasLighting?: boolean
}

interface FrontConfig {
  id: string
  type: "none" | "single-door" | "double-door" | "sliding-door" | "fold-door"
  hingeType?: "standard" | "soft-close" | "push-to-open" | "tip-on"
  hingePosition?: "left" | "right" | "both"
  openingAngle?: number
}

interface ColorConfig {
  bodyMaterial: string
  bodyColor: string
  frontMaterial: string
  frontColor: string
  backMaterial: string
  backColor: string
}

interface HandleConfig {
  type: "none" | "bar" | "knob" | "edge" | "rail" | "bow" | "shell"
  material: "stainless-steel" | "black-steel" | "brass" | "chrome" | "wood" | "leather"
  color: string
  size: "small" | "medium" | "large"
  position: "center" | "top" | "bottom"
  spacing?: number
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
  id?: string
}

// Base prices for different furniture types
const BASE_PRICES = {
  closet: 199,
  table: 299,
  cabinet: 249,
  desk: 279,
  sideboard: 349,
  wardrobe: 299,
  bookshelf: 179,
}

interface HybridFurnitureBuilderProps {
  initialTemplate?: TemplateData | null
}

export default function HybridFurnitureBuilder({ initialTemplate = null }: HybridFurnitureBuilderProps) {
  const router = useRouter()
  const supabase = getSupabaseClient()
  const [furnitureType, setFurnitureType] = useState<string>(initialTemplate?.type || "closet")
  const [activeTab, setActiveTab] = useState<string>("size")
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
      hasDoors: false,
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


  // New configuration states
  const [compartmentConfigs, setCompartmentConfigs] = useState<CompartmentConfig[]>([])
  const [frontConfigs, setFrontConfigs] = useState<FrontConfig[]>([])
  const [colorConfig, setColorConfig] = useState<ColorConfig>({
    bodyMaterial: "premium-decor",
    bodyColor: "#FFFFFF",
    frontMaterial: "premium-decor",
    frontColor: "#FFFFFF",
    backMaterial: "premium-decor",
    backColor: "#FFFFFF",
    bodyCustomTexture: undefined,
    frontCustomTexture: undefined,
    backCustomTexture: undefined,
  })
  const [globalHandleConfig, setGlobalHandleConfig] = useState<HandleConfig>({
    type: "bar",
    material: "stainless-steel",
    color: "#C0C0C0",
    size: "medium",
    position: "center",
  })
  const [individualHandleConfigs, setIndividualHandleConfigs] = useState<Record<string, HandleConfig>>({})
  const [useGlobalHandles, setUseGlobalHandles] = useState(true)

  // State for door open/close animation
  const [doorsOpen, setDoorsOpen] = useState(false)

  // State for mounting strip
  const [hasMountingStrip, setHasMountingStrip] = useState(false)

  // State for fasteners visibility
  const [showFasteners, setShowFasteners] = useState(true)

  // State for walls visibility
  const [showWalls, setShowWalls] = useState(false)

  const shelfPositions = useFurnitureStore((state) => state.shelfPositions || [])
  const columnPositions = useFurnitureStore((state) => state.columnPositions || [])
  const shelfCount = shelfPositions.length // This represents number of shelf dividers
  const columnCount = columnPositions.length // This represents number of column dividers
  const setShelfCount = useFurnitureStore((state) => state.setShelfCount)
  const setColumnCount = useFurnitureStore((state) => state.setColumnCount)
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const removeFurniture = useFurnitureStore((state) => state.removeFurniture)
  const updateFurnitureDimensions = useFurnitureStore((state) => state.updateFurnitureDimensions)
  const updateFurnitureDimensionsWithScaling = useFurnitureStore((state) => state.updateFurnitureDimensionsWithScaling)
  const updateFurnitureConfiguration = useFurnitureStore((state) => state.updateFurnitureConfiguration)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const addFurniture = useFurnitureStore((state) => state.addFurniture)

  // Add canvas ref
  const canvasRef = useRef<HTMLDivElement>(null)

  // Debugging selection events
  const [lastSelectionEvent, setLastSelectionEvent] = useState<string | null>(null)

  // Save modal state
  const [existingConfigId, setExistingConfigId] = useState<string | undefined>(initialTemplate?.id)
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)

  // State for cut list modal
  const [showCutListModal, setShowCutListModal] = useState(false)

  // State for mobile configuration panel
  const [showMobileConfig, setShowMobileConfig] = useState(false)

  // State for mobile furniture library panel
  const [showMobileLibrary, setShowMobileLibrary] = useState(false)

  // Keep track of previously-selected furniture
  const prevSelectedFurnitureIdRef = useRef<string | null>(null)

  // Get selected furniture item
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null

  // Get custom dividers from selected furniture (avoid state duplication)
  const customDividers = selectedFurniture?.configuration?.customDividers || []

  // Stable save function into store
  const saveConfigurationToStore = useCallback(
    (furnitureId: string, configData: any) => {
      const furniture = roomFurniture.find((item) => item.id === furnitureId)
      if (furniture) {
        updateFurnitureConfiguration(furnitureId, {
          ...furniture.configuration,
          ...configData,
        })
        console.log("💾 Saved configuration for furniture:", furnitureId)
      }
    },
    [roomFurniture, updateFurnitureConfiguration],
  )

  // Configuration change handlers
  const handleDimensionsChange = useCallback(
    (newDimensions: { width: number; height: number; depth: number }) => {
      setDimensions(newDimensions)
      if (selectedFurnitureId) {
        // Use scaling-aware dimension update
        updateFurnitureDimensionsWithScaling(selectedFurnitureId, newDimensions, true)
      }
    },
    [selectedFurnitureId, updateFurnitureDimensionsWithScaling],
  )

  const handleBaseConfigChange = useCallback(
    (newBaseConfig: BaseConfig) => {
      setBaseConfig(newBaseConfig)
      if (selectedFurnitureId && selectedFurniture) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedFurniture.configuration,
          baseConfig: newBaseConfig,
        })
      }
    },
    [selectedFurnitureId, selectedFurniture, updateFurnitureConfiguration],
  )


  // Handle custom dividers change
  const handleCustomDividersChange = useCallback(
    (
      dividers: Array<{
        id: string
        type: "horizontal" | "vertical"
        position: number
        compartmentId: string
      }>,
    ) => {
      if (selectedFurnitureId && selectedFurniture) {
        const updatedConfig = {
          ...selectedFurniture.configuration,
          customDividers: dividers,
        }
        updateFurnitureConfiguration(selectedFurnitureId, updatedConfig)
      }
    },
    [selectedFurnitureId, selectedFurniture, updateFurnitureConfiguration],
  )

  // Handle furniture selection change with proper saving
  const handleFurnitureSelectionChange = useCallback(
    (newFurnitureId: string) => {
      const prevId = prevSelectedFurnitureIdRef.current

      // Save configuration for the previously selected furniture
      if (prevId && prevId !== newFurnitureId) {
        const prevFurniture = roomFurniture.find((item) => item.id === prevId)
        if (prevFurniture) {
          const configToSave = {
            material,
            materialColor,
            finish,
            backPanelConfig,
            baseConfig,
            doorConfig,
            drawerConfig,
            doorsOpen,
            hasMountingStrip,
            shelfCount,
            columnCount,
            compartmentConfigs,
            frontConfigs,
            colorConfig,
            globalHandleConfig,
            individualHandleConfigs,
            useGlobalHandles,
            customDividers: prevFurniture.configuration?.customDividers || [],
          }
          saveConfigurationToStore(prevId, configToSave)
        }
      }

      // Update the selected furniture
      selectFurniture(newFurnitureId)
      prevSelectedFurnitureIdRef.current = newFurnitureId
    },
    [
      material,
      materialColor,
      finish,
      backPanelConfig,
      baseConfig,
      doorConfig,
      drawerConfig,
      doorsOpen,
      hasMountingStrip,
      shelfCount,
      columnCount,
      compartmentConfigs,
      frontConfigs,
      colorConfig,
      globalHandleConfig,
      individualHandleConfigs,
      useGlobalHandles,
      roomFurniture,
      saveConfigurationToStore,
      selectFurniture,
    ],
  )

  const handleExitToHome = () => {
    // Save current configuration before exiting
    if (selectedFurnitureId) {
      const configToSave = {
        material,
        materialColor,
        finish,
        backPanelConfig,
        baseConfig,
        doorConfig,
        drawerConfig,
        doorsOpen,
        hasMountingStrip,
        shelfCount,
        columnCount,
        compartmentConfigs,
        frontConfigs,
        colorConfig,
        globalHandleConfig,
        individualHandleConfigs,
        useGlobalHandles,
      }
      saveConfigurationToStore(selectedFurnitureId, configToSave)
    }
    router.push("/")
  }

  const toggleMagnetization = () => {}
  const toggleWalls = () => setShowWalls(!showWalls)
  const handleReset = () => {}
  const handleCutList = () => {
    setShowCutListModal(true)
  }
  const handleAddToCart = () => {}
  const toggleDoors = () => setDoorsOpen(!doorsOpen)
  const toggleFasteners = () => setShowFasteners(!showFasteners)
  const calculatePrice = () => {
    const basePrice = BASE_PRICES[selectedFurniture?.type || "closet"] || 199
    return basePrice
  }
  const handleOrderNow = () => {}

  const handleCloneFurniture = (furnitureId: string) => {
    const furnitureToClone = roomFurniture.find((item) => item.id === furnitureId)
    if (!furnitureToClone) return

    // Helper function to check if two furniture pieces collide
    const checkCollision = (pos1: [number, number, number], dims1: any, pos2: [number, number, number], dims2: any) => {
      const margin = 0.1 // 10cm margin between furniture

      // Convert dimensions from cm to meters and get half-sizes
      const half1 = {
        x: (dims1.width || 80) / 100 / 2,
        z: (dims1.depth || 60) / 100 / 2,
      }
      const half2 = {
        x: (dims2.width || 80) / 100 / 2,
        z: (dims2.depth || 60) / 100 / 2,
      }

      // Check if bounding boxes overlap with margin
      return (
        Math.abs(pos1[0] - pos2[0]) < half1.x + half2.x + margin &&
        Math.abs(pos1[2] - pos2[2]) < half1.z + half2.z + margin
      )
    }

    // Find a non-overlapping position
    const findValidPosition = () => {
      const originalPos = furnitureToClone.position
      const furnitureDims = furnitureToClone.dimensions || { width: 80, depth: 60, height: 180 }
      const furnitureWidth = furnitureDims.width / 100 // Convert cm to meters

      // Try positions to the right with increasing distance
      for (let distance = furnitureWidth + 0.1; distance <= 3; distance += 0.2) {
        const testPosition: [number, number, number] = [originalPos[0] + distance, originalPos[1], originalPos[2]]

        // Check collision with all existing furniture
        const hasCollision = roomFurniture.some((existingFurniture) =>
          checkCollision(testPosition, furnitureDims, existingFurniture.position, existingFurniture.dimensions),
        )

        if (!hasCollision) {
          return testPosition
        }
      }

      // If no position found to the right, try to the left
      for (let distance = furnitureWidth + 0.1; distance <= 3; distance += 0.2) {
        const testPosition: [number, number, number] = [originalPos[0] - distance, originalPos[1], originalPos[2]]

        const hasCollision = roomFurniture.some((existingFurniture) =>
          checkCollision(testPosition, furnitureDims, existingFurniture.position, existingFurniture.dimensions),
        )

        if (!hasCollision) {
          return testPosition
        }
      }

      // Fallback: place far to the right
      return [originalPos[0] + 2, originalPos[1], originalPos[2]] as [number, number, number]
    }

    const clonedFurniture = {
      ...furnitureToClone,
      id: `furniture-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      position: findValidPosition(),
      configuration: {
        ...furnitureToClone.configuration,
        customDividers: furnitureToClone.configuration?.customDividers
          ? JSON.parse(JSON.stringify(furnitureToClone.configuration.customDividers))
          : [],
      },
    }

    addFurniture(clonedFurniture)
    selectFurniture(clonedFurniture.id)
  }

  async function handleSaveClick() {
    // Check session; if not authenticated, show sign-in dialog
    const { data: sessionData, error } = await supabase.auth.getSession()
    if (error) {
      toast({
        title: "Auth error",
        description: error.message,
        variant: "destructive",
      })
      return
    }
    if (!sessionData?.session) {
      setIsAuthModalOpen(true)
      return
    }
    setIsSaveModalOpen(true)
  }

  async function persistDesign(meta: SaveDesignDialogValues) {
    try {
      // Get access token
      const { data } = await supabase.auth.getSession()
      const accessToken = data?.session?.access_token
      if (!accessToken) {
        setIsAuthModalOpen(true)
        throw new Error("Not authenticated")
      }

      // Build the payload reflecting current builder state
      const payload = {
        id: existingConfigId,
        name: meta.name,
        furniture_type: selectedFurniture?.type || furnitureType,
        model_config: {
          type: furnitureType,
          width: dimensions.width,
          height: dimensions.height,
          depth: dimensions.depth,
        },
        dimensions: {
          width: dimensions.width,
          height: dimensions.height,
          depth: dimensions.depth,
        },
        materials: {
          type: material,
          finish,
        },
        configuration: {
          material,
          materialColor,
          finish,
          backPanelConfig,
          baseConfig,
          doorConfig,
          drawerConfig,
          doorsOpen,
          hasMountingStrip,
          shelfCount,
          columnCount,
          compartmentConfigs,
          frontConfigs,
          colorConfig,
          globalHandleConfig,
          individualHandleConfigs,
          useGlobalHandles,
          showFasteners,
          showWalls,
          roomFurniture,
          selectedFurnitureId,
        },
      }

      const res = await fetch("/api/designs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      })

      const json = await res.json()
      if (!res.ok) {
        throw new Error(json?.error || "Failed to save design")
      }
      if (json?.id) setExistingConfigId(json.id)

      toast({
        title: "Design saved",
        description: `“${meta.name}” has been saved to your account.`,
      })
    } catch (err: any) {
      console.error("Save error:", err)
      toast({
        title: "Save failed",
        description:
          err?.message?.toLowerCase().includes("auth") || err?.message?.toLowerCase().includes("not authenticated")
            ? "Please sign in to save designs."
            : err?.message || "We couldn’t save your design. Please try again.",
        variant: "destructive",
      })
      throw err
    }
  }

  // Load saved furniture pieces if they exist in the initial template
  useEffect(() => {
    if (!initialTemplate) return

    if (initialTemplate.configuration?.roomFurniture?.length > 0) {
      const existingFurniture = useFurnitureStore.getState().roomFurniture
      existingFurniture.forEach((item) => {
        useFurnitureStore.getState().removeFurniture(item.id)
      })

      initialTemplate.configuration.roomFurniture.forEach((item: any) => {
        useFurnitureStore.getState().addFurniture(item)
      })

      if (initialTemplate.configuration.selectedFurnitureId) {
        useFurnitureStore.getState().selectFurniture(initialTemplate.configuration.selectedFurnitureId)
        prevSelectedFurnitureIdRef.current = initialTemplate.configuration.selectedFurnitureId
      }
    } else {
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
          materialColor: "#FFFFFF",
          finish: "natural",
          backPanelConfig: initialTemplate.configuration?.backPanelConfig,
          baseConfig: initialTemplate.configuration?.baseConfig,
          doorConfig: initialTemplate.configuration?.doorConfig,
          drawerConfig: initialTemplate.configuration?.drawerConfig,
          doorsOpen: initialTemplate.configuration?.doorsOpen || false,
          hasMountingStrip: initialTemplate.configuration?.hasMountingStrip || false,
          shelfCount: initialTemplate.configuration?.shelfCount || 0,
          columnCount: 0,
          customDividers: [],
        },
      }

      addFurniture(newFurniture)
      selectFurniture(newFurniture.id)
      prevSelectedFurnitureIdRef.current = newFurniture.id
    }
  }, [initialTemplate, addFurniture, selectFurniture])

  // Load configuration from selected furniture when selection changes
  useEffect(() => {
    if (selectedFurnitureId && selectedFurniture && selectedFurnitureId !== prevSelectedFurnitureIdRef.current) {
      const config = selectedFurniture.configuration || {}

      setDimensions(selectedFurniture.dimensions)
      setMaterial(config.material || "premium-decor")
      setMaterialColor(config.materialColor || "#FFFFFF")
      setFinish(config.finish || "natural")
      setBackPanelConfig(
        config.backPanelConfig || {
          inset: false,
          thickness: 8,
          noOffset: false,
          material: "premium-decor",
          color: "#FFFFFF",
        },
      )
      setBaseConfig(
        config.baseConfig || {
          type: "standard" as BaseType,
          height: 0,
          legStyle: "round",
          legColor: "#222222",
          hasAdjustableFeet: false,
        },
      )
      setDoorConfig(
        config.doorConfig || {
          hasDoors: false,
          type: "double",
          material: "premium-decor",
          color: "#FFFFFF",
          handleType: "bar",
          handleColor: "#C0C0C0",
          softClose: true,
        },
      )
      setDrawerConfig(
        config.drawerConfig || {
          hasDrawers: false,
          count: 2,
          material: "premium-decor",
          color: "#FFFFFF",
          handleType: "bar",
          handleColor: "#C0C0C0",
          softClose: true,
          fullExtension: false,
        },
      )
      setDoorsOpen(config.doorsOpen || false)
      setHasMountingStrip(config.hasMountingStrip || false)
      setCompartmentConfigs(config.compartmentConfigs || [])
      setFrontConfigs(config.frontConfigs || [])
      setColorConfig(
        config.colorConfig || {
          bodyMaterial: "premium-decor",
          bodyColor: "#FFFFFF",
          frontMaterial: "premium-decor",
          frontColor: "#FFFFFF",
          backMaterial: "premium-decor",
          backColor: "#FFFFFF",
          bodyCustomTexture: undefined,
          frontCustomTexture: undefined,
          backCustomTexture: undefined,
        },
      )
      setGlobalHandleConfig(
        config.globalHandleConfig || {
          type: "bar",
          material: "stainless-steel",
          color: "#C0C0C0",
          size: "medium",
          position: "center",
        },
      )
      setIndividualHandleConfigs(config.individualHandleConfigs || {})
      setUseGlobalHandles(config.useGlobalHandles !== undefined ? config.useGlobalHandles : true)

      // Load shelf and column counts from the saved configuration
      if (config.shelfCount !== undefined) {
        setShelfCount(config.shelfCount, selectedFurniture.dimensions.height)
      }
      if (config.columnCount !== undefined) {
        setColumnCount(config.columnCount, selectedFurniture.dimensions.width)
      }

      // Update furniture type
      setFurnitureType(selectedFurniture.type)

      // Track current selection
      prevSelectedFurnitureIdRef.current = selectedFurnitureId
    }
  }, [selectedFurnitureId, selectedFurniture, setShelfCount, setColumnCount])

  return (
    <div className="h-screen w-screen flex bg-gray-50 overflow-hidden touch-pan-y">
      {/* Left Sidebar - Furniture Library & Current Furniture */}
      <div className="w-80 min-w-64 max-w-96 bg-white border-r border-gray-200 flex flex-col flex-shrink-0 min-h-0 hidden lg:flex">
        {/* Furniture Library */}
        <div className="flex-[0.6] overflow-y-auto min-h-0 p-3 lg:p-4 touch-pan-y">
          <FurnitureLibrary className="space-y-4" />
        </div>

        <Separator className="mx-4" />

        {/* Current Furniture Display */}
        <div className="flex-[0.4] flex flex-col min-h-0">
          <div className="p-4 lg:p-6 pb-4 flex-shrink-0">
            <h3 className="text-lg font-semibold text-gray-900">Current Furniture</h3>
            <p className="text-sm text-gray-600 mt-1">Manage your furniture pieces</p>
          </div>
          <div className="flex-1 overflow-y-auto px-4 lg:px-6 pb-4 lg:pb-6 touch-pan-y">
            <div className="space-y-3">
              {roomFurniture.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-500 mb-2">No furniture added yet</p>
                  <p className="text-xs text-gray-400">Drag items from the library above to get started</p>
                </div>
              ) : (
                roomFurniture.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 rounded-lg cursor-pointer transition-all duration-200 ${
                      selectedFurnitureId === item.id
                        ? "bg-blue-50 border-2 border-blue-200 shadow-sm"
                        : "hover:bg-gray-50 border-2 border-transparent hover:border-gray-200 hover:shadow-sm"
                    }`}
                    onClick={() => handleFurnitureSelectionChange(item.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-semibold capitalize text-sm text-gray-900 mb-1">{item.type}</p>
                        <p className="text-xs text-gray-600 mb-1">
                          {item.dimensions.width}×{item.dimensions.height}×{item.dimensions.depth} cm
                        </p>
                        {item.configuration?.customDividers?.length > 0 && (
                          <p className="text-xs text-blue-600 font-medium">
                            {item.configuration.customDividers.length} custom dividers
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleCloneFurniture(item.id)
                          }}
                          className="text-blue-500 hover:text-blue-700 hover:bg-blue-50"
                          aria-label="Clone furniture"
                          title="Clone furniture"
                        >
                          ⧉
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            removeFurniture(item.id)
                          }}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          aria-label="Remove furniture"
                          title="Remove furniture"
                        >
                          ×
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col min-h-0 min-w-0">
        {/* Top Toolbar */}
        <div className="h-14 sm:h-16 bg-white/95 backdrop-blur-sm border-b border-gray-200/80 shadow-sm flex items-center justify-between px-2 sm:px-4 md:px-6 flex-shrink-0 relative">
          {/* Subtle gradient overlay for depth */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gray-50/20 to-transparent pointer-events-none"></div>
          {/* Left Section - Navigation & View Controls */}
          <div className="flex items-center gap-1 sm:gap-2 md:gap-4 relative z-10">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleExitToHome}
              className="hover:bg-gray-100 transition-colors h-8 w-8 sm:h-9 sm:w-auto p-1 sm:px-3"
            >
              <Home className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Home</span>
            </Button>
            <Separator orientation="vertical" className="h-6 hidden sm:block" />
            <Button
              variant="outline"
              size="sm"
              onClick={toggleWalls}
              className="hover:bg-gray-50 transition-colors h-8 w-8 sm:h-9 sm:w-auto p-1 sm:px-3"
            >
              <Grid3X3 className="w-4 h-4 sm:mr-2" />
              <span className="hidden md:inline">{showWalls ? "Hide Walls" : "Show Walls"}</span>
              <span className="hidden sm:inline md:hidden">{showWalls ? "Walls" : "Walls"}</span>
            </Button>
            {/* Mobile Library Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowMobileLibrary(!showMobileLibrary)}
              className="lg:hidden hover:bg-gray-50 transition-colors h-8 w-8 sm:h-9 sm:w-auto p-1 sm:px-3"
            >
              <Library className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Library</span>
            </Button>
          </div>

          {/* Center Section - Furniture Info (visible on larger screens) */}
          <div className="hidden md:flex items-center gap-2 lg:gap-4 px-2 lg:px-4 relative z-10">
            {selectedFurnitureId && roomFurniture.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Package className="w-4 h-4" />
                <span className="font-medium text-xs sm:text-sm">
                  {roomFurniture.find(f => f.id === selectedFurnitureId)?.type || 'Unknown'}
                </span>
                <span className="text-gray-400 hidden lg:inline">•</span>
                <span className="hidden lg:inline">
                  {roomFurniture.length} item{roomFurniture.length !== 1 ? 's' : ''} in room
                </span>
              </div>
            )}
          </div>

          {/* Right Section - Actions */}
          <div className="flex items-center gap-1 sm:gap-2 relative z-10">
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="hidden md:flex hover:bg-gray-50 transition-colors h-8 w-8 sm:h-9 sm:w-auto p-1 sm:px-3"
            >
              <RotateCcw className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSaveClick}
              className="hover:bg-gray-50 transition-colors h-8 w-8 sm:h-9 sm:w-auto p-1 sm:px-3"
            >
              <Save className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Save</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCutList}
              className="hidden lg:flex hover:bg-gray-50 transition-colors h-8 w-8 sm:h-9 sm:w-auto p-1 sm:px-3"
            >
              <FileText className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Cut List</span>
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleAddToCart}
              className="bg-primary hover:bg-primary/90 shadow-sm transition-colors h-8 w-8 sm:h-9 sm:w-auto p-1 sm:px-3"
            >
              <ShoppingCart className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Add to Cart</span>
            </Button>
            {/* Clone Button */}
            {selectedFurnitureId && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const furnitureToClone = roomFurniture.find((item) => item.id === selectedFurnitureId)
                  if (furnitureToClone) {
                    const clonedFurniture = {
                      ...furnitureToClone,
                      id: `furniture-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                      position: [
                        furnitureToClone.position[0] + 0.5,
                        furnitureToClone.position[1],
                        furnitureToClone.position[2] + 0.5,
                      ] as [number, number, number],
                      configuration: {
                        ...furnitureToClone.configuration,
                        customDividers: furnitureToClone.configuration?.customDividers
                          ? JSON.parse(JSON.stringify(furnitureToClone.configuration.customDividers))
                          : [],
                      },
                    }
                    addFurniture(clonedFurniture)
                    selectFurniture(clonedFurniture.id)
                  }
                }}
                className="hidden lg:flex hover:bg-gray-50 transition-colors"
                title="Clone selected furniture (Ctrl+D)"
              >
                <Package className="w-4 h-4 mr-2" />
                Clone
              </Button>
            )}
            {/* Mobile Configuration Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowMobileConfig(!showMobileConfig)}
              className="xl:hidden hover:bg-gray-50 transition-colors h-8 w-8 sm:h-9 sm:w-auto p-1 sm:px-3"
            >
              <Settings className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Config</span>
            </Button>
          </div>
        </div>

        {/* 3D Canvas */}
        <div className="flex-1 relative min-h-0 h-full bg-gradient-to-br from-gray-50 to-gray-100 touch-pan-x touch-pan-y" ref={canvasRef}>
          <FurnitureBuilderCanvas
            showWalls={showWalls}
            showFasteners={showFasteners}
            customDividers={customDividers}
            colorConfig={colorConfig}
            onSelectionChange={(furnitureId) => {
              console.log('🎨 HybridFurnitureBuilder colorConfig:', colorConfig, 'bodyMaterial:', colorConfig?.bodyMaterial)
              if (furnitureId) {
                handleFurnitureSelectionChange(furnitureId)
              } else {
                // Save current configuration before deselecting
                if (selectedFurnitureId) {
                  const configToSave = {
                    material,
                    materialColor,
                    finish,
                    backPanelConfig,
                    baseConfig,
                    doorConfig,
                    drawerConfig,
                    doorsOpen,
                    hasMountingStrip,
                    shelfCount,
                    columnCount,
                    compartmentConfigs,
                    frontConfigs,
                    colorConfig,
                    globalHandleConfig,
                    individualHandleConfigs,
                    useGlobalHandles,
                  }
                  saveConfigurationToStore(selectedFurnitureId, configToSave)
                }
                selectFurniture("")
                prevSelectedFurnitureIdRef.current = null
              }
              setLastSelectionEvent(`Selected: ${furnitureId || "none"}`)
            }}
          />
        </div>
      </div>

      {/* Right Sidebar - Configuration */}
      <div className="w-96 min-w-80 max-w-[28rem] bg-white border-l border-gray-200 flex flex-col flex-shrink-0 hidden xl:flex">
        <div className="p-4 lg:p-6 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Configuration</h2>
          <p className="text-sm text-gray-600 mt-1">
            {selectedFurniture ? `Configuring: ${selectedFurniture.type}` : "Select furniture to configure"}
          </p>
        </div>

        {selectedFurniture ? (
          <div className="flex-1 overflow-y-auto">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
              <TabsList className="grid w-full grid-cols-3 mx-4 lg:mx-6 mt-4 lg:mt-6">
                <TabsTrigger value="size" className="text-xs">
                  Size
                </TabsTrigger>
                <TabsTrigger value="corpus" className="text-xs">
                  Corpus
                </TabsTrigger>
                <TabsTrigger value="interior" className="text-xs">
                  Interior
                </TabsTrigger>
              </TabsList>
              <TabsList className="grid w-full grid-cols-3 mx-4 lg:mx-6 mt-3">
                <TabsTrigger value="fronts" className="text-xs">
                  Fronts
                </TabsTrigger>
                <TabsTrigger value="colors" className="text-xs">
                  Colors
                </TabsTrigger>
                <TabsTrigger value="handles" className="text-xs">
                  Handles
                </TabsTrigger>
              </TabsList>

              <div className="flex-1 overflow-y-auto p-4 lg:p-6 touch-pan-y">
                <TabsContent value="size" className="mt-0">
                  <DimensionsTab
                    dimensions={selectedFurniture.dimensions}
                    onDimensionsChange={handleDimensionsChange}
                    furnitureType={selectedFurniture.type}
                    enableProportionalScaling={true}
                    scalingHistory={selectedFurniture?.configuration?.scalingHistory || []}
                    connectedElements={[
                      // Add connected elements based on current configuration
                      ...shelfPositions.map((shelf, index) => ({
                        id: `shelf-${index}`,
                        type: 'shelf' as const,
                        position: shelf.position,
                        constraints: { minDistance: 2, maxDistance: selectedFurniture.dimensions.height - 2 }
                      })),
                      ...columnPositions.map((column, index) => ({
                        id: `column-${index}`,
                        type: 'column' as const,
                        position: column.position,
                        constraints: { minDistance: 2, maxDistance: selectedFurniture.dimensions.width - 2 }
                      }))
                    ]}
                  />
                </TabsContent>

                <TabsContent value="corpus" className="mt-0">
                  <CorpusTab
                    furnitureType={selectedFurniture.type}
                    baseConfig={baseConfig}
                    onBaseConfigChange={handleBaseConfigChange}
                    shelfCount={shelfCount}
                    onShelfCountChange={(count) => setShelfCount(count, selectedFurniture.dimensions.height)}
                    columnCount={columnCount}
                    onColumnCountChange={(count) => setColumnCount(count, selectedFurniture.dimensions.width)}
                    hasMountingStrip={hasMountingStrip}
                    onMountingStripChange={setHasMountingStrip}
                    dimensions={selectedFurniture.dimensions}
                    onCustomDividersChange={handleCustomDividersChange}
                  />
                </TabsContent>

                <TabsContent value="interior" className="mt-0">
                  <InteriorTab
                    shelfCount={shelfCount}
                    columnCount={columnCount}
                    compartmentConfigs={compartmentConfigs}
                    onCompartmentConfigChange={(compartmentId, config) => {
                      setCompartmentConfigs((prev) => {
                        const existing = prev.find((c) => c.id === compartmentId)
                        if (existing) {
                          return prev.map((c) => (c.id === compartmentId ? config : c))
                        } else {
                          return [...prev, config]
                        }
                      })
                    }}
                    dimensions={selectedFurniture.dimensions}
                    baseConfig={baseConfig}
                    onCustomDividersChange={handleCustomDividersChange}
                  />
                </TabsContent>

                <TabsContent value="fronts" className="mt-0">
                  <FrontsTab
                    shelfCount={shelfCount}
                    columnCount={columnCount}
                    frontConfigs={compartmentConfigs}
                    onFrontConfigChange={(compartmentId, config) => {
                      setCompartmentConfigs((prev) => {
                        const existing = prev.find((c) => c.id === compartmentId)
                        if (existing) {
                          return prev.map((c) => (c.id === compartmentId ? config : c))
                        } else {
                          return [...prev, config]
                        }
                      })
                    }}
                    dimensions={selectedFurniture.dimensions}
                    baseConfig={baseConfig}
                    onCustomDividersChange={handleCustomDividersChange}
                  />
                </TabsContent>

                <TabsContent value="colors" className="mt-0">
                  <ColorsTab colorConfig={colorConfig} onColorConfigChange={setColorConfig} />
                </TabsContent>

                <TabsContent value="handles" className="mt-0">
                  <HandlesTab />
                </TabsContent>
              </div>
            </Tabs>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Select furniture from the canvas or add new furniture from the library to configure it.</p>
            </div>
          </div>
        )}

        {/* Price Display */}
        {selectedFurniture && (
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              <span className="text-lg font-medium">Total Price:</span>
              <span className="text-2xl font-bold text-green-600">€{calculatePrice()}</span>
            </div>
            <Button className="w-full mt-3" onClick={handleOrderNow}>
              Order Now
            </Button>
          </div>
        )}
      </div>

      {/* Mobile Configuration Panel */}
      {showMobileConfig && (
        <div className="fixed inset-0 z-50 xl:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowMobileConfig(false)} />
          <div className="absolute right-0 top-0 h-full w-full max-w-md sm:w-96 bg-white shadow-2xl overflow-y-auto touch-pan-y">
            <div className="p-4 sm:p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Configuration</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowMobileConfig(false)}
                className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 h-8 w-8 p-0"
              >
                ×
              </Button>
            </div>
            {selectedFurniture ? (
              <div className="p-4 sm:p-6">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
                  <TabsList className="grid w-full grid-cols-3 mb-4 sm:mb-6">
                    <TabsTrigger value="size" className="text-xs">
                      Size
                    </TabsTrigger>
                    <TabsTrigger value="corpus" className="text-xs">
                      Corpus
                    </TabsTrigger>
                    <TabsTrigger value="interior" className="text-xs">
                      Interior
                    </TabsTrigger>
                  </TabsList>
                  <TabsList className="grid w-full grid-cols-3 mb-4 sm:mb-6">
                    <TabsTrigger value="fronts" className="text-xs">
                      Fronts
                    </TabsTrigger>
                    <TabsTrigger value="colors" className="text-xs">
                      Colors
                    </TabsTrigger>
                    <TabsTrigger value="handles" className="text-xs">
                      Handles
                    </TabsTrigger>
                  </TabsList>

                  <div className="flex-1 overflow-y-auto">
                    <TabsContent value="size" className="mt-0">
                      <DimensionsTab
                        dimensions={selectedFurniture.dimensions}
                        onDimensionsChange={handleDimensionsChange}
                        furnitureType={selectedFurniture.type}
                        enableProportionalScaling={true}
                        scalingHistory={selectedFurniture?.configuration?.scalingHistory || []}
                        connectedElements={[
                          // Add connected elements based on current configuration
                          ...shelfPositions.map((shelf, index) => ({
                            id: `shelf-${index}`,
                            type: 'shelf' as const,
                            position: shelf.position,
                            constraints: { minDistance: 2, maxDistance: selectedFurniture.dimensions.height - 2 }
                          })),
                          ...columnPositions.map((column, index) => ({
                            id: `column-${index}`,
                            type: 'column' as const,
                            position: column.position,
                            constraints: { minDistance: 2, maxDistance: selectedFurniture.dimensions.width - 2 }
                          }))
                        ]}
                      />
                    </TabsContent>

                    <TabsContent value="corpus" className="mt-0">
                      <CorpusTab
                        furnitureType={selectedFurniture.type}
                        baseConfig={baseConfig}
                        onBaseConfigChange={handleBaseConfigChange}
                        shelfCount={shelfCount}
                        onShelfCountChange={(count) => setShelfCount(count, selectedFurniture.dimensions.height)}
                        columnCount={columnCount}
                        onColumnCountChange={(count) => setColumnCount(count, selectedFurniture.dimensions.width)}
                        hasMountingStrip={hasMountingStrip}
                        onMountingStripChange={setHasMountingStrip}
                        dimensions={selectedFurniture.dimensions}
                        onCustomDividersChange={handleCustomDividersChange}
                      />
                    </TabsContent>

                    <TabsContent value="interior" className="mt-0">
                      <InteriorTab
                        shelfCount={shelfCount}
                        columnCount={columnCount}
                        compartmentConfigs={compartmentConfigs}
                        onCompartmentConfigChange={(compartmentId, config) => {
                          setCompartmentConfigs((prev) => {
                            const existing = prev.find((c) => c.id === compartmentId)
                            if (existing) {
                              return prev.map((c) => (c.id === compartmentId ? config : c))
                            } else {
                              return [...prev, config]
                            }
                          })
                        }}
                        dimensions={selectedFurniture.dimensions}
                        baseConfig={baseConfig}
                        onCustomDividersChange={handleCustomDividersChange}
                      />
                    </TabsContent>

                    <TabsContent value="fronts" className="mt-0">
                      <FrontsTab
                        shelfCount={shelfCount}
                        columnCount={columnCount}
                        frontConfigs={compartmentConfigs}
                        onFrontConfigChange={(compartmentId, config) => {
                          setCompartmentConfigs((prev) => {
                            const existing = prev.find((c) => c.id === compartmentId)
                            if (existing) {
                              return prev.map((c) => (c.id === compartmentId ? config : c))
                            } else {
                              return [...prev, config]
                            }
                          })
                        }}
                        dimensions={selectedFurniture.dimensions}
                        baseConfig={baseConfig}
                        onCustomDividersChange={handleCustomDividersChange}
                      />
                    </TabsContent>

                    <TabsContent value="colors" className="mt-0">
                      <ColorsTab colorConfig={colorConfig} onColorConfigChange={setColorConfig} />
                    </TabsContent>

                    <TabsContent value="handles" className="mt-0">
                      <HandlesTab />
                    </TabsContent>
                  </div>
                </Tabs>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-500 p-4 sm:p-6">
                <div className="text-center">
                  <Package className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-sm">Select furniture from the canvas to configure it.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Furniture Library Panel */}
      {showMobileLibrary && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowMobileLibrary(false)} />
          <div className="absolute left-0 top-0 h-full w-full max-w-sm sm:w-80 bg-white shadow-2xl overflow-y-auto touch-pan-y">
            <div className="p-4 sm:p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Furniture Library</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowMobileLibrary(false)}
                className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 h-8 w-8 p-0"
              >
                ×
              </Button>
            </div>
            <div className="p-3 sm:p-4">
              <FurnitureLibrary className="space-y-4" />
            </div>
            <Separator className="mx-4" />
            <div className="p-4 sm:p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Furniture</h3>
              <div className="space-y-3">
                {roomFurniture.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-sm text-gray-500 mb-2">No furniture added yet</p>
                    <p className="text-xs text-gray-400">Add items from the library above to get started</p>
                  </div>
                ) : (
                  roomFurniture.map((item) => (
                    <div
                      key={item.id}
                      className={`p-4 rounded-lg cursor-pointer transition-all duration-200 ${
                        selectedFurnitureId === item.id
                          ? "bg-blue-50 border-2 border-blue-200 shadow-sm"
                          : "hover:bg-gray-50 border-2 border-transparent hover:border-gray-200 hover:shadow-sm"
                      }`}
                      onClick={() => {
                        handleFurnitureSelectionChange(item.id)
                        setShowMobileLibrary(false)
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <p className="font-semibold capitalize text-sm text-gray-900 mb-1">{item.type}</p>
                          <p className="text-xs text-gray-600 mb-1">
                            {item.dimensions.width}×{item.dimensions.height}×{item.dimensions.depth} cm
                          </p>
                          {item.configuration?.customDividers?.length > 0 && (
                            <p className="text-xs text-blue-600 font-medium">
                              {item.configuration.customDividers.length} custom dividers
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleCloneFurniture(item.id)
                            }}
                            className="text-blue-500 hover:text-blue-700 hover:bg-blue-50"
                            aria-label="Clone furniture"
                            title="Clone furniture"
                          >
                            ⧉
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              removeFurniture(item.id)
                            }}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                            aria-label="Remove furniture"
                            title="Remove furniture"
                          >
                            ×
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <SaveDesignDialog
        open={isSaveModalOpen}
        onOpenChange={setIsSaveModalOpen}
        initialName={`${selectedFurniture?.type ?? furnitureType} ${new Date().toLocaleDateString()}`}
        onSave={persistDesign}
      />
      <SignInDialog open={isAuthModalOpen} onOpenChange={setIsAuthModalOpen} />
      {showCutListModal && selectedFurniture && (
        <CutListModal
          furnitureType={selectedFurniture.type}
          dimensions={selectedFurniture.dimensions}
          hasDoors={selectedFurniture.hasDoors || false}
          shelfCount={selectedFurniture.shelves?.length || 0}
          columnCount={selectedFurniture.columns?.length || 0}
          materialCategory={selectedFurniture.material || "wood"}
          materialOption={selectedFurniture.materialOption || "oak"}
          canvasRef={canvasRef}
        />
      )}
    </div>
  )
}

// Named export for compatibility if some parts import it this way:
export { HybridFurnitureBuilder }
