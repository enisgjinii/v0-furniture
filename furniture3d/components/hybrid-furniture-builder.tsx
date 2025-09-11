"use client"

import { useState, useEffect, useRef } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { FurnitureLibrary } from "@/components/furniture-library"
import { FurnitureBuilderCanvas } from "@/components/furniture-builder-canvas"
import { useFurnitureStore } from "@/store/furniture-store"
import { FURNITURE_TYPES, MATERIAL_CATEGORIES, FINISHES } from "@/constants/furniture-constants"
import { StructureTab } from "@/components/furniture-tabs/structure-tab"
import { CompartmentTab } from "@/components/furniture-tabs/compartment-tab"
import { SizeTab } from "@/components/furniture-tabs/size-tab"
import { MaterialTab } from "@/components/furniture-tabs/material-tab"
import { MaterialTabWithPatterns } from "@/components/furniture-tabs/material-tab-with-patterns"
import type { Pattern } from "@/types/pattern-types"
import { BackTab } from "@/components/furniture-tabs/back-tab"
import { BaseTab, type BaseConfig, type BaseType } from "@/components/furniture-tabs/base-tab"
import { DoorsTab, type DoorConfig } from "@/components/furniture-tabs/doors-tab"
import { DrawersTab, type DrawerConfig } from "@/components/furniture-tabs/drawers-tab"
import { calculateCompartmentLayout } from "@/utils/compartment-utils"
import { FurnitureTypeDropdown } from "@/components/ui/furniture-type-dropdown"
import { Separator } from "@/components/ui/separator"
import { ShoppingCart, RotateCcw, Save, FileText } from "lucide-react"
import { OrderModal } from "@/components/order-modal"
import { CutListModal } from "@/components/cut-list-modal"
import { toast } from "@/components/ui/use-toast"
import { SaveConfigurationModal } from "@/components/save-configuration-modal"
import { type SavedConfiguration } from "@/utils/supabase-client"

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
  type: string;
  dimensions: {
    width: number;
    height: number;
    depth: number;
  };
  material: string;
  materialColor: string;
  configuration: any;
  id?: string; // Add ID field to track existing configurations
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
  initialTemplate?: TemplateData | null;
}

export function HybridFurnitureBuilder({ initialTemplate = null }: HybridFurnitureBuilderProps) {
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
    initialTemplate?.materialColor || MATERIAL_CATEGORIES[0].options[0].color
  )
  const [finish, setFinish] = useState<string>("natural")

  // Texture/pattern selection state
  const [selectedPattern, setSelectedPattern] = useState<string | null>(null)
  const [currentPattern, setCurrentPattern] = useState<Pattern | null>(null)
  
  // Back panel configuration state
  const [backPanelConfig, setBackPanelConfig] = useState<BackPanelConfig>(
    initialTemplate?.configuration?.backPanelConfig || {
      inset: false,
      thickness: 8, // thickness in mm (not cm)
      noOffset: false,
      material: "premium-decor",
      color: MATERIAL_CATEGORIES[0].options[0].color
    }
  )
  
  // Base configuration state
  const [baseConfig, setBaseConfig] = useState<BaseConfig>(
    initialTemplate?.configuration?.baseConfig || {
      type: "standard" as BaseType,
      height: 0,
      legStyle: "round",
      legColor: "#222222",
      hasAdjustableFeet: false
    }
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
      softClose: true
    }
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
      fullExtension: false
    }
  )
  
  // State for door open/close animation
  const [doorsOpen, setDoorsOpen] = useState(false)
  
  // State for mounting strip
  const [hasMountingStrip, setHasMountingStrip] = useState(false);
  
  // State for fasteners visibility
  const [showFasteners, setShowFasteners] = useState(true);
  
  // Get state and actions from Zustand store
  const shelfCount = useFurnitureStore(state => state.shelfPositions.length)
  const columnCount = useFurnitureStore(state => state.columnPositions.length)
  const columnPositions = useFurnitureStore(state => state.columnPositions)
  const setShelfCount = useFurnitureStore(state => state.setShelfCount)
  const setColumnCount = useFurnitureStore(state => state.setColumnCount)
  const selectedFurnitureId = useFurnitureStore(state => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore(state => state.roomFurniture)
  const removeFurniture = useFurnitureStore(state => state.removeFurniture)
  const updateFurnitureDimensions = useFurnitureStore(state => state.updateFurnitureDimensions)
  const updateFurnitureConfiguration = useFurnitureStore(state => state.updateFurnitureConfiguration)
  const selectedCompartment = useFurnitureStore(state => state.selectedCompartment)
  const selectedCompartments = useFurnitureStore(state => state.selectedCompartments)
  const selectCompartment = useFurnitureStore(state => state.selectCompartment)
  const compartmentOptions = useFurnitureStore(state => state.compartmentOptions)
  const updateCompartmentOption = useFurnitureStore(state => state.updateCompartmentOption)
  const isMagnetizationEnabled = useFurnitureStore(state => state.isMagnetizationEnabled)
  const toggleMagnetization = useFurnitureStore(state => state.toggleMagnetization)
  const selectFurniture = useFurnitureStore(state => state.selectFurniture)
  
  // Add canvas ref
  const canvasRef = useRef<HTMLDivElement>(null)
  
  // Add debugging state to visualize selection events
  const [lastSelectionEvent, setLastSelectionEvent] = useState<string | null>(null);
  
  // Add state for the save configuration modal
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false)
  
  // Add existingConfigId state
  const [existingConfigId, setExistingConfigId] = useState<string | undefined>(initialTemplate?.id)
  
  // Update material color when material type changes
  useEffect(() => {
    const category = MATERIAL_CATEGORIES.find(cat => cat.id === material)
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
    if (!initialTemplate) return;
    
    // Check if there's an initial template with room furniture data
    if (initialTemplate.configuration?.roomFurniture?.length > 0) {
      // Clear any existing furniture first
      const existingFurniture = useFurnitureStore.getState().roomFurniture;
      existingFurniture.forEach(item => {
        useFurnitureStore.getState().removeFurniture(item.id);
      });
      
      // Add all furniture items from the template
      initialTemplate.configuration.roomFurniture.forEach((item: any) => {
        useFurnitureStore.getState().addFurniture(item);
      });
      
      // Set the selected furniture if specified
      if (initialTemplate.configuration.selectedFurnitureId) {
        useFurnitureStore.getState().selectFurniture(
          initialTemplate.configuration.selectedFurnitureId
        );
      }
      
      console.log("Loaded furniture configuration with", 
        initialTemplate.configuration.roomFurniture.length, 
        "pieces"
      );
    } else {
      // If there is no roomFurniture but we have a template, create a default furniture item
      console.log("No roomFurniture found, creating default furniture from template");
      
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
        }
      };
      
      // Add the new furniture to the store
      useFurnitureStore.getState().addFurniture(newFurniture);
      console.log("Created default furniture from template:", newFurniture);
    }
  }, [initialTemplate]);
  
  // Update compartment count when columns change
  useEffect(() => {
    // Calculate how many compartments we should have based on columns
    const layout = calculateCompartmentLayout(
      dimensions.width, 
      dimensions.height, 
      dimensions.depth,
      columnPositions
    )
    
    // Initialize any new compartments with empty configuration
    for (let i = 0; i < layout.count; i++) {
      // If this compartment doesn't exist in our options yet, initialize it
      if (!compartmentOptions.some(option => option.id === `compartment-${i}`)) {
        updateCompartmentOption(i, { 
          id: `compartment-${i}`, 
          type: 'empty' 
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
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        // Update dimensions state based on selected furniture
        setDimensions(selectedItem.dimensions);
        
        // Update furniture type if needed
        if (selectedItem.type !== furnitureType) {
          setFurnitureType(selectedItem.type);
        }
        
        // Sync back panel configuration
        if (selectedItem.configuration?.backPanelConfig) {
          setBackPanelConfig(selectedItem.configuration.backPanelConfig);
        }
        
        // Sync base configuration
        if (selectedItem.configuration?.baseConfig) {
          setBaseConfig(selectedItem.configuration.baseConfig);
        }
        
        // Sync doorConfig with selected furniture
        if (selectedItem?.configuration?.doorConfig) {
          setDoorConfig({
            ...selectedItem.configuration.doorConfig,
            // Ensure we have material and color if not set
            material: selectedItem.configuration.doorConfig.material || 'premium-decor',
            color: selectedItem.configuration.doorConfig.color || '#FFFFFF'
          });
          setDoorsOpen(selectedItem.configuration.doorsOpen || false);
        } else {
          // Set default door configuration if none exists
          setDoorConfig({
            hasDoors: selectedItem?.configuration?.hasDoors || false,
            type: "double",
            material: 'premium-decor',
            color: '#FFFFFF',
            handleType: 'bar',
            handleColor: '#C0C0C0',
            softClose: true
          });
          setDoorsOpen(selectedItem?.configuration?.doorsOpen || false);
        }

        // Sync drawerConfig with selected furniture
        if (selectedItem?.configuration?.drawerConfig) {
          setDrawerConfig({
            ...selectedItem.configuration.drawerConfig,
            // Ensure we have material and color if not set
            material: selectedItem.configuration.drawerConfig.material || 'premium-decor',
            color: selectedItem.configuration.drawerConfig.color || '#FFFFFF'
          });
        } else {
          // Set default drawer configuration if none exists
          setDrawerConfig({
            hasDrawers: selectedItem?.configuration?.hasDrawers || false,
            count: 2,
            material: 'premium-decor',
            color: '#FFFFFF',
            handleType: 'bar',
            handleColor: '#C0C0C0',
            softClose: true,
            fullExtension: false
          });
        }

        // Sync shelf and column count with selected furniture
        if (selectedItem?.configuration?.shelfCount !== undefined) {
          // We'll use setShelfCount to update the shelf positions
          setShelfCount(selectedItem.configuration.shelfCount, dimensions.height);
        }

        if (selectedItem?.configuration?.columnCount !== undefined) {
          // We'll use setColumnCount to update the column positions
          setColumnCount(selectedItem.configuration.columnCount, dimensions.width);
        }

        // Sync mountingStrip with selected furniture
        if (selectedItem?.configuration?.hasMountingStrip !== undefined) {
          setHasMountingStrip(selectedItem.configuration.hasMountingStrip);
        }
      }
    }
  }, [selectedFurnitureId, roomFurniture]);
  
  // Initialize shelf and column counts from template if available
  useEffect(() => {
    if (initialTemplate?.configuration) {
      const config = initialTemplate.configuration;
      
      // Set shelf count if specified in template
      if (config.shelfCount !== undefined) {
        setShelfCount(config.shelfCount, dimensions.height);
      }
      
      // Set column count if specified in template
      if (config.columnCount !== undefined) {
        setColumnCount(config.columnCount, dimensions.width);
      }
      
      // Set mounting strip if specified in template
      if (config.hasMountingStrip !== undefined) {
        setHasMountingStrip(config.hasMountingStrip);
      }
    }
  }, [initialTemplate, dimensions]); // Only run once when template or dimensions change
  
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
        height: 15
      })
      
      // Tables and desks typically don't have doors
      setDoorConfig({
        ...doorConfig,
        hasDoors: false
      })
      
      // Tables and desks typically don't have drawers by default
      setDrawerConfig({
        ...drawerConfig,
        hasDrawers: type === "desk" // Only desks have drawers by default
      })
    } else if (type === "closet" || type === "cabinet") {
      // Default for cabinets, closets, etc.
      setBaseConfig({
        ...baseConfig,
        type: "standard",
        height: 0
      })
      
      // Cabinets and closets typically have doors
      setDoorConfig({
        ...doorConfig,
        hasDoors: true
      })
      
      // Cabinets might have drawers
      setDrawerConfig({
        ...drawerConfig,
        hasDrawers: type === "cabinet"
      })
    } else if (type === "sideboard") {
      // Sideboards, etc.
      setBaseConfig({
        ...baseConfig,
        type: "standard",
        height: 0
      })
      
      // Sideboards typically have both doors and drawers
      setDoorConfig({
        ...doorConfig,
        hasDoors: true
      })
      
      setDrawerConfig({
        ...drawerConfig,
        hasDrawers: true
      })
    }
  }
  
  // Handle dimensions change
  const handleDimensionsChange = (newDimensions: {
    width: number;
    height: number;
    depth: number;
  }) => {
    console.log("Dimensions changed:", newDimensions);
    setDimensions(newDimensions);
    
    // If there's a selected furniture piece, update its dimensions too
    if (selectedFurnitureId) {
      updateFurnitureDimensions(selectedFurnitureId, newDimensions);
    }
  }
  
  // Handle structure changes
  const handleShelfCountChange = (count: number) => {
    setShelfCount(count, dimensions.height)
    
    // Update shelf count for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          shelfCount: count
        });
      }
    }
  }
  
  const handleColumnCountChange = (count: number) => {
    setColumnCount(count, dimensions.width)
    
    // Update column count for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          columnCount: count
        });
      }
    }
  }
  
  // Toggle doors open/closed
  const toggleDoors = () => {
    setDoorsOpen(!doorsOpen);
    
    // Update doorsOpen configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          doorsOpen: !doorsOpen
        });
      }
    }
  }
  
  // Toggle fasteners visibility
  const toggleFasteners = () => {
    setShowFasteners(!showFasteners);
    
    // Update showFasteners configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          showFasteners: !showFasteners
        });
      }
    }
  }
  
  // Get the selected material price factor
  const getSelectedMaterialPrice = () => {
    const category = MATERIAL_CATEGORIES.find(cat => cat.id === material)
    if (!category) return 1.0

    const option = category.options.find(opt => opt.color === materialColor)
    return option ? option.price || 1.0 : 1.0
  }
  
  // Calculate price based on furniture configuration
  const calculatePrice = () => {
    const basePrice = BASE_PRICES[furnitureType as keyof typeof BASE_PRICES] || 199
    const materialFactor = getSelectedMaterialPrice()
    
    // Get finish factor
    const finishFactor = FINISHES.find(f => f.id === finish)?.factor || 1.0
    
    // Calculate volume in cubic meters
    const volume = (dimensions.width * dimensions.height * dimensions.depth) / 1000000
    
    // Calculate component costs
    const doorCost = doorConfig.hasDoors ? (doorConfig.type === "double" ? 80 : 50) : 0
    const drawerCost = drawerConfig.hasDrawers ? drawerConfig.count * 40 : 0
    const shelfCost = shelfCount * 15
    const columnCost = columnCount * 20
    
    // More detailed back panel cost calculation
    let backCost = 20; // Base cost
    if (backPanelConfig.inset) {
      backCost += 10; // Inset construction costs more
    }
    if (backPanelConfig.thickness > 10) {
      backCost += (backPanelConfig.thickness - 10) * 2; // Thicker panels cost more
    }
    if (backPanelConfig.material === "solid-wood") {
      backCost *= 1.8; // Solid wood back panels are more expensive
    }
    
    const baseCost = baseConfig.type === "standard" ? 0 : 
                     baseConfig.type === "legs" ? 60 :
                     baseConfig.type === "plinth" ? 40 : 50
    
    // Calculate bevel cost
    let bevelCost = 0
    if (bevelConfig && bevelConfig.type !== "none") {
      if (bevelConfig.type === "multiple") {
        // Multiple edges - cost per edge
        const edgeCount = bevelConfig.edges?.length || 0
        bevelCost = edgeCount * 15 // $15 per beveled edge
      } else {
        // Single edge bevel
        bevelCost = 15 // $15 for single edge bevel
      }
      
      // Additional cost for complex angles (non-45 degree angles)
      const hasComplexAngles = bevelConfig.edges?.some(edge => 
        edge.angle && (edge.angle < 30 || edge.angle > 60)
      ) || (bevelConfig.angle && (bevelConfig.angle < 30 || bevelConfig.angle > 60))
      
      if (hasComplexAngles) {
        bevelCost *= 1.5 // 50% premium for complex angles
      }
    }
    
    // Calculate total price
    const totalPrice = basePrice + 
                      (volume * 1000 * materialFactor * finishFactor) +
                      doorCost + 
                      drawerCost + 
                      shelfCost + 
                      columnCost + 
                      backCost + 
                      baseCost +
                      bevelCost
    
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

    // Reset pattern/texture selection
    setSelectedPattern(null)
    setCurrentPattern(null)
    
    // Reset back panel
    setBackPanelConfig({
      inset: false,
      thickness: 8,
      noOffset: false,
      material: "premium-decor",
      color: MATERIAL_CATEGORIES[0].options[0].color
    })
    
    // Reset base
    setBaseConfig({
      type: "standard" as BaseType,
      height: 0,
      legStyle: "round",
      legColor: "#222222",
      hasAdjustableFeet: false
    })
    
    // Reset doors
    setDoorConfig({
      hasDoors: true,
      type: "double",
      material: "premium-decor",
      color: MATERIAL_CATEGORIES[0].options[0].color,
      handleType: "bar",
      handleColor: "#C0C0C0",
      softClose: true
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
      fullExtension: false
    })
    
    // Reset door animation
    setDoorsOpen(false)
  }
  
  // Prepare the current configuration for saving
  const prepareConfigurationForSave = () => {
    // Get the full collection of furniture in the room
    const allFurniture = roomFurniture.map(item => ({
      id: item.id,
      type: item.type,
      position: item.position,
      rotation: item.rotation,
      dimensions: item.dimensions,
      configuration: item.configuration
    }));
    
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
        selectedFurnitureId: selectedFurnitureId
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
      setExistingConfigId(savedConfig.id);
    }
    
    // Provide feedback based on whether this was a new save or an update
    toast({
      title: existingConfigId ? "Design updated" : "Design saved",
      description: existingConfigId 
        ? "Your furniture design has been updated successfully." 
        : "Your furniture design has been saved successfully.",
    });
  }

  // Now add a function to update materials for the selected furniture
  const handleMaterialChange = (newMaterial: string) => {
    setMaterial(newMaterial);
    
    // Update material for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          material: newMaterial
        });
      }
    }
  }

  const handleMaterialColorChange = (newColor: string) => {
    setMaterialColor(newColor);
    
    // Update material color for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          materialColor: newColor
        });
      }
    }
  }

  const handleFinishChange = (newFinish: string) => {
    setFinish(newFinish);
    
    // Update finish for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          finish: newFinish
        });
      }
    }
  }

  // Handle selecting a texture/pattern; prefer texture over color if chosen
  const handlePatternSelect = (pattern: Pattern) => {
    setSelectedPattern(pattern.id)
    setCurrentPattern(pattern)

    // If pattern defines a finish type, align UI finish state to it
    if (pattern.finishType) {
      setFinish(pattern.finishType)
    }

    // Persist choice into selected furniture configuration (non-breaking extras)
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId)
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          // keep existing material fields; add texture metadata for future use
          textureUrl: pattern.texture_url || pattern.thumbnail_url || null,
          textureRepeatX: pattern.texture_repeat_x || 1,
          textureRepeatY: pattern.texture_repeat_y || 1,
          patternId: pattern.id,
        })
      }
    }
  }

  // Add handler function for back panel changes
  const handleBackPanelConfigChange = (newConfig: BackPanelConfig) => {
    setBackPanelConfig(newConfig);
    
    // Update back panel for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          backPanelConfig: newConfig
        });
      }
    }
  };

  // Add handler function for base configuration changes
  const handleBaseConfigChange = (newConfig: BaseConfig) => {
    setBaseConfig(newConfig);
    
    // Update base configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          baseConfig: newConfig
        });
      }
    }
  };

  // Add handler function for door configuration changes
  const handleDoorConfigChange = (newConfig: DoorConfig) => {
    setDoorConfig(newConfig);
    
    // Update door configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        // Log to verify the door config is being updated correctly
        console.log("Updating door config:", newConfig);
        
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          doorConfig: newConfig,
          // Also update doorsOpen state to ensure consistency
          doorsOpen: doorsOpen
        });
      }
    }
  };

  // Add handler function for drawer configuration changes
  const handleDrawerConfigChange = (newConfig: DrawerConfig) => {
    setDrawerConfig(newConfig);
    
    // Update drawer configuration for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        console.log("Updating drawer config:", newConfig);
        
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          drawerConfig: newConfig
        });
      }
    }
  };

  // Handle mounting strip toggle
  const handleMountingStripChange = (hasStrip: boolean) => {
    setHasMountingStrip(hasStrip);
    
    // Update mounting strip for selected furniture
    if (selectedFurnitureId) {
      const selectedItem = roomFurniture.find(item => item.id === selectedFurnitureId);
      if (selectedItem) {
        updateFurnitureConfiguration(selectedFurnitureId, {
          ...selectedItem.configuration,
          hasMountingStrip: hasStrip
        });
      }
    }
  }

  // Add effect to monitor selected compartment changes
  useEffect(() => {
    if (selectedCompartment !== null) {
      setActiveTab("compartments");
      setLastSelectionEvent(`Compartment ${selectedCompartment + 1} selected as primary`);
      console.log("Primary compartment selection changed:", selectedCompartment);
    }
  }, [selectedCompartment]);

  // Add separate effect for tracking multi-selection
  useEffect(() => {
    if (selectedCompartments.length > 0) {
      setActiveTab("compartments");
      setLastSelectionEvent(`${selectedCompartments.length} compartments selected`);
      console.log("Multiple compartments selected:", selectedCompartments);
    } else if (selectedCompartments.length === 0 && selectedCompartment === null) {
      setLastSelectionEvent("No compartments selected");
    }
  }, [selectedCompartments, selectedCompartment]);

  // Add function to clear compartment selection
  const clearAllCompartmentSelections = () => {
    const clearCompartmentSelection = useFurnitureStore.getState().clearCompartmentSelection;
    clearCompartmentSelection();
    setLastSelectionEvent("Cleared all selections");
  }

  // Render the debugging feedback component
  const renderDebugFeedback = () => {
    if (!lastSelectionEvent) return null;
    
    return (
      <div className="fixed top-0 right-0 bg-blue-600 text-white p-2 text-sm z-50">
        {lastSelectionEvent}
        <button 
          className="ml-2 bg-red-500 px-2 py-1 rounded"
          onClick={clearAllCompartmentSelections}
        >
          Clear
        </button>
      </div>
    );
  }

  // When initialTemplate changes, update the existingConfigId
  useEffect(() => {
    if (initialTemplate?.id) {
      setExistingConfigId(initialTemplate.id)
    }
  }, [initialTemplate])

  return (
    <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
      {/* Display debugging feedback */}
      {renderDebugFeedback()}
      
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Furniture Builder</h1>
        <p className="text-sm sm:text-base text-gray-600">Design and customize your furniture pieces</p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 sm:gap-8">
        {/* Left Panel - Library and Current Furniture */}
        <div className="lg:col-span-1 space-y-6 sm:space-y-8 max-h-[calc(100vh-2rem)] overflow-y-auto pb-6">
          {/* Furniture Library */}
          <FurnitureLibrary className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200" />
          
          {/* Current Furniture Display */}
          <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 sm:mb-6">Current Furniture</h2>
            <div className="space-y-3">
              {roomFurniture.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-500 mb-2">No furniture added yet</p>
                  <p className="text-xs text-gray-400">Drag items from the library above to get started</p>
                </div>
              ) : (
                roomFurniture.map(item => (
                  <div 
                    key={item.id}
                    className={`p-4 rounded-lg cursor-pointer transition-all duration-200 ${
                      selectedFurnitureId === item.id 
                        ? 'bg-blue-50 border-2 border-blue-200 shadow-sm' 
                        : 'hover:bg-gray-50 border-2 border-transparent hover:border-gray-200 hover:shadow-sm'
                    }`}
                    onClick={() => selectFurniture(item.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="font-semibold capitalize text-sm text-gray-900 mb-1">{item.type}</p>
                        <p className="text-xs text-gray-600">
                          {item.dimensions.width}x{item.dimensions.height}x{item.dimensions.depth} cm
                        </p>
                      </div>
                      {selectedFurnitureId === item.id && (
                        <span className="text-xs bg-blue-500 text-white px-1.5 py-0.5 rounded-full">
                          Selected
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          
          {/* Furniture Type Selection */}
          <div className="bg-white p-3 sm:p-4 rounded-lg shadow">
            <h2 className="text-base sm:text-lg font-medium mb-3 sm:mb-4">Furniture Type</h2>
            <FurnitureTypeDropdown 
              value={furnitureType} 
              onValueChange={handleFurnitureTypeChange} 
            />
          </div>
        </div>
        
        {/* Main Canvas Area - Larger and Centered */}
        <div className="lg:col-span-3">
          <div className="bg-white p-3 sm:p-4 rounded-lg shadow">
            <div className="flex justify-between items-center mb-3 sm:mb-4 flex-wrap gap-2">
              <h2 className="text-base sm:text-lg font-medium">Design Canvas</h2>
              
              <div className="flex gap-2">
                {doorConfig.hasDoors && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleDoors}
                    className="text-xs h-7 sm:h-8 px-2 sm:px-3"
                  >
                    {doorsOpen ? "Close Doors" : "Open Doors"}
                  </Button>
                )}
                
                <Button
                  variant={isMagnetizationEnabled ? "default" : "outline"}
                  size="sm"
                  onClick={toggleMagnetization}
                  className="text-xs h-7 sm:h-8 px-2 sm:px-3"
                >
                  {isMagnetizationEnabled ? "Magnetization: On" : "Magnetization: Off"}
                </Button>
                
                <Button
                  variant={showFasteners ? "default" : "outline"}
                  size="sm"
                  onClick={toggleFasteners}
                  className="text-xs h-7 sm:h-8 px-2 sm:px-3"
                >
                  {showFasteners ? "Hide Fasteners" : "Show Fasteners"}
                </Button>
                
                {selectedFurnitureId && (
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={() => removeFurniture(selectedFurnitureId)}
                    className="text-xs h-7 sm:h-8 px-2 sm:px-3"
                  >
                    Remove Selected
                  </Button>
                )}
              </div>
            </div>
            
            <div ref={canvasRef} className="h-[400px] sm:h-[600px] md:h-[700px]">
              <FurnitureBuilderCanvas 
                materialProps={{
                  material,
                  materialColor,
                  finish
                }}
                // If a texture/pattern is selected, pass it through for rendering
                textureUrl={currentPattern?.texture_url || currentPattern?.thumbnail_url || null}
                patternFinishType={finish}
                patternDimensions={{
                  thickness: currentPattern?.thickness,
                  length: currentPattern?.length,
                  width: currentPattern?.width,
                  textureRepeatX: currentPattern?.texture_repeat_x || 1,
                  textureRepeatY: currentPattern?.texture_repeat_y || 1,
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
            
            <div className="mt-3 sm:mt-4 text-xs sm:text-sm text-gray-500">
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
        
        {/* Right Panel - Configuration Controls */}
        <div className="lg:col-span-1 space-y-4 sm:space-y-6 max-h-[calc(100vh-2rem)] overflow-y-auto pb-4">
          <div className="bg-white p-3 sm:p-4 rounded-lg shadow">
            <Tabs defaultValue="size" value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="w-full grid grid-cols-2 sm:grid-cols-4 mb-4 overflow-x-auto">
                <TabsTrigger value="size" className="text-xs sm:text-sm py-1 px-2 sm:px-3">Size</TabsTrigger>
                <TabsTrigger value="structure" className="text-xs sm:text-sm py-1 px-2 sm:px-3">Structure</TabsTrigger>
                <TabsTrigger value="compartments" className={`text-xs sm:text-sm py-1 px-2 sm:px-3 flex items-center justify-center ${selectedCompartments.length > 0 ? "bg-blue-50" : ""}`}>
                  <span className="truncate">Compartments</span>
                  {selectedCompartments.length > 0 && (
                    <span className="ml-1 text-xs bg-blue-200 text-blue-800 px-1 py-0.5 rounded-full">
                      {selectedCompartments.length > 1 ? `${selectedCompartments.length}` : selectedCompartment! + 1}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="materials" className="text-xs sm:text-sm py-1 px-2 sm:px-3">Materials</TabsTrigger>
              </TabsList>
              
              <TabsList className="w-full grid grid-cols-2 sm:grid-cols-4 mb-4 overflow-x-auto">
                <TabsTrigger value="back" className="text-xs sm:text-sm py-1 px-2 sm:px-3">Back</TabsTrigger>
                <TabsTrigger value="base" className="text-xs sm:text-sm py-1 px-2 sm:px-3">Base</TabsTrigger>
                <TabsTrigger value="doors" className="text-xs sm:text-sm py-1 px-2 sm:px-3">Doors</TabsTrigger>
                <TabsTrigger value="drawers" className="text-xs sm:text-sm py-1 px-2 sm:px-3">Drawers</TabsTrigger>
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
                {/* Color-based materials (existing behavior) */}
                <MaterialTab 
                  furnitureType={furnitureType}
                  material={material}
                  setMaterial={handleMaterialChange}
                  materialColor={materialColor}
                  setMaterialColor={handleMaterialColorChange}
                  finish={finish}
                  setFinish={handleFinishChange}
                />

                {/* Texture/Pattern selection */}
                <div className="mt-6">
                  <h3 className="text-sm font-medium mb-2">Textures</h3>
                  <MaterialTabWithPatterns 
                    selectedPattern={selectedPattern}
                    setSelectedPattern={setSelectedPattern}
                    finish={finish}
                    setFinish={setFinish}
                    onPatternSelect={handlePatternSelect}
                  />
                </div>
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
            
            {/* Adjust price display for better mobile viewing */}
            <Separator className="my-4 sm:my-6" />
            
            <div className="space-y-3 sm:space-y-4">
              <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-xs sm:text-sm font-medium">Estimated Price:</span>
                  <span className="text-xl sm:text-2xl font-bold">${calculatePrice()}</span>
                </div>
                <p className="text-[10px] sm:text-xs text-gray-500 mt-1">
                  Price includes materials, labor, and all selected components
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <Button 
                  variant="outline" 
                  onClick={handleReset} 
                  className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm h-8 sm:h-10"
                >
                  <RotateCcw className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span>Reset</span>
                </Button>
                <Button 
                  variant="outline" 
                  onClick={handleSaveConfiguration}
                  className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm h-8 sm:h-10"
                >
                  <Save className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span>Save</span>
                </Button>
              </div>
              
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <Button 
                  variant="outline"
                  className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm h-8 sm:h-10"
                  onClick={() => {
                    toast({
                      title: "Added to cart",
                      description: `${furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1)} has been added to your cart.`,
                      variant: "default"
                    })
                  }}
                >
                  <ShoppingCart className="h-3 w-3 sm:h-4 sm:w-4" />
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
