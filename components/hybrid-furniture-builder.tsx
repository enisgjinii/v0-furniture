"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import type React from "react"

import { Separator } from "@/components/ui/separator"
import { useFurnitureStore } from "@/store/furniture-store"
import { FURNITURE_TYPES, MATERIAL_CATEGORIES } from "@/constants/furniture-constants"
import type { BaseConfig, BaseType } from "@/components/furniture-tabs/base-tab"
import { DEFAULT_BASE_CONFIG, normalizeBaseConfig } from "@/components/furniture-tabs/base-tab"
import type { DoorConfig } from "@/components/furniture-tabs/doors-tab"
import type { DrawerConfig } from "@/components/furniture-tabs/drawers-tab"
import type { BevelConfig } from "@/types/furniture-types"
import { normalizeBevelConfig } from "@/utils/bevel-helpers"
import type { FrontConfig, FrontType } from "@/types/front-config"
import type { HandleConfig } from "@/types/handle-config"
import { calculateCompartmentsFromDividers } from "@/utils/compartment-helpers"
import type { DividerConfig } from "@/utils/compartment-helpers"
import { toast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Home,
  Grid3X3,
  Save,
  ShoppingCart,
  Package,
  Ruler,
  Box,
  DoorOpen,
  Palette,
  PanelTop,
  Hand,
  ChevronDown,
  Menu,
  RotateCcw,
} from "lucide-react"
import { FurnitureBuilderCanvas } from "@/components/furniture-builder-canvas"
import SaveDesignDialog, { type SaveDesignDialogValues } from "@/components/save-design-dialog"
import SignInDialog from "@/components/sign-in-dialog"
import { getSupabaseClient } from "@/utils/supabase-client"
import { CutListModal } from "@/components/cut-list-modal"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

// Import all the necessary tab components
import { DimensionsTab } from "@/components/furniture-tabs/dimensions-tab"
import { CorpusTab } from "@/components/furniture-tabs/corpus-tab"
import { InteriorTab } from "@/components/furniture-tabs/interior-tab"
import { FrontsTab } from "@/components/furniture-tabs/fronts-tab"
import { ColorsTab, type ActiveSection as ColorActiveSection } from "@/components/furniture-tabs/colors-tab"
import { BackTab } from "@/components/furniture-tabs/back-tab"
import { BevelTab } from "@/components/furniture-tabs/bevel-tab"
import { HandlesTab } from "@/components/furniture-tabs/handles-tab"
import { BaseTab } from "@/components/furniture-tabs/base-tab"
import { getAllWoodMaterials } from "@/utils/wood-materials-service"

const FRONT_GROUPING_TOLERANCE = 0.1

// Define Bevel Types for UI selection
const BEVEL_TYPES = [
  { id: "without", name: "Without Bevel" },
  { id: "left", name: "Left Bevel", comingSoon: true },
  { id: "right", name: "Right Bevel", comingSoon: true },
  { id: "back", name: "Back Bevel", comingSoon: true },
]

interface CompartmentDoorEntry {
  type: string
  frontType: FrontType
  frontId: string | null
  compartmentIds: string[]
}

function deriveDoorStateFromFrontsLocal(
  frontList: FrontConfig[],
  dimensions: { width: number; height: number; depth: number },
  dividers: DividerConfig[],
  existingDoorConfig: DoorConfig | undefined,
  globalHandle: HandleConfig,
): { doorConfig: DoorConfig; compartmentDoors: CompartmentDoorEntry[] } {
  const compartments = calculateCompartmentsFromDividers(dimensions, dividers)
  const frontMap = new Map(frontList.map((config) => [config.id, config]))

  const columns: Array<{ x: number; ids: string[] }> = []

  compartments.forEach((compartment) => {
    let column = columns.find((col) => Math.abs(col.x - compartment.x) <= FRONT_GROUPING_TOLERANCE)
    if (!column) {
      column = { x: compartment.x, ids: [] }
      columns.push(column)
    }
    column.ids.push(compartment.id)
  })

  columns.sort((a, b) => a.x - b.x)

  const mapFrontToDoorType = (front?: FrontConfig): string => {
    if (!front || front.type === "none") return "none"
    if (front.type === "single-door") {
      return front.hingePosition === "right" ? "single-right" : "single-left"
    }
    if (front.type === "double-door" || front.type === "fold-door") {
      return "double"
    }
    if (front.type === "sliding-door") {
      return "double"
    }
    return "none"
  }

  const compartmentDoors: CompartmentDoorEntry[] = columns.map((column) => {
    const configs = column.ids.map((id) => frontMap.get(id)).filter(Boolean) as FrontConfig[]
    const selectedFront = configs.find((cfg) => cfg.type !== "none") || configs[0] || null

    const frontType = selectedFront?.type ?? "none"
    const doorType = mapFrontToDoorType(selectedFront)

    return {
      type: doorType,
      frontType,
      frontId: selectedFront?.id ?? null,
      compartmentIds: column.ids,
    }
  })

  if (compartmentDoors.length === 0) {
    compartmentDoors.push({ type: "none", frontType: "none", frontId: null, compartmentIds: ["root"] })
  }

  const hasDoors = compartmentDoors.some((entry) => entry.type !== "none")

  // instead of always defaulting to "double" for multiple compartments
  let resolvedDoorType = "none"
  if (hasDoors) {
    // Find the first non-none door type to use as the resolved type
    const firstDoorWithType = compartmentDoors.find((entry) => entry.type !== "none")
    if (firstDoorWithType) {
      resolvedDoorType = firstDoorWithType.type
    } else {
      resolvedDoorType = "single-left"
    }
  }

  const baseDoorConfig = existingDoorConfig || {
    hasDoors: false,
    type: "none",
    handleType: "bar",
    handleColor: "#C0C0C0",
  }

  const firstFrontWithDoors = frontList.find((front) => front.type !== "none")
  const mountingStyle = firstFrontWithDoors?.mountingStyle || "overlay"

  console.log("[v0] deriveDoorStateFromFrontsLocal - mountingStyle from fronts:", mountingStyle)

  const doorConfig: DoorConfig = {
    ...baseDoorConfig,
    hasDoors,
    type: resolvedDoorType,
    handleType: globalHandle.type,
    handleColor: globalHandle.color,
    handleSize: globalHandle.size,
    handlePosition: globalHandle.position,
    mountingType: mountingStyle,
  }

  console.log("[v0] deriveDoorStateFromFrontsLocal - final doorConfig:", doorConfig)

  return { doorConfig, compartmentDoors }
}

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
    e.dataTransfer.setData("application/json", JSON.JSON.stringify(dragData))
  }

  const handleAddFurniture = (model: any) => {
    const roomFurnitureState = useFurnitureStore.getState().roomFurniture || []

    console.log("[v0] Room furniture count:", roomFurnitureState.length)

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
        if (Array.isArray(roomFurnitureState) && roomFurnitureState.length > 0) {
          for (const existingFurniture of roomFurnitureState) {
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
        backPanelConfig: {
          inset: false,
          thickness: 8,
          noOffset: false,
          material: "premium-decor",
          color: MATERIAL_CATEGORIES[0]?.options?.[0]?.color || "#FFFFFF",
          mountingType: "whole-back-covered", // Added default mountingType
        },
        baseConfig: normalizeBaseConfig(DEFAULT_BASE_CONFIG),
        doorConfig: {
          hasDoors: ["closet", "cabinet", "sideboard", "wardrobe"].includes(model.type),
          type: "double",
          material: "premium-decor",
          color: "#FFFFFF",
          handleType: "edge",
          handleColor: "#8B4513",
          handleSize: "small",
          handlePosition: "bottom",
          softClose: true,
        },
        drawerConfig: {
          hasDrawers: model.id === "wardrobe-drawers" || model.type === "desk",
          count: 2,
          material: "premium-decor",
          color: "#FFFFFF",
          handleType: "edge",
          handleColor: "#8B4513",
          handleSize: "small",
          handlePosition: "bottom",
          softClose: true,
          fullExtension: false,
        },
        doorsOpen: false,
        hasMountingStrip: false,
        shelfCount: model.type === "bookshelf" ? 4 : 0,
        columnCount: 0,
        customDividers: [],
        // Initialize bevel config for new furniture
        bevelConfig: {
          bevel: "without",
          width: model.width,
          height: model.height,
          depth: model.depth,
          frontLeftTopY: model.height,
          frontRightTopY: model.height,
          backLeftTopY: model.height,
          backRightTopY: model.height,
          leftSideHeight: model.height,
          rightSideHeight: model.height,
        },
      },
    }

    useFurnitureStore.getState().addFurniture(newFurniture)
    useFurnitureStore.getState().selectFurniture(newFurniture.id)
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
            className="border border-gray-200 rounded-lg p-3 cursor-pointer hover:bg-gray-50 transition-colors"
            draggable
            onDragStart={(e) => handleDragStart(e, model)}
            onClick={() => handleAddFurniture(model)}
          >
            <div className="flex items-center gap-3">
              <div className="text-gray-600 flex-shrink-0">{model.icon}</div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm text-gray-900 truncate">{model.name}</p>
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
  mountingType?: "inset-in-cutout" | "inset-from-back" | "whole-back-covered" | "no-back"
}

interface CompartmentConfig {
  id: string
  type: "empty" | "shelves" | "drawers" | "hanging-rod" | "shoe-rack" | "pull-out-basket" | "flap" | "clothes-lift"
  shelfCount?: number
  drawerCount?: number
  rodHeight?: number
  hasLighting?: boolean
  flapDirection?: "up" | "down"
  clothesLiftHeight?: number
}

interface ColorConfig {
  bodyMaterial: string
  bodyColor: string
  frontMaterial: string
  frontColor: string
  backMaterial: string
  backColor: string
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
} as const

type FurniturePriceKey = keyof typeof BASE_PRICES

const isFurniturePriceKey = (value: string | undefined): value is FurniturePriceKey => {
  if (!value) return false
  return Object.prototype.hasOwnProperty.call(BASE_PRICES, value)
}

interface HybridFurnitureBuilderProps {
  initialTemplate?: TemplateData | null
}

export default function HybridFurnitureBuilder({ initialTemplate = null }: HybridFurnitureBuilderProps) {
  const router = useRouter()
  const supabase = getSupabaseClient()
  const [furnitureType, setFurnitureType] = useState<string>(initialTemplate?.type || "closet")
  const [activeTab, setActiveTab] = useState<string>("bevel")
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
      mountingType: "whole-back-covered", // Added default mountingType
    },
  )

  // Base configuration state
  const [baseConfig, setBaseConfig] = useState<BaseConfig>(
    normalizeBaseConfig(initialTemplate?.configuration?.baseConfig || DEFAULT_BASE_CONFIG),
  )

  // Doors configuration state
  const [doorConfig, setDoorConfig] = useState<DoorConfig>(
    initialTemplate?.configuration?.doorConfig || {
      hasDoors: false,
      type: "double",
      material: initialTemplate?.material || "premium-decor",
      color: initialTemplate?.materialColor || MATERIAL_CATEGORIES[0].options[0].color,
      handleType: "edge",
      handleColor: "#8B4513",
      handleSize: "small",
      handlePosition: "bottom",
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
      handleType: "edge",
      handleColor: "#8B4513",
      handleSize: "small",
      handlePosition: "bottom",
      softClose: true,
      fullExtension: false,
    },
  )

  // New configuration states
  const [compartmentConfigs, setCompartmentConfigs] = useState<CompartmentConfig[]>([])
  const [frontConfigs, setFrontConfigs] = useState<FrontConfig[]>([])
  const [colorConfig, setColorConfig] = useState<ColorConfig>({
    bodyMaterial: "",
    bodyColor: "#FFFFFF",
    frontMaterial: "",
    frontColor: "#FFFFFF",
    backMaterial: "",
    backColor: "#FFFFFF",
  })
  const [globalHandleConfig, setGlobalHandleConfig] = useState<HandleConfig>({
    type: "edge",
    material: "wood",
    color: "#8B4513",
    size: "small",
    position: "bottom",
  })
  const [individualHandleConfigs, setIndividualHandleConfigs] = useState<Record<string, HandleConfig>>({})
  const [useGlobalHandles, setUseGlobalHandles] = useState(true)

  // State for door open/close animation
  const [doorsOpen, setDoorsOpen] = useState(false)

  // State for mounting strip
  const [hasMountingStrip, setHasMountingStripState] = useState(false)

  // State for fasteners visibility
  const [showFasteners, setShowFasteners] = useState(true)

  // State for walls visibility
  const [showWalls, setShowWalls] = useState(false)

  // State for floor and wall customization
  const [floorTexture, setFloorTexture] = useState<string>("")
  const [wallColor, setWallColor] = useState<string>("#e8e8e8")
  const [wallTexture, setWallTexture] = useState<string>("")

  // Refs for file inputs
  const floorFileInputRef = useRef<HTMLInputElement>(null)
  const wallFileInputRef = useRef<HTMLInputElement>(null)

  // Added for CorpusTab reset functionality
  const [corpusResetTrigger, setCorpusResetTrigger] = useState(0)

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
  const updateFurnitureBevel = useFurnitureStore((state) => state.updateFurnitureBevel)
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

  // Keep track of previously-selected furniture
  const prevSelectedFurnitureIdRef = useRef<string | null>(null)

  // Get selected furniture item
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null

  // Get custom dividers from selected furniture (avoid state duplication)
  const rawCustomDividers = selectedFurniture?.configuration?.customDividers
  const customDividers: DividerConfig[] = Array.isArray(rawCustomDividers) ? (rawCustomDividers as DividerConfig[]) : []

  const [colorActiveSection, setColorActiveSection] = useState<ColorActiveSection>("body")

  useEffect(() => {
    const loadDefaultMaterials = async () => {
      try {
        const materials = await getAllWoodMaterials(false)

        if (materials.length > 0) {
          // Find first 18mm material for body and front
          const bodyMaterial = materials.find((m) => m.available_dimensions.some((d) => d.thickness === 18))

          // Find first 8mm material for back panel
          const backMaterial = materials.find((m) => m.available_dimensions.some((d) => d.thickness === 8))

          // Only update if colorConfig is still empty (hasn't been loaded from template)
          setColorConfig((prev) => {
            if (prev.bodyMaterial === "" && bodyMaterial) {
              return {
                bodyMaterial: bodyMaterial.id,
                bodyColor: "#FFFFFF",
                frontMaterial: bodyMaterial.id,
                frontColor: "#FFFFFF",
                backMaterial: backMaterial?.id || bodyMaterial.id,
                backColor: "#FFFFFF",
              }
            }
            return prev
          })
        }
      } catch (error) {
        console.error("[v0] Error loading default materials:", error)
      }
    }

    loadDefaultMaterials()
  }, [])

  const updateCompartmentConfigsState = useCallback(
    (updater: (prev: CompartmentConfig[]) => CompartmentConfig[]) => {
      setCompartmentConfigs((prev) => {
        const next = updater(prev)
        if (next === prev) {
          return prev
        }

        if (selectedFurnitureId && selectedFurniture) {
          updateFurnitureConfiguration(selectedFurnitureId, {
            ...selectedFurniture.configuration,
            compartmentConfigs: next,
          })
        }

        return next
      })
    },
    [selectedFurnitureId, selectedFurniture, updateFurnitureConfiguration],
  )

  // Initialize default fronts (double doors) when none exist so doors render by default
  useEffect(() => {
    if (!selectedFurnitureId) return
    if (frontConfigs.length > 0) return

    const compartments = calculateCompartmentsFromDividers(dimensions, customDividers)
    if (!compartments || compartments.length === 0) return

    const defaults: FrontConfig[] = compartments.map((compartment) => ({
      id: compartment.id,
      type: "double-door",
      hingeType: "standard",
      hingePosition: "both",
      openingAngle: 110,
      mountingStyle: "overlay",
    }))

    setFrontConfigs(defaults)
  }, [selectedFurnitureId, frontConfigs.length, dimensions, customDividers])

  const isSameCompartmentConfig = useCallback(
    (a: CompartmentConfig, b: CompartmentConfig) =>
      a.type === b.type &&
      a.shelfCount === b.shelfCount &&
      a.drawerCount === b.drawerCount &&
      a.rodHeight === b.rodHeight &&
      a.hasLighting === b.hasLighting,
    [],
  )

  const updateFrontConfigsState = useCallback(
    (updater: (prev: FrontConfig[]) => FrontConfig[]) => {
      setFrontConfigs((prev) => {
        const next = updater(prev)
        if (next === prev) {
          return prev
        }

        // Persist front configs to local state only. Persisting to the global store
        // and deriving door state is done in a dedicated effect to avoid
        // causing store updates during render of this component (which can
        // trigger React's "setState during render" error in other components).

        return next
      })
    },
    [selectedFurnitureId, selectedFurniture, updateFurnitureConfiguration, customDividers, globalHandleConfig],
  )

  const isSameFrontConfig = useCallback(
    (a: FrontConfig, b: FrontConfig) =>
      a.type === b.type &&
      a.hingeType === b.hingeType &&
      a.hingePosition === b.hingePosition &&
      a.openingAngle === b.openingAngle,
    [],
  )

  // Persist frontConfigs to the furniture store and derive door state in an effect
  // to avoid updating other components while rendering this one.
  useEffect(() => {
    if (!selectedFurnitureId) return

    // Read latest selected furniture from the store inside the effect to avoid
    // creating a dependency on the selectedFurniture object (its identity
    // changes when we persist updates which could otherwise trigger a loop).
    const latestFurniture = useFurnitureStore.getState().roomFurniture?.find((f) => f.id === selectedFurnitureId)
    if (!latestFurniture) return

    const { doorConfig: derivedDoorConfig, compartmentDoors } = deriveDoorStateFromFrontsLocal(
      frontConfigs,
      latestFurniture.dimensions,
      customDividers,
      latestFurniture.configuration?.doorConfig,
      globalHandleConfig,
    )

    // Update store with new front configs and derived door state
    updateFurnitureConfiguration(selectedFurnitureId, {
      ...latestFurniture.configuration,
      frontConfigs,
      doorConfig: derivedDoorConfig,
      compartmentDoors,
    })

    // Update local derived door config so UI reflects changes
    setDoorConfig(derivedDoorConfig)
  }, [frontConfigs, selectedFurnitureId, customDividers, globalHandleConfig, updateFurnitureConfiguration])

  const handleCompartmentConfigChange = useCallback(
    (compartmentId: string, config: CompartmentConfig) => {
      updateCompartmentConfigsState((prev) => {
        const normalized: CompartmentConfig = { ...config, id: compartmentId }
        const index = prev.findIndex((entry) => entry.id === compartmentId)

        if (index !== -1) {
          if (isSameCompartmentConfig(prev[index], normalized)) {
            return prev
          }

          const next = [...prev]
          next[index] = normalized
          return next
        }

        return [...prev, normalized]
      })
    },
    [isSameCompartmentConfig, updateCompartmentConfigsState],
  )

  const handleFrontConfigChange = useCallback(
    (compartmentId: string, config: FrontConfig) => {
      updateFrontConfigsState((prev) => {
        const normalized: FrontConfig = { ...config, id: compartmentId }
        const index = prev.findIndex((entry) => entry.id === compartmentId)

        if (index !== -1) {
          if (isSameFrontConfig(prev[index], normalized)) {
            return prev
          }

          const next = [...prev]
          next[index] = normalized
          return next
        }

        return [...prev, normalized]
      })

      // Auto-update interior config for flap doors
      if (config.type === "flap-up" || config.type === "flap-down") {
        handleCompartmentConfigChange(compartmentId, {
          type: "flap",
          flapDirection: config.type === "flap-up" ? "up" : "down",
        } as CompartmentConfig)
      } else if (config.type === "none") {
        // If front is removed, also clear the interior flap config
        const existingInteriorConfig = compartmentConfigs.find((c) => c.id === compartmentId)
        if (existingInteriorConfig?.type === "flap") {
          handleCompartmentConfigChange(compartmentId, {
            ...existingInteriorConfig,
            type: "empty",
          })
        }
      }
    },
    [updateFrontConfigsState, isSameFrontConfig, compartmentConfigs, handleCompartmentConfigChange],
  )

  useEffect(() => {
    if (!selectedFurnitureId || !selectedFurniture) {
      return
    }

    const leafCompartments = calculateCompartmentsFromDividers(selectedFurniture.dimensions, customDividers)
    const validIds = new Set(leafCompartments.map((compartment) => compartment.id))

    updateFrontConfigsState((prev) => {
      const filtered = prev.filter((config) => validIds.has(config.id))
      return filtered.length === prev.length ? prev : filtered
    })
  }, [selectedFurnitureId, selectedFurniture, customDividers, updateFrontConfigsState])

  useEffect(() => {
    if (!selectedFurnitureId || !selectedFurniture) {
      return
    }

    const leafCompartments = calculateCompartmentsFromDividers(selectedFurniture.dimensions, customDividers)
    const validIds = new Set(leafCompartments.map((compartment) => compartment.id))

    updateCompartmentConfigsState((prev) => {
      const filtered = prev.filter((config) => validIds.has(config.id))
      return filtered.length === prev.length ? prev : filtered
    })
  }, [selectedFurnitureId, selectedFurniture, customDividers, updateCompartmentConfigsState])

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
  const handleGlobalHandleConfigChange = useCallback(
    (cfg: HandleConfig) => {
      setGlobalHandleConfig(cfg)
      setDoorConfig((prev) => ({
        ...prev,
        handleType: cfg.type,
        handleColor: cfg.color,
        handleSize: cfg.size,
        handlePosition: cfg.position,
      }))
      setDrawerConfig((prev) => ({
        ...prev,
        handleType: cfg.type,
        handleColor: cfg.color,
        handleSize: cfg.size,
        handlePosition: cfg.position,
      }))

      if (selectedFurnitureId && selectedFurniture) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedFurniture.configuration,
          globalHandleConfig: cfg,
          doorConfig: {
            ...(selectedFurniture.configuration?.doorConfig || {}),
            handleType: cfg.type,
            handleColor: cfg.color,
            handleSize: cfg.size,
            handlePosition: cfg.position,
          },
          drawerConfig: {
            ...(selectedFurniture.configuration?.drawerConfig || {}),
            handleType: cfg.type,
            handleColor: cfg.color,
            handleSize: cfg.size,
            handlePosition: cfg.position,
          },
        })
      }
    },
    [selectedFurnitureId, selectedFurniture, updateFurnitureConfiguration],
  )

  const handleIndividualHandleConfigChange = useCallback(
    (compartmentId: string, cfg: HandleConfig) => {
      setIndividualHandleConfigs((prev) => {
        const next = { ...prev }
        if (cfg.type === "none") {
          delete next[compartmentId]
        } else {
          next[compartmentId] = cfg
        }

        if (selectedFurnitureId && selectedFurniture) {
          updateFurnitureConfiguration(selectedFurnitureId, {
            ...selectedFurniture.configuration,
            individualHandleConfigs: next,
          })
        }

        return next
      })
    },
    [selectedFurnitureId, selectedFurniture, updateFurnitureConfiguration],
  )

  const handleUseGlobalHandlesChange = useCallback(
    (val: boolean) => {
      setUseGlobalHandles(val)

      if (selectedFurnitureId && selectedFurniture) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedFurniture.configuration,
          useGlobalHandles: val,
        })
      }
    },
    [selectedFurnitureId, selectedFurniture, updateFurnitureConfiguration],
  )
  const handleDimensionsChange = useCallback(
    (newDimensions: { width: number; height: number; depth: number }) => {
      setDimensions(newDimensions)
      if (selectedFurnitureId) {
        updateFurnitureDimensions(selectedFurnitureId, newDimensions)
      }
    },
    [selectedFurnitureId, updateFurnitureDimensions],
  )

  // Handle bevel configuration changes
  const handleBevelChange = useCallback(
    (bevelConfig: BevelConfig) => {
      console.log("[HybridBuilder] handleBevelChange called with:", bevelConfig)
      if (!selectedFurnitureId) {
        console.log("[HybridBuilder] No selected furniture, skipping bevel update")
        return
      }

      const normalized = normalizeBevelConfig(bevelConfig, {
        width: bevelConfig.width ?? dimensions.width,
        height: bevelConfig.height ?? dimensions.height,
        depth: bevelConfig.depth ?? dimensions.depth,
      })

      console.log("[HybridBuilder] Normalized bevel config:", normalized)
      updateFurnitureBevel(selectedFurnitureId, normalized)

      if (
        normalized.width !== dimensions.width ||
        normalized.height !== dimensions.height ||
        normalized.depth !== dimensions.depth
      ) {
        const newDimensions = {
          width: normalized.width,
          height: normalized.height,
          depth: normalized.depth,
        }
        console.log("[HybridBuilder] Dimensions changed, updating to:", newDimensions)
        setDimensions(newDimensions)
        updateFurnitureDimensions(selectedFurnitureId, newDimensions)
      }
    },
    [
      dimensions.depth,
      dimensions.height,
      dimensions.width,
      selectedFurnitureId,
      updateFurnitureBevel,
      updateFurnitureDimensions,
    ],
  )

  const handleBackPanelConfigChange = useCallback(
    (newBackConfig: BackPanelConfig) => {
      setBackPanelConfig(newBackConfig)
      if (selectedFurnitureId && selectedFurniture) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedFurniture.configuration,
          backPanelConfig: newBackConfig,
        })
      }
    },
    [selectedFurnitureId, selectedFurniture, updateFurnitureConfiguration],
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

  const handleShelfCountChange = useCallback(
    (count: number) => {
      const targetHeight = selectedFurniture?.dimensions?.height ?? dimensions.height
      setShelfCount(count, targetHeight)

      if (selectedFurnitureId && selectedFurniture) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedFurniture.configuration,
          shelfCount: count,
        })
      }
    },
    [dimensions.height, selectedFurniture, selectedFurnitureId, setShelfCount, updateFurnitureConfiguration],
  )

  const handleColumnCountChange = useCallback(
    (count: number) => {
      const targetWidth = selectedFurniture?.dimensions?.width ?? dimensions.width
      setColumnCount(count, targetWidth)

      if (selectedFurnitureId && selectedFurniture) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedFurniture.configuration,
          columnCount: count,
        })
      }
    },
    [dimensions.width, selectedFurniture, selectedFurnitureId, setColumnCount, updateFurnitureConfiguration],
  )

  const handleMountingStripChange = useCallback(
    (hasStrip: boolean) => {
      setHasMountingStripState(hasStrip)

      if (selectedFurnitureId && selectedFurniture) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedFurniture.configuration,
          hasMountingStrip: hasStrip,
        })
      }
    },
    [selectedFurniture, selectedFurnitureId, setHasMountingStripState, updateFurnitureConfiguration],
  )

  const handleBaseTypeChange = useCallback(
    (type: BaseType) => {
      handleBaseConfigChange({ ...baseConfig, type })
    },
    [baseConfig, handleBaseConfigChange],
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

  // Handle floor texture upload
  const handleFloorUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const result = e.target?.result as string
        setFloorTexture(result)
      }
      reader.readAsDataURL(file)
    }
  }

  // Handle wall texture upload
  const handleWallUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const result = e.target?.result as string
        setWallTexture(result)
      }
      reader.readAsDataURL(file)
    }
  }
  const toggleDoors = () => {
    const next = !doorsOpen
    setDoorsOpen(next)
    if (selectedFurnitureId && selectedFurniture) {
      updateFurnitureConfiguration(selectedFurnitureId, {
        ...selectedFurniture.configuration,
        doorsOpen: next,
      })
    }
  }
  const toggleFasteners = () => setShowFasteners(!showFasteners)
  const calculatePrice = () => {
    const resolvedKey = isFurniturePriceKey(selectedFurniture?.type)
      ? (selectedFurniture?.type as FurniturePriceKey)
      : isFurniturePriceKey(furnitureType)
        ? (furnitureType as FurniturePriceKey)
        : "closet"

    return BASE_PRICES[resolvedKey]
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
          ? JSON.parse(JSON.JSON.stringify(furnitureToClone.configuration.customDividers))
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
        body: JSON.JSON.stringify(payload),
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

    // Only load furniture if the initialTemplate has existing roomFurniture (saved configuration)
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
    }
    // Removed the else block that auto-created furniture - canvas starts empty now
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
          mountingType: "whole-back-covered", // Load from config
        },
      )
      setBaseConfig(normalizeBaseConfig(config.baseConfig || DEFAULT_BASE_CONFIG))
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
      setHasMountingStripState(config.hasMountingStrip || false)
      setCompartmentConfigs(config.compartmentConfigs || [])
      setFrontConfigs(config.frontConfigs || [])
      setColorConfig(
        config.colorConfig || {
          bodyMaterial: "premium-decor",
          bodyColor: "#FFFFFF",
          frontMaterial: "premium-decor",
          frontColor: "#FFFFFF",
          backMaterial: "#FFFFFF",
          backColor: "#FFFFFF",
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

  const [isLibraryOpen, setIsLibraryOpen] = useState(false)
  const [isConfigOpen, setIsConfigOpen] = useState(false)
  const [isMobileBottomPanelOpen, setIsMobileBottomPanelOpen] = useState(false)

  return (
    <div className="h-screen w-screen flex bg-gray-50 overflow-hidden">
      <div className="hidden lg:flex w-80 bg-white border-r border-gray-200 flex-col flex-shrink-0 min-h-0">
        {/* Furniture Library */}
        <div className="flex-[0.6] overflow-y-auto min-h-0">
          <FurnitureLibrary className="" />
        </div>

        <Separator />

        {/* Current Furniture Display */}
        <div className="flex-[0.4] flex flex-col min-h-0">
          <div className="p-4 pb-2 flex-shrink-0">
            <h3 className="text-lg font-medium">Current Furniture</h3>
          </div>
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <div className="space-y-2">
              {roomFurniture.length === 0 ? (
                <p className="text-sm text-gray-500">No furniture added yet. Drag items from the library above.</p>
              ) : (
                roomFurniture.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-md cursor-pointer transition-colors ${
                      selectedFurnitureId === item.id
                        ? "bg-blue-50 border border-blue-200"
                        : "hover:bg-gray-50 border border-transparent"
                    }`}
                    onClick={() => handleFurnitureSelectionChange(item.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium capitalize text-sm">{item.type}</p>
                        <p className="text-xs text-gray-500">
                          {item.dimensions.width}×{item.dimensions.height}×{item.dimensions.depth} cm
                        </p>
                        {item.configuration?.customDividers?.length > 0 && (
                          <p className="text-xs text-blue-500">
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
      <div className="flex-1 flex flex-col min-h-0">
        {/* Mobile/Tablet Header - Compact */}
        <div className="h-12 bg-white border-b border-gray-200 flex items-center justify-between px-3 lg:hidden flex-shrink-0">
          {/* Left: Hamburger Menu */}
          <Sheet open={isLibraryOpen} onOpenChange={setIsLibraryOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[85vw] sm:w-[400px] p-0">
              <div className="h-full flex flex-col">
                <SheetHeader className="p-4 border-b">
                  <SheetTitle>Menu</SheetTitle>
                </SheetHeader>
                <div className="flex-[0.6] overflow-y-auto">
                  <FurnitureLibrary className="" />
                </div>
                <Separator />
                <div className="flex-[0.4] flex flex-col min-h-0">
                  <div className="p-4 pb-2">
                    <h3 className="text-lg font-medium">Current Furniture</h3>
                  </div>
                  <div className="flex-1 overflow-y-auto px-4 pb-4">
                    <div className="space-y-2">
                      {roomFurniture.length === 0 ? (
                        <p className="text-sm text-gray-500">No furniture added yet.</p>
                      ) : (
                        roomFurniture.map((item) => (
                          <div
                            key={item.id}
                            className={`p-3 rounded-md cursor-pointer transition-colors ${
                              selectedFurnitureId === item.id
                                ? "bg-blue-50 border border-blue-200"
                                : "hover:bg-gray-50 border border-transparent"
                            }`}
                            onClick={() => {
                              handleFurnitureSelectionChange(item.id)
                              setIsLibraryOpen(false)
                            }}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium capitalize text-sm">{item.type}</p>
                                <p className="text-xs text-gray-500">
                                  {item.dimensions.width}×{item.dimensions.height}×{item.dimensions.depth} cm
                                </p>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleCloneFurniture(item.id)
                                  }}
                                  className="text-blue-500"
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
                                  className="text-red-500"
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
            </SheetContent>
          </Sheet>

          {/* Center: Company Name */}
          <div className="flex-1 flex justify-center">
            <h1 className="text-sm font-bold text-gray-900">FurnitureBuilder</h1>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={handleSaveClick}>
              <Save className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={handleExitToHome}>
              <Home className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:flex h-16 bg-white border-b border-gray-200 items-center justify-between px-4 lg:px-6 flex-shrink-0">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={handleExitToHome}>
              <Home className="w-4 h-4 mr-2" />
              Home
            </Button>
            <Separator orientation="vertical" className="h-6" />
            <Button variant="outline" size="sm" onClick={toggleWalls}>
              <Grid3X3 className="w-4 h-4 mr-2" />
              {showWalls ? "Hide Walls" : "Show Walls"}
            </Button>
            <div className="flex items-center gap-2">
              <Label htmlFor="floor-texture" className="text-sm whitespace-nowrap">
                Floor:
              </Label>
              <select
                id="floor-texture"
                value={floorTexture.startsWith("data:") ? "custom" : floorTexture}
                onChange={(e) => {
                  if (e.target.value === "upload") {
                    floorFileInputRef.current?.click()
                  } else if (e.target.value !== "custom") {
                    setFloorTexture(e.target.value)
                  }
                }}
                className="h-8 px-2 rounded border text-sm bg-white"
              >
                <option value="">Laminate (Default)</option>
                <option value="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/wood_floor_dark.jpg">
                  Dark Wood
                </option>
                <option value="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/wood_floor_light.jpg">
                  Light Wood
                </option>
                <option value="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/tile_floor.jpg">
                  Tile
                </option>
                <option value="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/concrete_floor.jpg">
                  Concrete
                </option>
                <option value="https://oxdxnnxnvhyjeigrripw.supabase.co/storage/v1/object/public/images/builder/marble_floor.jpg">
                  Marble
                </option>
                {floorTexture.startsWith("data:") && <option value="custom">Custom Upload</option>}
                <option value="upload">📤 Upload Image...</option>
              </select>
              <input
                ref={floorFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFloorUpload}
                className="hidden"
              />
            </div>
            {showWalls && (
              <>
                <div className="flex items-center gap-2">
                  <Label htmlFor="wall-color" className="text-sm whitespace-nowrap">
                    Wall:
                  </Label>
                  <input
                    id="wall-color"
                    type="color"
                    value={wallColor}
                    onChange={(e) => setWallColor(e.target.value)}
                    className="w-10 h-8 rounded border cursor-pointer"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => wallFileInputRef.current?.click()}
                    className="h-8 px-2 text-xs"
                  >
                    📤 Upload
                  </Button>
                  <input
                    ref={wallFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleWallUpload}
                    className="hidden"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleSaveClick} className="bg-transparent">
              <Save className="w-4 h-4 mr-2" />
              Save
            </Button>
            <Button variant="default" size="sm" onClick={handleAddToCart}>
              <ShoppingCart className="w-4 h-4 mr-2" />
              Cart
            </Button>
          </div>
        </div>

        {/* 3D Canvas */}
        <div className="flex-1 relative min-h-0 h-full" ref={canvasRef}>
          <FurnitureBuilderCanvas
            dimensions={dimensions}
            materialProps={{
              materialColor: colorConfig.bodyColor || materialColor,
            }}
            furnitureType={furnitureType}
            baseConfig={baseConfig}
            colorConfig={colorConfig}
            backPanelConfig={backPanelConfig}
            bevelConfig={
              selectedFurniture?.configuration?.bevelConfig || {
                bevel: (selectedFurniture?.bevelConfig?.bevel as any) || "without", // Add selectedFurniture.bevelConfig.bevel here
                width: dimensions.width,
                height: dimensions.height,
                depth: dimensions.depth,
              }
            }
            doorConfig={doorConfig}
            drawerConfig={drawerConfig}
            showWalls={showWalls}
            showFasteners={showFasteners}
            customDividers={customDividers}
            doorsOpen={doorsOpen}
            showDoors={doorConfig.hasDoors}
            floorTexture={floorTexture}
            wallColor={wallColor}
            wallTexture={wallTexture}
            onToggleDoors={toggleDoors}
            onSelectionChange={(furnitureId) => {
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

        {/* Mobile/Tablet Floating Icon Tabs - Left Side */}
        {selectedFurniture && (
          <div
            className={`lg:hidden fixed left-3 z-50 transition-all duration-300 ${
              isMobileBottomPanelOpen ? "top-1/3 -translate-y-1/2" : "top-1/2 -translate-y-1/2"
            }`}
          >
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200/50 overflow-hidden">
              <button
                onClick={() => {
                  setActiveTab("bevel")
                  setIsMobileBottomPanelOpen(true)
                }}
                className={`flex flex-col items-center justify-center w-14 h-14 transition-all ${
                  activeTab === "bevel" && isMobileBottomPanelOpen
                    ? "bg-blue-500 text-white"
                    : "text-gray-600 hover:bg-gray-50 active:bg-gray-100"
                }`}
                title="Size"
              >
                <Ruler className="w-4 h-4" />
                <span className="text-[8px] mt-0.5 font-semibold leading-tight">Size</span>
              </button>
              <div className="h-px bg-gray-200/70" />
              <button
                onClick={() => {
                  setActiveTab("corpus")
                  setIsMobileBottomPanelOpen(true)
                }}
                className={`flex flex-col items-center justify-center w-14 h-14 transition-all ${
                  activeTab === "corpus" && isMobileBottomPanelOpen
                    ? "bg-blue-500 text-white"
                    : "text-gray-600 hover:bg-gray-50 active:bg-gray-100"
                }`}
                title="Corpus"
              >
                <Box className="w-4 h-4" />
                <span className="text-[8px] mt-0.5 font-semibold leading-tight">Corpus</span>
              </button>
              <div className="h-px bg-gray-200/70" />
              <button
                onClick={() => {
                  setActiveTab("base")
                  setIsMobileBottomPanelOpen(true)
                }}
                className={`flex flex-col items-center justify-center w-14 h-14 transition-all ${
                  activeTab === "base" && isMobileBottomPanelOpen
                    ? "bg-blue-500 text-white"
                    : "text-gray-600 hover:bg-gray-50 active:bg-gray-100"
                }`}
                title="Base"
              >
                <Box className="w-4 h-4" />
                <span className="text-[8px] mt-0.5 font-semibold leading-tight">Base</span>
              </button>
              <div className="h-px bg-gray-200/70" />
              <button
                onClick={() => {
                  setActiveTab("interior")
                  setIsMobileBottomPanelOpen(true)
                }}
                className={`flex flex-col items-center justify-center w-14 h-14 transition-all ${
                  activeTab === "interior" && isMobileBottomPanelOpen
                    ? "bg-blue-500 text-white"
                    : "text-gray-600 hover:bg-gray-50 active:bg-gray-100"
                }`}
                title="Interior"
              >
                <Grid3X3 className="w-4 h-4" />
                <span className="text-[8px] mt-0.5 font-semibold leading-tight">Interior</span>
              </button>
              <div className="h-px bg-gray-200/70" />
              <button
                onClick={() => {
                  setActiveTab("fronts")
                  setIsMobileBottomPanelOpen(true)
                }}
                className={`flex flex-col items-center justify-center w-14 h-14 transition-all ${
                  activeTab === "fronts" && isMobileBottomPanelOpen
                    ? "bg-blue-500 text-white"
                    : "text-gray-600 hover:bg-gray-50 active:bg-gray-100"
                }`}
                title="Fronts"
              >
                <DoorOpen className="w-4 h-4" />
                <span className="text-[8px] mt-0.5 font-semibold leading-tight">Fronts</span>
              </button>
              <div className="h-px bg-gray-200/70" />
              <button
                onClick={() => {
                  setActiveTab("colors")
                  setIsMobileBottomPanelOpen(true)
                }}
                className={`flex flex-col items-center justify-center w-14 h-14 transition-all ${
                  activeTab === "colors" && isMobileBottomPanelOpen
                    ? "bg-blue-500 text-white"
                    : "text-gray-600 hover:bg-gray-50 active:bg-gray-100"
                }`}
                title="Colors"
              >
                <Palette className="w-4 h-4" />
                <span className="text-[8px] mt-0.5 font-semibold leading-tight">Colors</span>
              </button>
              <div className="h-px bg-gray-200/70" />
              <button
                onClick={() => {
                  setActiveTab("back")
                  setIsMobileBottomPanelOpen(true)
                }}
                className={`flex flex-col items-center justify-center w-14 h-14 transition-all ${
                  activeTab === "back" && isMobileBottomPanelOpen
                    ? "bg-blue-500 text-white"
                    : "text-gray-600 hover:bg-gray-50 active:bg-gray-100"
                }`}
                title="Back Panel"
              >
                <PanelTop className="w-4 h-4" />
                <span className="text-[8px] mt-0.5 font-semibold leading-tight">Back</span>
              </button>
              <div className="h-px bg-gray-200/70" />
              <button
                onClick={() => {
                  setActiveTab("handles")
                  setIsMobileBottomPanelOpen(true)
                }}
                className={`flex flex-col items-center justify-center w-14 h-14 transition-all ${
                  activeTab === "handles" && isMobileBottomPanelOpen
                    ? "bg-blue-500 text-white"
                    : "text-gray-600 hover:bg-gray-50 active:bg-gray-100"
                }`}
                title="Handles"
              >
                <Hand className="w-4 h-4" />
                <span className="text-[8px] mt-0.5 font-semibold leading-tight">Handles</span>
              </button>
            </div>
          </div>
        )}

        {/* Mobile/Tablet Bottom Panel */}
        <div className="lg:hidden">
          {/* Bottom Panel Content - Slides up from bottom */}
          <div
            className={`fixed bottom-0 left-0 right-0 z-[60] bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-2xl transition-transform duration-300 ease-in-out flex flex-col ${
              isMobileBottomPanelOpen ? "translate-y-0" : "translate-y-full"
            }`}
            style={{
              height:
                activeTab === "bevel" || activeTab === "corpus" || activeTab === "colors" || activeTab === "back"
                  ? "auto"
                  : "40vh",
              maxHeight:
                activeTab === "bevel" || activeTab === "corpus" || activeTab === "colors" || activeTab === "back"
                  ? "70vh"
                  : "350px",
            }}
          >
            {/* Drag Handle & Close Button */}
            <div className="flex-shrink-0 flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-gray-50/80">
              {activeTab === "bevel" && selectedFurniture ? (
                <div className="flex-1 flex items-center gap-2">
                  <div className="grid grid-cols-4 gap-1.5 flex-1">
                    {BEVEL_TYPES.map((bevel) => {
                      const isDisabled = bevel.comingSoon
                      return (
                        <button
                          key={bevel.id}
                          type="button"
                          disabled={isDisabled}
                          className={cn(
                            "px-3 py-1.5 text-xs font-medium rounded-md transition-colors relative",
                            isDisabled
                              ? "bg-gray-200 text-gray-400 cursor-not-allowed opacity-60"
                              : selectedFurniture.bevelConfig?.bevel === bevel.id
                                ? "bg-blue-500 text-white shadow-sm"
                                : "bg-white text-gray-600 hover:text-gray-900 border border-gray-200",
                          )}
                          onClick={() => {
                            if (isDisabled) return
                            const newBevelConfig: BevelConfig = {
                              ...selectedFurniture.bevelConfig,
                              bevel: bevel.id as "without" | "left" | "right" | "back",
                              width: selectedFurniture.dimensions.width,
                              height: selectedFurniture.dimensions.height,
                              depth: selectedFurniture.dimensions.depth,
                            }
                            handleBevelChange(newBevelConfig)
                          }}
                          title={isDisabled ? "Coming soon" : bevel.name}
                        >
                          <span className={cn(isDisabled && "line-through")}>{bevel.name.split(" ")[0]}</span>
                          {isDisabled && (
                            <span className="absolute -top-1 -right-1 text-[6px] bg-amber-100 text-amber-700 px-0.5 rounded-sm font-medium">
                              Soon
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                  <button
                    onClick={() => setIsMobileBottomPanelOpen(false)}
                    className="p-1.5 rounded-full hover:bg-gray-200 transition-colors"
                    aria-label="Close panel"
                  >
                    <ChevronDown className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              ) : activeTab === "corpus" && selectedFurniture ? (
                <div className="flex-1 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Grid3X3 className="w-4 h-4 text-gray-700" />
                    <span className="text-sm font-semibold text-gray-900">Structure Layout</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        handleCustomDividersChange([])
                        // Also trigger re-render
                        setCorpusResetTrigger((prev) => prev + 1)
                      }}
                      className="flex items-center gap-1 bg-transparent h-7 px-2"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span className="text-xs">Reset</span>
                    </Button>
                    <button
                      onClick={() => setIsMobileBottomPanelOpen(false)}
                      className="p-1.5 rounded-full hover:bg-gray-200 transition-colors"
                      aria-label="Close panel"
                    >
                      <ChevronDown className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                </div>
              ) : activeTab === "colors" && selectedFurniture ? (
                <div className="flex-1 flex items-center gap-2">
                  <div className="grid grid-cols-3 gap-1.5 flex-1">
                    {(["body", "fronts", "back"] as ColorActiveSection[]).map((section) => {
                      const isActive = colorActiveSection === section
                      const label = section === "body" ? "Body" : section === "fronts" ? "Fronts" : "Back"
                      return (
                        <button
                          key={section}
                          type="button"
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                            isActive
                              ? "bg-blue-500 text-white shadow-sm"
                              : "bg-white text-gray-600 hover:text-gray-900 border border-gray-200"
                          }`}
                          onClick={() => setColorActiveSection(section)}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                  <button
                    onClick={() => setIsMobileBottomPanelOpen(false)}
                    className="p-1.5 rounded-full hover:bg-gray-200 transition-colors"
                    aria-label="Close panel"
                  >
                    <ChevronDown className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              ) : activeTab === "back" && selectedFurniture ? (
                <div className="flex-1 flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-900">Back Panel Type</span>
                  <button
                    onClick={() => setIsMobileBottomPanelOpen(false)}
                    className="p-1.5 rounded-full hover:bg-gray-200 transition-colors"
                    aria-label="Close panel"
                  >
                    <ChevronDown className="w-4 h-4 text-gray-600" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex-1 flex justify-center">
                    <div className="w-12 h-1 bg-gray-300 rounded-full" />
                  </div>
                  <button
                    onClick={() => setIsMobileBottomPanelOpen(false)}
                    className="p-1.5 rounded-full hover:bg-gray-200 transition-colors"
                    aria-label="Close panel"
                  >
                    <ChevronDown className="w-4 h-4 text-gray-600" />
                  </button>
                </>
              )}
            </div>

            {/* Panel Header */}
            {activeTab !== "bevel" && activeTab !== "corpus" && activeTab !== "colors" && activeTab !== "back" && (
              <div className="flex-shrink-0 px-4 py-2 border-b border-gray-200 bg-gray-50/50">
                <h3 className="text-sm font-semibold text-gray-900">
                  {selectedFurniture ? `${selectedFurniture.type}` : "Configuration"}
                </h3>
                {selectedFurniture && (
                  <p className="text-[10px] text-gray-500 mt-0.5">
                    {selectedFurniture.dimensions.width}×{selectedFurniture.dimensions.height}×
                    {selectedFurniture.dimensions.depth} cm
                  </p>
                )}
              </div>
            )}

            {/* Content Area */}
            {selectedFurniture ? (
              <div
                className={
                  activeTab === "bevel" || activeTab === "corpus" || activeTab === "colors" || activeTab === "back"
                    ? "flex-1 min-h-0 overflow-y-auto p-3"
                    : "flex-1 min-h-0 overflow-y-auto p-3"
                }
              >
                {activeTab === "bevel" && (
                  <BevelTab
                    bevelConfig={
                      selectedFurniture.bevelConfig || {
                        bevel: "without",
                        width: selectedFurniture.dimensions.width,
                        height: selectedFurniture.dimensions.height,
                        depth: selectedFurniture.dimensions.depth,
                      }
                    }
                    onBevelChange={handleBevelChange}
                    furnitureType={selectedFurniture.type}
                    mobileCompact={true}
                  />
                )}
                {activeTab === "corpus" && (
                  <CorpusTab
                    key={corpusResetTrigger}
                    furnitureType={selectedFurniture.type}
                    baseConfig={baseConfig}
                    onBaseConfigChange={handleBaseConfigChange}
                    shelfCount={shelfCount}
                    onShelfCountChange={handleShelfCountChange}
                    columnCount={columnCount}
                    onColumnCountChange={handleColumnCountChange}
                    hasMountingStrip={hasMountingStrip}
                    onMountingStripChange={handleMountingStripChange}
                    dimensions={selectedFurniture.dimensions}
                    bevelConfig={selectedFurniture.bevelConfig}
                    onCustomDividersChange={handleCustomDividersChange}
                    mobileCompact={true}
                  />
                )}
                {activeTab === "base" && (
                  <BaseTab
                    furnitureType={selectedFurniture.type}
                    baseConfig={baseConfig}
                    setBaseConfig={handleBaseConfigChange}
                  />
                )}
                {activeTab === "interior" && (
                  <InteriorTab
                    shelfCount={shelfCount}
                    columnCount={columnCount}
                    compartmentConfigs={compartmentConfigs}
                    onCompartmentConfigChange={handleCompartmentConfigChange}
                    dimensions={selectedFurniture.dimensions}
                    baseConfig={baseConfig as any}
                    bevelConfig={selectedFurniture.bevelConfig}
                    onCustomDividersChange={handleCustomDividersChange}
                  />
                )}
                {activeTab === "fronts" && (
                  <FrontsTab
                    shelfCount={shelfCount}
                    columnCount={columnCount}
                    frontConfigs={frontConfigs}
                    onFrontConfigChange={handleFrontConfigChange}
                    dimensions={selectedFurniture.dimensions}
                  />
                )}
                {activeTab === "colors" && (
                  <ColorsTab
                    colorConfig={colorConfig}
                    onColorConfigChange={setColorConfig}
                    mobileCompact={true}
                    activeSection={colorActiveSection}
                    onActiveSectionChange={setColorActiveSection}
                  />
                )}
                {activeTab === "back" && (
                  <BackTab
                    backPanelConfig={backPanelConfig}
                    setBackPanelConfig={handleBackPanelConfigChange}
                    mobileCompact={true}
                  />
                )}
                {activeTab === "handles" && (
                  <HandlesTab
                    globalHandleConfig={globalHandleConfig}
                    individualHandleConfigs={individualHandleConfigs}
                    useGlobalHandles={useGlobalHandles}
                    onGlobalHandleConfigChange={handleGlobalHandleConfigChange}
                    onIndividualHandleConfigChange={handleIndividualHandleConfigChange}
                    onUseGlobalHandlesChange={handleUseGlobalHandlesChange}
                    columnCount={columnCount}
                    frontConfigs={frontConfigs}
                    dimensions={selectedFurniture.dimensions}
                  />
                )}
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex items-center justify-center text-gray-500 p-3">
                <div className="text-center">
                  <Package className="w-12 h-12 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">Select furniture to configure</p>
                </div>
              </div>
            )}

            {/* Price Display at Bottom */}
            {selectedFurniture && (
              <div className="flex-shrink-0 px-4 py-2 border-t border-gray-200 bg-gray-50/80 backdrop-blur-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">Total:</span>
                  <span className="text-lg font-bold text-green-600">€{calculatePrice()}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="hidden lg:flex w-96 bg-white border-l border-gray-200 flex-col flex-shrink-0">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-medium">Configuration</h2>
          <p className="text-sm text-gray-500 mt-1">
            {selectedFurniture ? `Configuring: ${selectedFurniture.type}` : "Select furniture to configure"}
          </p>
        </div>

        {selectedFurniture ? (
          <div className="flex-1 overflow-y-auto">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
              <TabsList className="grid w-full grid-cols-4 mx-4 mt-4">
                <TabsTrigger value="bevel" className="text-xs">
                  Bevel
                </TabsTrigger>
                <TabsTrigger value="corpus" className="text-xs">
                  Corpus
                </TabsTrigger>
                <TabsTrigger value="base" className="text-xs">
                  Base
                </TabsTrigger>
                <TabsTrigger value="interior" className="text-xs">
                  Interior
                </TabsTrigger>
              </TabsList>
              <TabsList className="grid w-full grid-cols-4 mx-4 mt-2">
                <TabsTrigger value="fronts" className="text-xs">
                  Fronts
                </TabsTrigger>
                <TabsTrigger value="colors" className="text-xs">
                  Colors
                </TabsTrigger>
                <TabsTrigger value="back" className="text-xs">
                  Back Panel
                </TabsTrigger>
                <TabsTrigger value="handles" className="text-xs">
                  Handles
                </TabsTrigger>
              </TabsList>

              <div className="flex-1 overflow-y-auto p-4">
                <TabsContent value="bevel" className="mt-0">
                  <BevelTab
                    bevelConfig={
                      selectedFurniture.bevelConfig || {
                        bevel: "without",
                        width: selectedFurniture.dimensions.width,
                        height: selectedFurniture.dimensions.height,
                        depth: selectedFurniture.dimensions.depth,
                      }
                    }
                    onBevelChange={handleBevelChange}
                    furnitureType={selectedFurniture.type}
                  />
                </TabsContent>

                <TabsContent value="corpus" className="mt-0">
                  <CorpusTab
                    furnitureType={selectedFurniture.type}
                    baseConfig={baseConfig}
                    onBaseConfigChange={handleBaseConfigChange}
                    shelfCount={shelfCount}
                    onShelfCountChange={handleShelfCountChange}
                    columnCount={columnCount}
                    onColumnCountChange={handleColumnCountChange}
                    hasMountingStrip={hasMountingStrip}
                    onMountingStripChange={handleMountingStripChange}
                    dimensions={selectedFurniture.dimensions}
                    bevelConfig={selectedFurniture.bevelConfig}
                    onCustomDividersChange={handleCustomDividersChange}
                  />
                </TabsContent>

                <TabsContent value="base" className="mt-0">
                  <BaseTab
                    furnitureType={selectedFurniture.type}
                    baseConfig={baseConfig}
                    setBaseConfig={handleBaseConfigChange}
                  />
                </TabsContent>

                <TabsContent value="interior" className="mt-0">
                  <InteriorTab
                    shelfCount={shelfCount}
                    columnCount={columnCount}
                    compartmentConfigs={compartmentConfigs}
                    onCompartmentConfigChange={handleCompartmentConfigChange}
                    dimensions={selectedFurniture.dimensions}
                    baseConfig={baseConfig as any}
                    bevelConfig={selectedFurniture.bevelConfig}
                    onCustomDividersChange={handleCustomDividersChange}
                  />
                </TabsContent>

                <TabsContent value="fronts" className="mt-0">
                  <FrontsTab
                    shelfCount={shelfCount}
                    columnCount={columnCount}
                    frontConfigs={frontConfigs}
                    onFrontConfigChange={handleFrontConfigChange}
                    dimensions={selectedFurniture.dimensions}
                  />
                </TabsContent>

                <TabsContent value="colors" className="mt-0">
                  <ColorsTab
                    colorConfig={colorConfig}
                    onColorConfigChange={setColorConfig}
                    activeSection={colorActiveSection}
                    onActiveSectionChange={setColorActiveSection}
                  />
                </TabsContent>

                <TabsContent value="back" className="mt-0">
                  <BackTab backPanelConfig={backPanelConfig} setBackPanelConfig={handleBackPanelConfigChange} />
                </TabsContent>

                <TabsContent value="handles" className="mt-0">
                  <HandlesTab
                    globalHandleConfig={globalHandleConfig}
                    individualHandleConfigs={individualHandleConfigs}
                    useGlobalHandles={useGlobalHandles}
                    onGlobalHandleConfigChange={handleGlobalHandleConfigChange}
                    onIndividualHandleConfigChange={handleIndividualHandleConfigChange}
                    onUseGlobalHandlesChange={handleUseGlobalHandlesChange}
                    columnCount={columnCount}
                    frontConfigs={frontConfigs}
                    dimensions={selectedFurniture.dimensions}
                  />
                </TabsContent>

                <TabsContent value="size" className="mt-0">
                  <DimensionsTab
                    dimensions={selectedFurniture.dimensions}
                    onDimensionsChange={handleDimensionsChange}
                    furnitureType={selectedFurniture.type}
                    bevelConfig={selectedFurniture.bevelConfig}
                    onBevelChange={handleBevelChange}
                  />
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
          hasDoors={doorConfig.hasDoors}
          shelfCount={shelfCount}
          columnCount={columnCount}
          materialCategory={material}
          materialOption={materialColor}
          canvasRef={canvasRef as React.RefObject<HTMLDivElement>}
        />
      )}
    </div>
  )
}

// Named export for compatibility if some parts import it this way:
export { HybridFurnitureBuilder }
