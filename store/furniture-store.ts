import { create } from "zustand"
import { subscribeWithSelector } from "zustand/middleware"
import type { Dimensions } from "@/types/furniture-types"
import { 
  scaleShelfPositions, 
  scaleColumnPositions, 
  applyComprehensiveScaling,
  type ScalingResult 
} from "@/utils/dimension-scaling-utils"

export interface ShelfPosition {
  index: number
  position: number
}


interface CompartmentOption {
  id: string
  type: "drawer" | "shelf" | "empty" | "column"
  shelfCount?: number
  drawers?: number
  columnCount?: number
  columnPositions?: number[]
}

interface CompartmentDivision {
  id: number
  divisions: Array<{ type: "horizontal" | "vertical"; position: number }>
}

interface HardwareComponent {
  id: string
  hardwareId: string
  name: string
  modelUrl?: string
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: number
  attachedTo: string
}

export interface RoomFurnitureItem {
  id: string
  type: string
  position: [number, number, number]
  rotation: [number, number, number]
  dimensions: Dimensions
  configuration: any // Detailed furniture configuration
}

interface FurnitureState {
  // Shelf and column positions
  shelfPositions: ShelfPosition[]
  columnPositions: ShelfPosition[]

  // Compartment customization
  compartmentOptions: CompartmentOption[]
  selectedCompartment: number | null
  selectedCompartments: number[] // Array of selected compartment indices


  // Compartment divisions
  compartmentDivisions: CompartmentDivision[]

  // Hardware components
  hardwareComponents: HardwareComponent[]
  selectedHardware: string[]

  // UI settings
  isGridVisible: boolean
  isMagnetizationEnabled: boolean

  // Furniture layout
  roomFurniture: RoomFurnitureItem[]
  selectedFurnitureId: string | null
  
  // 3D Model refresh trigger
  modelRefreshTrigger: number

  // Actions - Shelves and columns
  updateShelfPosition: (index: number, position: number) => void
  updateColumnPosition: (index: number, position: number) => void
  removeShelf: (index: number) => void
  removeColumn: (index: number) => void
  setShelfCount: (count: number, height: number) => void
  setColumnCount: (count: number, width: number) => void

  // Actions - Compartments
  selectCompartment: (index: number | null) => void
  toggleCompartmentSelection: (index: number) => void // Toggle selection of a compartment
  selectMultipleCompartments: (indices: number[]) => void // Select multiple compartments
  clearCompartmentSelection: () => void // Clear all compartment selections
  updateCompartmentOption: (index: number, option: Partial<CompartmentOption>) => void
  updateMultipleCompartmentOptions: (indices: number[], option: Partial<CompartmentOption>) => void // Update multiple compartments

  // Actions - Compartment divisions
  divideCompartment: (compartmentId: number, direction: "horizontal" | "vertical") => void
  getCompartmentDivisions: () => CompartmentDivision[]

  // Actions - Hardware components
  addHardwareComponent: (component: Omit<HardwareComponent, "id">) => void
  removeHardwareComponent: (id: string) => void
  updateHardwarePosition: (id: string, position: [number, number, number]) => void
  updateHardwareRotation: (id: string, rotation: [number, number, number]) => void
  selectHardware: (id: string) => void
  clearHardwareSelection: () => void

  // Actions - Room furniture
  addFurniture: (item: RoomFurnitureItem) => void
  updateFurniturePosition: (id: string, position: [number, number, number]) => void
  updateFurnitureRotation: (id: string, rotation: [number, number, number]) => void
  updateFurnitureDimensions: (id: string, dimensions: Dimensions) => void
  updateFurnitureDimensionsWithScaling: (id: string, dimensions: Dimensions, enableScaling?: boolean) => void
  updateFurnitureConfiguration: (id: string, configuration: any) => void
  removeFurniture: (id: string) => void
  selectFurniture: (id: string | null) => void

  // Actions - UI settings
  toggleGridVisibility: () => void
  toggleMagnetization: () => void
  setMagnetization: (enabled: boolean) => void
  
  
  // Actions - 3D Model refresh
  triggerModelRefresh: () => void
}

export const useFurnitureStore = create<FurnitureState>()(
  subscribeWithSelector((set, get) => ({
    shelfPositions: [],
    columnPositions: [],
    compartmentOptions: [],
    selectedCompartment: null,
    selectedCompartments: [], // Initialize as empty array
    compartmentDivisions: [], // Initialize as empty array
    hardwareComponents: [],
    selectedHardware: [],
    roomFurniture: [],
    selectedFurnitureId: null,
    modelRefreshTrigger: 0, // Initialize refresh trigger
    isGridVisible: false, // Grid is visible by default
    isMagnetizationEnabled: true, // Magnetization is enabled by default

    // Shelf and column actions
    updateShelfPosition: (index, position) =>
      set((state) => {
        const updated = [...state.shelfPositions]
        const existingIndex = updated.findIndex((item) => item.index === index)

        if (existingIndex >= 0) {
          updated[existingIndex].position = position
        } else {
          updated.push({ index, position })
        }

        return { shelfPositions: updated }
      }),

    updateColumnPosition: (index, position) =>
      set((state) => ({
        columnPositions: state.columnPositions.map((item) => (item.index === index ? { ...item, position } : item)),
      })),

    removeShelf: (index) =>
      set((state) => ({
        shelfPositions: state.shelfPositions.filter((item) => item.index !== index),
      })),

    removeColumn: (index) =>
      set((state) => ({
        columnPositions: state.columnPositions.filter((item) => item.index !== index),
      })),

    // Improved shelf count setter - preserves existing positions
    setShelfCount: (count, height) =>
      set((state) => {
        const panelThickness = 0.018 // 18mm
        const currentCount = state.shelfPositions.length
        const shelfSpacing = (height - 2 * panelThickness) / (count + 1)

        // If reducing shelf count, remove excess shelves
        if (count < currentCount) {
          const sortedPositions = [...state.shelfPositions].sort((a, b) => a.index - b.index)
          return { shelfPositions: sortedPositions.slice(0, count) }
        }

        // If adding shelves, keep existing ones and add new ones with calculated positions
        if (count > currentCount) {
          const newPositions = [...state.shelfPositions]

          // Add new shelves with appropriate indices and positions
          for (let i = currentCount; i < count; i++) {
            newPositions.push({
              index: i,
              position: panelThickness + (i + 1) * shelfSpacing,
            })
          }

          return { shelfPositions: newPositions }
        }

        // If count hasn't changed, don't modify anything
        return { shelfPositions: state.shelfPositions }
      }),

    // Improved column count setter - preserves existing positions
    setColumnCount: (count, width) =>
      set((state) => {
        const panelThickness = 0.018 // 18mm
        const currentCount = state.columnPositions.length
        const dividerSpacing = width / (count + 1)

        // If reducing column count, remove excess columns
        if (count < currentCount) {
          const sortedPositions = [...state.columnPositions].sort((a, b) => a.index - b.index)
          return { columnPositions: sortedPositions.slice(0, count) }
        }

        // If adding columns, keep existing ones and add new ones with calculated positions
        if (count > currentCount) {
          const newPositions = [...state.columnPositions]

          // Add new columns with appropriate indices and positions
          for (let i = currentCount; i < count; i++) {
            newPositions.push({
              index: i,
              position: -width / 2 + (i + 1) * dividerSpacing,
            })
          }

          return { columnPositions: newPositions }
        }

        // If count hasn't changed, don't modify anything
        return { columnPositions: state.columnPositions }
      }),

    // Compartment actions
    selectCompartment: (index) =>
      set((state) => {
        // Also update selectedCompartments for backwards compatibility
        return {
          selectedCompartment: index,
          selectedCompartments: index !== null ? [index] : [],
        }
      }),

    toggleCompartmentSelection: (index) =>
      set((state) => {
        // Check if the compartment is already selected
        const isSelected = state.selectedCompartments.includes(index)

        // Toggle selection
        const newSelectedCompartments = isSelected
          ? state.selectedCompartments.filter((i) => i !== index)
          : [...state.selectedCompartments, index]

        // Update selectedCompartment to be the last selected one or null if none selected
        const selectedCompartment =
          newSelectedCompartments.length > 0 ? newSelectedCompartments[newSelectedCompartments.length - 1] : null

        return {
          selectedCompartments: newSelectedCompartments,
          selectedCompartment,
        }
      }),

    selectMultipleCompartments: (indices) =>
      set(() => ({
        selectedCompartments: Array.isArray(indices) ? indices : [],
        selectedCompartment: Array.isArray(indices) && indices.length > 0 ? indices[indices.length - 1] : null,
      })),

    clearCompartmentSelection: () =>
      set(() => ({
        selectedCompartments: [],
        selectedCompartment: null,
      })),

    updateCompartmentOption: (index, option) =>
      set((state) => {
        const updated = [...state.compartmentOptions]
        // Make sure the compartment id follows the expected format
        const compartmentId = `compartment-${index}`

        // Find the existing option with this id
        const existingIndex = updated.findIndex((item) => item.id === compartmentId)

        if (existingIndex >= 0) {
          // Update existing option
          updated[existingIndex] = {
            ...updated[existingIndex],
            ...option,
            id: compartmentId, // Ensure id is correct
          }
        } else {
          // Create new option with the proper id
          updated.push({
            id: compartmentId,
            type: "empty",
            ...option,
          })
        }

        console.log("Updated compartment options:", updated)

        return { compartmentOptions: updated }
      }),

    updateMultipleCompartmentOptions: (indices, option) =>
      set((state) => {
        const updated = [...state.compartmentOptions]

        // Update each compartment in the indices array
        indices.forEach((index) => {
          // Make sure the compartment id follows the expected format
          const compartmentId = `compartment-${index}`

          // Find the existing option with this id
          const existingIndex = updated.findIndex((item) => item.id === compartmentId)

          if (existingIndex >= 0) {
            // Update existing option
            updated[existingIndex] = {
              ...updated[existingIndex],
              ...option,
              id: compartmentId, // Ensure id is correct
            }
          } else {
            // Create new option with the proper id
            updated.push({
              id: compartmentId,
              type: "empty",
              ...option,
            })
          }
        })

        console.log("Updated multiple compartment options:", updated)

        return { compartmentOptions: updated }
      }),

    // Compartment division actions
    divideCompartment: (compartmentId, direction) =>
      set((state) => {
        const divisions = [...(state.compartmentDivisions || [])]
        const existingDivision = divisions.find((d) => d.id === compartmentId)

        if (existingDivision) {
          existingDivision.divisions.push({
            type: direction,
            position: 0.5,
          })
        } else {
          divisions.push({
            id: compartmentId,
            divisions: [
              {
                type: direction,
                position: 0.5,
              },
            ],
          })
        }

        return {
          compartmentDivisions: divisions,
        }
      }),

    getCompartmentDivisions: () => {
      const state = get()
      return state.compartmentDivisions || []
    },

    // Hardware component actions
    addHardwareComponent: (component) =>
      set((state) => ({
        hardwareComponents: [
          ...state.hardwareComponents,
          {
            id: `hardware-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            ...component,
          },
        ],
      })),

    removeHardwareComponent: (id) =>
      set((state) => ({
        hardwareComponents: state.hardwareComponents.filter((h) => h.id !== id),
        selectedHardware: state.selectedHardware.filter((h) => h !== id),
      })),

    updateHardwarePosition: (id, position) =>
      set((state) => ({
        hardwareComponents: state.hardwareComponents.map((h) => (h.id === id ? { ...h, position } : h)),
      })),

    updateHardwareRotation: (id, rotation) =>
      set((state) => ({
        hardwareComponents: state.hardwareComponents.map((h) => (h.id === id ? { ...h, rotation } : h)),
      })),

    selectHardware: (id) =>
      set((state) => ({
        selectedHardware: state.selectedHardware.includes(id)
          ? state.selectedHardware.filter((h) => h !== id)
          : [...state.selectedHardware, id],
      })),

    clearHardwareSelection: () => set({ selectedHardware: [] }),

    // Room furniture actions
    addFurniture: (item) =>
      set((state) => ({
        roomFurniture: [...state.roomFurniture, item],
        selectedFurnitureId: item.id,
      })),

    updateFurniturePosition: (id, position) =>
      set((state) => ({
        roomFurniture: state.roomFurniture.map((item) => (item.id === id ? { ...item, position } : item)),
      })),

    updateFurnitureRotation: (id, rotation) =>
      set((state) => ({
        roomFurniture: state.roomFurniture.map((item) => (item.id === id ? { ...item, rotation } : item)),
      })),

    updateFurnitureDimensions: (id, dimensions) =>
      set((state) => ({
        roomFurniture: state.roomFurniture.map((item) => (item.id === id ? { ...item, dimensions } : item)),
      })),

    updateFurnitureDimensionsWithScaling: (id, dimensions, enableScaling = true) =>
      set((state) => {
        const furniture = state.roomFurniture.find((item) => item.id === id)
        if (!furniture) return state

        const updatedFurniture = { ...furniture, dimensions }
        
        if (enableScaling) {
          // Apply comprehensive scaling to connected elements
          const scalingResult = applyComprehensiveScaling(
            furniture.dimensions,
            dimensions,
            state.shelfPositions,
            state.columnPositions,
            { 
              scaleConnectedElements: true,
              preserveMinDistances: true,
              scalingBounds: { min: 0.1, max: 5.0 }
            }
          )
          
          // Update furniture configuration with scaling metadata
          const updatedConfiguration = {
            ...furniture.configuration,
            scalingHistory: [
              ...(furniture.configuration?.scalingHistory || []),
              {
                timestamp: new Date().toISOString(),
                oldDimensions: furniture.dimensions,
                newDimensions: dimensions,
                scalingFactors: scalingResult.scalingFactors,
                affectedElements: scalingResult.scalingMetadata?.affectedElements || []
              }
            ].slice(-10) // Keep last 10 scaling operations
          }
          
          return {
            roomFurniture: state.roomFurniture.map((item) => 
              item.id === id ? { ...updatedFurniture, configuration: updatedConfiguration } : item
            ),
            shelfPositions: scalingResult.adjustedShelfPositions || state.shelfPositions,
            columnPositions: scalingResult.adjustedColumnPositions || state.columnPositions,
            modelRefreshTrigger: state.modelRefreshTrigger + 1, // Trigger 3D refresh
          }
        }

        return {
          roomFurniture: state.roomFurniture.map((item) => 
            item.id === id ? updatedFurniture : item
          ),
          modelRefreshTrigger: state.modelRefreshTrigger + 1, // Trigger 3D refresh
        }
      }),

    updateFurnitureConfiguration: (id, configuration) =>
      set((state) => ({
        roomFurniture: state.roomFurniture.map((item) => (item.id === id ? { ...item, configuration } : item)),
      })),

    removeFurniture: (id) =>
      set((state) => ({
        roomFurniture: state.roomFurniture.filter((item) => item.id !== id),
        selectedFurnitureId: state.selectedFurnitureId === id ? null : state.selectedFurnitureId,
      })),

    selectFurniture: (id) => set({ selectedFurnitureId: id }),

    // UI settings actions
    toggleGridVisibility: () =>
      set((state) => ({
        isGridVisible: !state.isGridVisible,
      })),

    toggleMagnetization: () =>
      set((state) => ({
        isMagnetizationEnabled: !state.isMagnetizationEnabled,
      })),

    setMagnetization: (enabled) => set({ isMagnetizationEnabled: enabled }),


    // 3D Model refresh action
    triggerModelRefresh: () =>
      set((state) => ({
        modelRefreshTrigger: state.modelRefreshTrigger + 1,
      })),
  })),
)
