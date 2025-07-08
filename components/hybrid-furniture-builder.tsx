"use client"

import { useState, useEffect, useRef } from "react"
import type React from "react"

import { Separator } from "@/components/ui/separator"
import { useFurnitureStore } from "@/store/furniture-store"
import { FURNITURE_TYPES, MATERIAL_CATEGORIES, FINISHES } from "@/constants/furniture-constants"
import type { BaseConfig, BaseType } from "@/components/furniture-tabs/base-tab"
import type { DoorConfig } from "@/components/furniture-tabs/doors-tab"
import type { DrawerConfig } from "@/components/furniture-tabs/drawers-tab"
import { calculateCompartmentLayout } from "@/utils/compartment-utils"
import { toast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Home, Grid3X3, Magnet, Eye, EyeOff, RotateCcw, Save, ShoppingCart, FileText, Package } from "lucide-react"
import { FurnitureBuilderCanvas } from "@/components/furniture-builder-canvas"

// Simple Furniture Library Component
function FurnitureLibrary({ className }: { className?: string }) {
  const addFurniture = useFurnitureStore((state) => state.addFurniture)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)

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
    // Only pass the essential data, not the entire model object with DOM references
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
    const newFurniture = {
      id: `furniture-${Date.now()}`,
      type: model.type,
      position: [0, 0, 0] as [number, number, number],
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
      },
    }

    addFurniture(newFurniture)
    selectFurniture(newFurniture.id)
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
                  Š / V / G: (cm): {model.width} / {model.height} / {model.depth}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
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
  wardrobe: 299,
  bookshelf: 179,
}

interface HybridFurnitureBuilderProps {
  initialTemplate?: TemplateData | null
}

export function HybridFurnitureBuilder({ initialTemplate = null }: HybridFurnitureBuilderProps) {
  const router = useRouter()
  const [furnitureType, setFurnitureType] = useState<string>(initialTemplate?.type || "closet")
  const [activeTab, setActiveTab] = useState<string>("dimensions")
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
      thickness: 8, // thickness in mm (not cm)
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
      hasDoors: false, // Changed from true to false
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

  // State for walls visibility
  const [showWalls, setShowWalls] = useState(false)

  // Get state and actions from Zustand store with safe access
  const shelfPositions = useFurnitureStore((state) => state.shelfPositions || [])
  const columnPositions = useFurnitureStore((state) => state.columnPositions || [])
  const shelfCount = shelfPositions.length
  const columnCount = columnPositions.length
  const setShelfCount = useFurnitureStore((state) => state.setShelfCount)
  const setColumnCount = useFurnitureStore((state) => state.setColumnCount)
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const removeFurniture = useFurnitureStore((state) => state.removeFurniture)
  const updateFurnitureDimensions = useFurnitureStore((state) => state.updateFurnitureDimensions)
  const updateFurnitureConfiguration = useFurnitureStore((state) => state.updateFurnitureConfiguration)
  const selectedCompartment = useFurnitureStore((state) => state.selectedCompartment)
  const selectedCompartments = useFurnitureStore((state) => state.selectedCompartments || [])
  const selectCompartment = useFurnitureStore((state) => state.selectCompartment)
  const compartmentOptions = useFurnitureStore((state) => state.compartmentOptions || [])
  const updateCompartmentOption = useFurnitureStore((state) => state.updateCompartmentOption)
  const isMagnetizationEnabled = useFurnitureStore((state) => state.isMagnetizationEnabled)
  const toggleMagnetization = useFurnitureStore((state) => state.toggleMagnetization)
  const selectFurniture = useFurnitureStore((state) => state.selectFurniture)
  const addFurniture = useFurnitureStore((state) => state.addFurniture)

  // Add canvas ref
  const canvasRef = useRef<HTMLDivElement>(null)

  // Add debugging state to visualize selection events
  const [lastSelectionEvent, setLastSelectionEvent] = useState<string | null>(null)

  // Add state for the save configuration modal
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false)

  // Add existingConfigId state
  const [existingConfigId, setExistingConfigId] = useState<string | undefined>(initialTemplate?.id)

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

  // Handle drop from furniture library
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()

    try {
      const data = JSON.parse(e.dataTransfer.getData("application/json"))
      const canvasRect = canvasRef.current?.getBoundingClientRect()

      if (!canvasRect) return

      // Calculate drop position relative to canvas
      const x = ((e.clientX - canvasRect.left) / canvasRect.width) * 2 - 1
      const z = ((e.clientY - canvasRect.top) / canvasRect.height) * 2 - 1

      // Scale to room size (5m x 5m)
      const roomSize = 2.5
      const dropPosition = {
        x: x * roomSize,
        z: z * roomSize,
      }

      // Create new furniture item
      const newItem = {
        id: `furniture-${Date.now()}`,
        type: data.type,
        position: [
          dropPosition.x,
          data.height / 200, // Convert to meters and position at half height
          dropPosition.z,
        ] as [number, number, number],
        rotation: [0, 0, 0] as [number, number, number],
        dimensions: {
          width: data.width,
          height: data.height,
          depth: data.depth,
        },
        configuration: {
          material: "premium-decor",
          materialColor: "#FFFFFF",
          finish: "natural",
          doorConfig: {
            hasDoors: ["closet", "cabinet", "sideboard", "wardrobe"].includes(data.type),
            type: "double",
            material: "premium-decor",
            color: "#FFFFFF",
            handleType: "bar",
            handleColor: "#C0C0C0",
            softClose: true,
          },
          drawerConfig: {
            hasDrawers: data.id === "wardrobe-drawers" || data.type === "desk",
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
          shelfCount: data.type === "bookshelf" ? 4 : 0,
          columnCount: 0,
        },
      }

      addFurniture(newItem)
      selectFurniture(newItem.id)
      toast({
        title: "Furniture added",
        description: `${data.name} has been added to your design.`,
      })
    } catch (error) {
      console.error("Error handling drop:", error)
      toast({
        title: "Error",
        description: "Failed to add furniture to canvas.",
        variant: "destructive",
      })
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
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

  // Toggle walls visibility
  const toggleWalls = () => {
    const newShowWalls = !showWalls
    setShowWalls(newShowWalls)

    console.log("🏠 Walls toggled:", newShowWalls ? "ON" : "OFF")

    toast({
      title: newShowWalls ? "4 walls displayed" : "Walls hidden",
      description: newShowWalls
        ? "Room now shows 4 walls (5m×5m×3m) for better spatial context"
        : "Room walls are now hidden for cleaner view",
      duration: 2000,
    })
  }

  // Handle exit to home
  const handleExitToHome = () => {
    router.push("/")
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
    setFurnitureType("closet")
    setDimensions({
      width: FURNITURE_TYPES.closet.width,
      height: FURNITURE_TYPES.closet.height,
      depth: FURNITURE_TYPES.closet.depth,
    })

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
      hasDoors: false, // Changed from true to false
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

    // Reset walls
    setShowWalls(false)
  }

  // Handle add to cart
  const handleAddToCart = () => {
    toast({
      title: "Added to cart",
      description: `${furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1)} has been added to your cart.`,
      variant: "default",
    })
  }

  // Handle cut list generation
  const handleCutList = () => {
    toast({
      title: "Cut list generated",
      description: "Cut list has been generated for your furniture.",
      variant: "default",
    })
  }

  // Handle order now
  const handleOrderNow = () => {
    toast({
      title: "Order placed",
      description: `Your ${furnitureType} order has been placed for $${calculatePrice()}.`,
      variant: "default",
    })
  }

  // When initialTemplate changes, update the existingConfigId
  useEffect(() => {
    if (initialTemplate?.id) {
      setExistingConfigId(initialTemplate.id)
    }
  }, [initialTemplate])

  return (
    <div className="h-screen w-screen flex bg-gray-50 overflow-hidden">
      {/* Left Sidebar - Furniture Library & Current Furniture */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col flex-shrink-0">
        {/* Furniture Library */}
        <div className="flex-1 overflow-y-auto">
          <FurnitureLibrary className="" />
        </div>

        <Separator />

        {/* Current Furniture Display */}
        <div className="h-64 p-4 overflow-y-auto flex-shrink-0">
          <h3 className="text-lg font-medium mb-4">Current Furniture</h3>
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
                  onClick={() => selectFurniture(item.id)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium capitalize text-sm">{item.type}</p>
                      <p className="text-xs text-gray-500">
                        {item.dimensions.width}×{item.dimensions.height}×{item.dimensions.depth} cm
                      </p>
                    </div>
                    {selectedFurnitureId === item.id && (
                      <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full">Selected</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Center - Design Canvas */}
      <div className="flex-1 flex flex-col min-h-0 min-w-0">
        {/* Canvas Header */}
        <div className="bg-white border-b border-gray-200 p-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h2 className="text-lg font-medium">Design Canvas</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExitToHome}
                className="flex items-center gap-2 bg-transparent"
              >
                <Home className="h-4 w-4" />
                Exit to Home
              </Button>
            </div>

            <div className="flex gap-2 flex-wrap">
              <Button
                variant={showWalls ? "default" : "outline"}
                size="sm"
                onClick={toggleWalls}
                className={showWalls ? "bg-green-600 hover:bg-green-700" : ""}
              >
                <Grid3X3 className="h-4 w-4 mr-2" />
                {showWalls ? "Hide 4 Walls" : "Show 4 Walls"}
              </Button>

              {doorConfig.hasDoors && (
                <Button variant="outline" size="sm" onClick={toggleDoors}>
                  {doorsOpen ? "Close Doors" : "Open Doors"}
                </Button>
              )}

              <Button variant={isMagnetizationEnabled ? "default" : "outline"} size="sm" onClick={toggleMagnetization}>
                <Magnet className="h-4 w-4 mr-2" />
                Snap
              </Button>

              <Button variant={showFasteners ? "default" : "outline"} size="sm" onClick={toggleFasteners}>
                {showFasteners ? <Eye className="h-4 w-4 mr-2" /> : <EyeOff className="h-4 w-4 mr-2" />}
                Fasteners
              </Button>

              {selectedFurnitureId && (
                <Button variant="destructive" size="sm" onClick={() => removeFurniture(selectedFurnitureId)}>
                  Remove Selected
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 min-h-0 relative" ref={canvasRef} onDrop={handleDrop} onDragOver={handleDragOver}>
          <div className="absolute inset-0">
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
              showWalls={showWalls}
            />
          </div>

          {/* Drop Zone Indicator */}
          <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 text-sm text-gray-600 border pointer-events-none">
            Drag furniture from the library to add it here
          </div>
        </div>

        {/* Canvas Footer */}
        <div className="bg-white border-t border-gray-200 p-4 flex-shrink-0">
          <div className="text-sm text-gray-500">
            <p>Drag and drop furniture from the library. Drag items in the canvas to reposition them.</p>
            <p className="mt-1">
              Selected items: {selectedFurnitureId ? 1 : 0} | Total items: {roomFurniture.length}
              {selectedCompartment !== null && (
                <span className="ml-2 text-blue-600">Compartment {selectedCompartment + 1} selected</span>
              )}
              {showWalls && <span className="ml-2 text-green-600 font-medium">🏠 4 walls displayed (5m×5m×3m)</span>}
            </p>
          </div>
        </div>
      </div>

      {/* Right Sidebar - Configuration */}
      <div className="w-80 bg-white border-l border-gray-200 flex flex-col flex-shrink-0">
        <div className="p-4 border-b border-gray-200 flex-shrink-0">
          <h3 className="text-lg font-medium">Configuration</h3>
          {selectedFurnitureId ? (
            <p className="text-sm text-gray-500 mt-1">
              Configuring: {roomFurniture.find((item) => item.id === selectedFurnitureId)?.type}
            </p>
          ) : (
            <p className="text-sm text-gray-500 mt-1">Select furniture to configure</p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {selectedFurnitureId ? (
            <div className="p-4 text-center text-gray-500">
              <p>Configuration tabs would go here when implemented.</p>
              <p className="mt-2 text-xs">Current walls state: {showWalls ? "Visible" : "Hidden"}</p>
            </div>
          ) : (
            <div className="p-4 text-center text-gray-500">
              <p>Select a furniture piece from the canvas or current furniture list to configure it.</p>
            </div>
          )}
        </div>

        {/* Configuration Footer - Price and Actions */}
        <div className="border-t border-gray-200 p-4 space-y-3 flex-shrink-0">
          {/* Price Display */}
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Estimated Price:</span>
              <span className="text-xl font-bold">${calculatePrice()}</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Price includes materials, labor, and all selected components</p>
          </div>

          {/* Action Buttons Row 1 */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              onClick={handleReset}
              className="flex items-center justify-center gap-2 text-sm bg-transparent"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsSaveModalOpen(true)}
              className="flex items-center justify-center gap-2 text-sm bg-transparent"
            >
              <Save className="h-4 w-4" />
              Save
            </Button>
          </div>

          {/* Action Buttons Row 2 */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="flex items-center justify-center gap-2 text-sm bg-transparent"
              onClick={handleAddToCart}
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
            </Button>

            <Button
              variant="outline"
              className="flex items-center justify-center gap-2 text-sm bg-transparent"
              onClick={handleCutList}
            >
              <FileText className="h-4 w-4" />
              Cut List
            </Button>
          </div>

          {/* Order Now Button - Full Width */}
          <Button className="w-full flex items-center justify-center gap-2" onClick={handleOrderNow}>
            <Package className="h-4 w-4" />
            Order Now - ${calculatePrice()}
          </Button>
        </div>
      </div>
    </div>
  )
}

// Add default export
export default HybridFurnitureBuilder
