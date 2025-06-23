import { create } from "zustand"
import { subscribeWithSelector } from "zustand/middleware"
import type { Dimensions } from "@/types/furniture-types"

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

interface FurnitureState {
  // Shelf and column positions
  shelfPositions: ShelfPosition[]
  columnPositions: ShelfPosition[]

  // Compartment customization
  compartmentOptions: CompartmentOption[]
  selectedCompartment: number | null
  selectedCompartments: number[] // Array of selected compartment indices

  // UI settings
  isGridVisible: boolean
  isMagnetizationEnabled: boolean

  // Furniture layout
  roomFurniture: RoomFurnitureItem[]
  selectedFurnitureId: string | null

  // Actions - Shelves and columns
  updateShelfPosition: (index: number, position: number) => void
  updateColumnPosition: (index: number, position: number) => void
  removeShelf: (index: number) => void
  removeColumn: (index: number) => void
  setShelfCount: (count: number, height: number) => void
  setColumnCount: (count: number, width: number) => void

  // Actions - Compartments
  selectCompartment: (index: number | null) => void
  toggleCompartmentSelection: (index: number) => void
  selectMultipleCompartments: (indices: number[]) => void
  clearCompartmentSelection: () => void
  updateCompartmentOption: (index: number, option: Partial<CompartmentOption>) => void
  updateMultipleCompartmentOptions: (indices: number[], option: Partial<CompartmentOption>) => void

  // Actions - Room furniture
  addFurniture: (item: RoomFurnitureItem) => void
  updateFurniturePosition: (id: string, position: [number, number, number]) => void
  updateFurnitureRotation: (id: string, rotation: [number, number, number]) => void
  updateFurnitureDimensions: (id: string, dimensions: Dimensions) => void
  updateFurnitureConfiguration: (id: string, configuration: any) => void
  removeFurniture: (id: string) => void
  selectFurniture: (id: string | null) => void

  // Actions - UI settings
  toggleGridVisibility: () => void
  toggleMagnetization: () => void
  setMagnetization: (enabled: boolean) => void
}

export interface RoomFurnitureItem {
  id: string
  type: string
  position: [number, number, number]
  rotation: [number, number, number]
  dimensions: Dimensions
  configuration: any // Detailed furniture configuration
}

// Helper function to calculate correct floor position
const getFloorPosition = (dimensions: Dimensions): number => {
  return dimensions.height / 200 // Half height in meters to center furniture vertically
}

export const useFurnitureStore = create<FurnitureState>()(
  subscribeWithSelector((set) => ({
    shelfPositions: [],
    columnPositions: [],
    compartmentOptions: [],
    selectedCompartment: null,
    selectedCompartments: [],
    roomFurniture: [],
    selectedFurnitureId: null,
    isGridVisible: true,
    isMagnetizationEnabled: true,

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
      set((state) => {
        const updated = [...state.columnPositions]
        const existingIndex = updated.findIndex((item) => item.index === index)

        if (existingIndex >= 0) {
          updated[existingIndex].position = position
        } else {
          updated.push({ index, position })
        }

        return { columnPositions: updated }
      }),

    removeShelf: (index) =>
      set((state) => ({
        shelfPositions: state.shelfPositions.filter((item) => item.index !== index),
      })),

    removeColumn: (index) =>
      set((state) => ({
        columnPositions: state.columnPositions.filter((item) => item.index !== index),
      })),

    setShelfCount: (count, height) =>
      set((state) => {
        const panelThickness = 0.018 // 18mm
        const currentCount = state.shelfPositions.length
        const shelfSpacing = (height - 2 * panelThickness) / (count + 1)

        if (count < currentCount) {
          const sortedPositions = [...state.shelfPositions].sort((a, b) => a.index - b.index)
          return { shelfPositions: sortedPositions.slice(0, count) }
        }

        if (count > currentCount) {
          const newPositions = [...state.shelfPositions]

          for (let i = currentCount; i < count; i++) {
            newPositions.push({
              index: i,
              position: panelThickness + (i + 1) * shelfSpacing,
            })
          }

          return { shelfPositions: newPositions }
        }

        return { shelfPositions: state.shelfPositions }
      }),

    setColumnCount: (count, width) =>
      set((state) => {
        const panelThickness = 0.018 // 18mm
        const currentCount = state.columnPositions.length
        const dividerSpacing = width / (count + 1)

        if (count < currentCount) {
          const sortedPositions = [...state.columnPositions].sort((a, b) => a.index - b.index)
          return { columnPositions: sortedPositions.slice(0, count) }
        }

        if (count > currentCount) {
          const newPositions = [...state.columnPositions]

          for (let i = currentCount; i < count; i++) {
            newPositions.push({
              index: i,
              position: -width / 2 + (i + 1) * dividerSpacing,
            })
          }

          return { columnPositions: newPositions }
        }

        return { columnPositions: state.columnPositions }
      }),

    // Compartment actions
    selectCompartment: (index) =>
      set((state) => {
        return {
          selectedCompartment: index,
          selectedCompartments: index !== null ? [index] : [],
        }
      }),

    toggleCompartmentSelection: (index) =>
      set((state) => {
        const isSelected = state.selectedCompartments.includes(index)
        const newSelectedCompartments = isSelected
          ? state.selectedCompartments.filter((i) => i !== index)
          : [...state.selectedCompartments, index]

        const selectedCompartment =
          newSelectedCompartments.length > 0 ? newSelectedCompartments[newSelectedCompartments.length - 1] : null

        return {
          selectedCompartments: newSelectedCompartments,
          selectedCompartment,
        }
      }),

    selectMultipleCompartments: (indices) =>
      set(() => ({
        selectedCompartments: indices,
        selectedCompartment: indices.length > 0 ? indices[indices.length - 1] : null,
      })),

    clearCompartmentSelection: () =>
      set(() => ({
        selectedCompartments: [],
        selectedCompartment: null,
      })),

    updateCompartmentOption: (index, option) =>
      set((state) => {
        const updated = [...state.compartmentOptions]
        const compartmentId = `compartment-${index}`

        const existingIndex = updated.findIndex((item) => item.id === compartmentId)

        if (existingIndex >= 0) {
          updated[existingIndex] = {
            ...updated[existingIndex],
            ...option,
            id: compartmentId,
          }
        } else {
          updated.push({
            id: compartmentId,
            type: "empty",
            ...option,
          })
        }

        return { compartmentOptions: updated }
      }),

    updateMultipleCompartmentOptions: (indices, option) =>
      set((state) => {
        const updated = [...state.compartmentOptions]

        indices.forEach((index) => {
          const compartmentId = `compartment-${index}`
          const existingIndex = updated.findIndex((item) => item.id === compartmentId)

          if (existingIndex >= 0) {
            updated[existingIndex] = {
              ...updated[existingIndex],
              ...option,
              id: compartmentId,
            }
          } else {
            updated.push({
              id: compartmentId,
              type: "empty",
              ...option,
            })
          }
        })

        return { compartmentOptions: updated }
      }),

    // Room furniture actions
    addFurniture: (item) =>
      set((state) => {
        // Ensure furniture is positioned on the floor
        const correctedItem = {
          ...item,
          position: [item.position[0], getFloorPosition(item.dimensions), item.position[2]] as [number, number, number],
        }

        return {
          roomFurniture: [...state.roomFurniture, correctedItem],
          selectedFurnitureId: correctedItem.id,
        }
      }),

    updateFurniturePosition: (id, position) =>
      set((state) => ({
        roomFurniture: state.roomFurniture.map((item) => {
          if (item.id === id) {
            // Ensure Y position keeps furniture on floor
            const correctedPosition: [number, number, number] = [
              position[0],
              getFloorPosition(item.dimensions),
              position[2],
            ]
            return { ...item, position: correctedPosition }
          }
          return item
        }),
      })),

    updateFurnitureRotation: (id, rotation) =>
      set((state) => ({
        roomFurniture: state.roomFurniture.map((item) => (item.id === id ? { ...item, rotation } : item)),
      })),

    updateFurnitureDimensions: (id, dimensions) =>
      set((state) => ({
        roomFurniture: state.roomFurniture.map((item) => {
          if (item.id === id) {
            // Recalculate floor position when dimensions change
            const newPosition: [number, number, number] = [
              item.position[0],
              getFloorPosition(dimensions),
              item.position[2],
            ]
            return { ...item, dimensions, position: newPosition }
          }
          return item
        }),
      })),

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
  })),
)
