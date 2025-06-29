"use client"

import { useState, useEffect, useRef } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { RotateCcw, Save, ShoppingCart } from "lucide-react"
import { FurnitureLibrary } from "@/components/furniture-library"
import { FurnitureBuilderCanvas } from "@/components/furniture-builder-canvas"
import { useFurnitureStore } from "@/store/furniture-store"
import { FURNITURE_TYPES, MATERIAL_CATEGORIES, FINISHES } from "@/constants/furniture-constants"
import { StructureTab } from "@/components/furniture-tabs/structure-tab"
import { SizeTab } from "@/components/furniture-tabs/size-tab"
import { MaterialTab } from "@/components/furniture-tabs/material-tab"
import { BackTab } from "@/components/furniture-tabs/back-tab"
import { BaseTab, type BaseConfig, type BaseType } from "@/components/furniture-tabs/base-tab"
import { DoorsTab, type DoorConfig } from "@/components/furniture-tabs/doors-tab"
import { DrawersTab, type DrawerConfig } from "@/components/furniture-tabs/drawers-tab"
import { calculateCompartmentLayout } from "@/utils/compartment-utils"
import { toast } from "@/components/ui/use-toast"
import { SaveConfigurationModal } from "@/components/save-configuration-modal"
import { CutListModal } from "@/components/cut-list-modal"
import { OrderModal } from "@/components/order-modal"
import { FurnitureCompartmentCustomizer } from "@/components/furniture-compartment-customizer"
import type { SavedConfiguration } from "@/utils/supabase-client"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"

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

interface HybridFurnitureBuilderProps {
  initialTemplate?: TemplateData | null
}

export function HybridFurnitureBuilder({ initialTemplate = null }: HybridFurnitureBuilderProps) {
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

      // Don't automatically enable doors - let user choose
      setDoorConfig({
        ...doorConfig,
        hasDoors: false, // Changed from true to false
      })

      // Cabinets might have drawers
      setDrawerConfig({
        ...drawerConfig,
        hasDrawers: false, // Changed to false by default
      })
    } else if (type === "sideboard") {
      // Sideboards, etc.
      setBaseConfig({
        ...baseConfig,
        type: "standard",
        height: 0,
      })

      // Don't automatically enable doors and drawers
      setDoorConfig({
        ...doorConfig,
        hasDoors: false, // Changed from true to false
      })

      setDrawerConfig({
        ...drawerConfig,
        hasDrawers: false, // Changed from true to false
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
    console.log("Base config changing:", newConfig)
    setBaseConfig(newConfig)

    // Update base configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find((item) => item.id === selectedFurnitureId)
      if (selectedItem) {
        console.log("Updating furniture base config:", newConfig)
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
    if (clearCompartmentSelection) {
      clearCompartmentSelection()
      setLastSelectionEvent("Cleared all selections")
    }
  }

  // When initialTemplate changes, update the existingConfigId
  useEffect(() => {
    if (initialTemplate?.id) {
      setExistingConfigId(initialTemplate.id)
    }
  }, [initialTemplate])

  return (
    <div className="h-screen flex bg-gray-50">
      {/* Left Sidebar - Furniture Library & Current Furniture */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Furniture Library */}
        <div className="flex-1 overflow-y-auto">
          <FurnitureLibrary className="p-4" />
        </div>

        <Separator />

        {/* Current Furniture Display */}
        <div className="h-64 p-4 overflow-y-auto">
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
      <div className="flex-1 flex flex-col min-h-0">
        {/* Canvas Header */}
        <div className="bg-white border-b border-gray-200 p-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium">Design Canvas</h2>

            <div className="flex gap-2">
              {doorConfig.hasDoors && (
                <Button variant="outline" size="sm" onClick={toggleDoors}>
                  {doorsOpen ? "Close Doors" : "Open Doors"}
                </Button>
              )}

              <Button variant={isMagnetizationEnabled ? "default" : "outline"} size="sm" onClick={toggleMagnetization}>
                {isMagnetizationEnabled ? "Magnetization: On" : "Magnetization: Off"}
              </Button>

              <Button variant={showFasteners ? "default" : "outline"} size="sm" onClick={toggleFasteners}>
                {showFasteners ? "Hide Fasteners" : "Show Fasteners"}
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
        <div className="flex-1 min-h-0 relative">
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
            />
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
            </p>
          </div>
        </div>
      </div>

      {/* Right Sidebar - Configuration */}
      <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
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
            <Tabs defaultValue="dimensions" value={activeTab} onValueChange={setActiveTab} className="h-full">
              <TabsList className="w-full grid grid-cols-3 m-4 mb-0">
                <TabsTrigger value="dimensions" className="text-xs">
                  Dimensions
                </TabsTrigger>
                <TabsTrigger value="structure" className="text-xs">
                  Structure
                </TabsTrigger>
                <TabsTrigger value="interior" className="text-xs">
                  Interior
                </TabsTrigger>
              </TabsList>

              <TabsList className="w-full grid grid-cols-3 m-4 mt-2">
                <TabsTrigger value="fronts" className="text-xs">
                  Fronts
                </TabsTrigger>
                <TabsTrigger value="colours" className="text-xs">
                  Colours
                </TabsTrigger>
                <TabsTrigger value="handles" className="text-xs">
                  Handles&Hinges
                </TabsTrigger>
              </TabsList>

              <div className="p-4">
                <TabsContent value="dimensions">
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
                    baseType={baseConfig.type}
                    setBaseType={(type) => handleBaseConfigChange({ ...baseConfig, type })}
                  />

                  {/* Add Base Configuration Section */}
                  <div className="mt-6">
                    <h3 className="text-sm font-medium mb-3">Base Configuration</h3>
                    <BaseTab
                      furnitureType={furnitureType}
                      baseConfig={baseConfig}
                      setBaseConfig={handleBaseConfigChange}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="interior">
                  <FurnitureCompartmentCustomizer
                    furnitureType={furnitureType}
                    dimensions={dimensions}
                    columnCount={columnCount}
                  />
                </TabsContent>

                <TabsContent value="fronts">
                  <Tabs defaultValue="doors" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="doors">Doors</TabsTrigger>
                      <TabsTrigger value="drawers">Drawers</TabsTrigger>
                    </TabsList>

                    <TabsContent value="doors" className="mt-4">
                      <DoorsTab
                        furnitureType={furnitureType}
                        doorConfig={doorConfig}
                        setDoorConfig={handleDoorConfigChange}
                        columnCount={columnCount}
                      />
                    </TabsContent>

                    <TabsContent value="drawers" className="mt-4">
                      <DrawersTab
                        furnitureType={furnitureType}
                        drawerConfig={drawerConfig}
                        setDrawerConfig={handleDrawerConfigChange}
                        compartmentHeight={selectedCompartment !== null ? 70 : dimensions.height}
                      />
                    </TabsContent>
                  </Tabs>
                </TabsContent>

                <TabsContent value="colours">
                  <Tabs defaultValue="structure" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="structure">Structure</TabsTrigger>
                      <TabsTrigger value="fronts">Fronts</TabsTrigger>
                      <TabsTrigger value="back">Back</TabsTrigger>
                    </TabsList>

                    <TabsContent value="structure" className="mt-4">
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

                    <TabsContent value="fronts" className="mt-4">
                      <div className="space-y-4">
                        <h3 className="text-sm font-medium">Front Colors</h3>
                        <p className="text-xs text-gray-500">
                          Configure door and drawer front colors separately from the main structure
                        </p>
                        {/* Door front colors */}
                        {doorConfig.hasDoors && (
                          <div className="space-y-2">
                            <h4 className="text-sm font-medium">Door Fronts</h4>
                            <MaterialTab
                              furnitureType={furnitureType}
                              material={doorConfig.material || material}
                              setMaterial={(newMaterial) =>
                                handleDoorConfigChange({
                                  ...doorConfig,
                                  material: newMaterial,
                                })
                              }
                              materialColor={doorConfig.color || materialColor}
                              setMaterialColor={(newColor) =>
                                handleDoorConfigChange({
                                  ...doorConfig,
                                  color: newColor,
                                })
                              }
                              finish={finish}
                              setFinish={handleFinishChange}
                            />
                          </div>
                        )}
                        {/* Drawer front colors */}
                        {drawerConfig.hasDrawers && (
                          <div className="space-y-2">
                            <h4 className="text-sm font-medium">Drawer Fronts</h4>
                            <MaterialTab
                              furnitureType={furnitureType}
                              material={drawerConfig.material || material}
                              setMaterial={(newMaterial) =>
                                handleDrawerConfigChange({
                                  ...drawerConfig,
                                  material: newMaterial,
                                })
                              }
                              materialColor={drawerConfig.color || materialColor}
                              setMaterialColor={(newColor) =>
                                handleDrawerConfigChange({
                                  ...drawerConfig,
                                  color: newColor,
                                })
                              }
                              finish={finish}
                              setFinish={handleFinishChange}
                            />
                          </div>
                        )}
                      </div>
                    </TabsContent>

                    <TabsContent value="back" className="mt-4">
                      <BackTab
                        furnitureType={furnitureType}
                        backPanelConfig={backPanelConfig}
                        setBackPanelConfig={handleBackPanelConfigChange}
                      />
                    </TabsContent>
                  </Tabs>
                </TabsContent>

                <TabsContent value="handles">
                  <Tabs defaultValue="handles" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="handles">Handles</TabsTrigger>
                      <TabsTrigger value="hinges">Hinges</TabsTrigger>
                    </TabsList>

                    <TabsContent value="handles" className="mt-4">
                      <div className="space-y-4">
                        <h3 className="text-sm font-medium">Handle Configuration</h3>

                        {/* Door handles */}
                        {doorConfig.hasDoors && (
                          <div className="space-y-3">
                            <h4 className="text-sm font-medium">Door Handles</h4>
                            <div className="space-y-2">
                              <Label>Handle Type</Label>
                              <RadioGroup
                                value={doorConfig.handleType || "bar"}
                                onValueChange={(value) =>
                                  handleDoorConfigChange({
                                    ...doorConfig,
                                    handleType: value,
                                  })
                                }
                              >
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="bar" id="door-bar" />
                                  <Label htmlFor="door-bar">Bar Handle</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="knob" id="door-knob" />
                                  <Label htmlFor="door-knob">Round Knob</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="edge" id="door-edge" />
                                  <Label htmlFor="door-edge">Edge Pull</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="invisible" id="door-invisible" />
                                  <Label htmlFor="door-invisible">Push-to-Open</Label>
                                </div>
                              </RadioGroup>
                            </div>
                          </div>
                        )}

                        {/* Drawer handles */}
                        {drawerConfig.hasDrawers && (
                          <div className="space-y-3">
                            <h4 className="text-sm font-medium">Drawer Handles</h4>
                            <div className="space-y-2">
                              <Label>Handle Type</Label>
                              <RadioGroup
                                value={drawerConfig.handleType || "bar"}
                                onValueChange={(value) =>
                                  handleDrawerConfigChange({
                                    ...drawerConfig,
                                    handleType: value,
                                  })
                                }
                              >
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="bar" id="drawer-bar" />
                                  <Label htmlFor="drawer-bar">Bar Handle</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="knob" id="drawer-knob" />
                                  <Label htmlFor="drawer-knob">Round Knob</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="edge" id="drawer-edge" />
                                  <Label htmlFor="drawer-edge">Edge Pull</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="push" id="drawer-push" />
                                  <Label htmlFor="drawer-push">Push-to-Open</Label>
                                </div>
                              </RadioGroup>
                            </div>
                          </div>
                        )}
                      </div>
                    </TabsContent>

                    <TabsContent value="hinges" className="mt-4">
                      <div className="space-y-4">
                        <h3 className="text-sm font-medium">Hinge Configuration</h3>

                        {doorConfig.hasDoors ? (
                          <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                              <Switch
                                id="soft-close-hinges"
                                checked={doorConfig.softClose || false}
                                onCheckedChange={(checked) =>
                                  handleDoorConfigChange({
                                    ...doorConfig,
                                    softClose: checked,
                                  })
                                }
                              />
                              <Label htmlFor="soft-close-hinges">Soft-Close Hinges</Label>
                            </div>

                            <div className="space-y-2">
                              <Label>Hinge Type</Label>
                              <RadioGroup defaultValue="concealed">
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="concealed" id="concealed" />
                                  <Label htmlFor="concealed">Concealed Hinges</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="visible" id="visible" />
                                  <Label htmlFor="visible">Visible Hinges</Label>
                                </div>
                              </RadioGroup>
                            </div>

                            <div className="space-y-2">
                              <Label>Opening Angle</Label>
                              <RadioGroup defaultValue="110">
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="95" id="angle-95" />
                                  <Label htmlFor="angle-95">95° Standard</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="110" id="angle-110" />
                                  <Label htmlFor="angle-110">110° Wide Opening</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <RadioGroupItem value="165" id="angle-165" />
                                  <Label htmlFor="angle-165">165° Full Access</Label>
                                </div>
                              </RadioGroup>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">Add doors to configure hinges</p>
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>
                </TabsContent>
              </div>
            </Tabs>
          ) : (
            <div className="p-4 text-center text-gray-500">
              <p>Select a furniture piece from the canvas or current furniture list to configure it.</p>
            </div>
          )}
        </div>

        {/* Configuration Footer - Price and Actions */}
        <div className="border-t border-gray-200 p-4 space-y-4">
          <div className="bg-gray-50 p-3 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Estimated Price:</span>
              <span className="text-xl font-bold">${calculatePrice()}</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Price includes materials, labor, and all selected components</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={handleReset} className="flex items-center justify-center gap-2 text-sm">
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            <Button
              variant="outline"
              onClick={handleSaveConfiguration}
              className="flex items-center justify-center gap-2 text-sm"
            >
              <Save className="h-4 w-4" />
              Save
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="flex items-center justify-center gap-2 text-sm"
              onClick={() => {
                toast({
                  title: "Added to cart",
                  description: `${furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1)} has been added to your cart.`,
                  variant: "default",
                })
              }}
            >
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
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

export default HybridFurnitureBuilder
