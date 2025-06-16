import { create } from "zustand"
import { getPatterns, getEdgeOptions } from "@/utils/supabase-client"
import { isSupabaseConfigured } from "@/lib/env-check"

export interface Pattern {
  id: string
  name: string
  description?: string
  category: string
  color_hex: string
  finish_type: string
  price_factor: number
  active: boolean
  created_at?: string
  updated_at?: string
}

export interface EdgeOption {
  id: string
  name: string
  description?: string
  price_per_meter: number
  active: boolean
  created_at?: string
  updated_at?: string
}

interface PatternsState {
  patterns: Pattern[]
  edgeOptions: EdgeOption[]
  selectedPattern: Pattern | null
  selectedEdgeOption: EdgeOption | null
  isLoading: boolean
  error: string | null
  databaseAvailable: boolean

  // Actions
  setSelectedPattern: (pattern: Pattern | null) => void
  setSelectedEdgeOption: (edgeOption: EdgeOption | null) => void
  loadPatterns: () => Promise<void>
  loadEdgeOptions: () => Promise<void>
  initializeStore: () => Promise<void>
}

// Default patterns for when database is not available
const DEFAULT_PATTERNS: Pattern[] = [
  {
    id: "default-oak",
    name: "Oak Natural",
    description: "Natural oak wood finish",
    category: "solid-wood",
    color_hex: "#D2B48C",
    finish_type: "natural",
    price_factor: 1.2,
    active: true,
  },
  {
    id: "default-pine",
    name: "Pine Stained",
    description: "Stained pine wood",
    category: "solid-wood",
    color_hex: "#8B4513",
    finish_type: "stained",
    price_factor: 1.0,
    active: true,
  },
  {
    id: "default-white",
    name: "White Laminate",
    description: "Clean white laminate finish",
    category: "laminate",
    color_hex: "#FFFFFF",
    finish_type: "laminate",
    price_factor: 0.8,
    active: true,
  },
]

const DEFAULT_EDGE_OPTIONS: EdgeOption[] = [
  {
    id: "default-pvc",
    name: "PVC Edge Banding",
    description: "Standard PVC edge banding",
    price_per_meter: 2.5,
    active: true,
  },
  {
    id: "default-wood",
    name: "Wood Veneer Edge",
    description: "Real wood veneer edge banding",
    price_per_meter: 5.0,
    active: true,
  },
]

export const usePatternsStore = create<PatternsState>((set, get) => ({
  patterns: [],
  edgeOptions: [],
  selectedPattern: null,
  selectedEdgeOption: null,
  isLoading: false,
  error: null,
  databaseAvailable: isSupabaseConfigured(),

  setSelectedPattern: (pattern) => set({ selectedPattern: pattern }),

  setSelectedEdgeOption: (edgeOption) => set({ selectedEdgeOption: edgeOption }),

  loadPatterns: async () => {
    const { databaseAvailable } = get()

    if (!databaseAvailable) {
      set({
        patterns: DEFAULT_PATTERNS,
        selectedPattern: DEFAULT_PATTERNS[0],
        error: null,
      })
      return
    }

    set({ isLoading: true, error: null })

    try {
      const patterns = await getPatterns()
      set({
        patterns: patterns.length > 0 ? patterns : DEFAULT_PATTERNS,
        selectedPattern: patterns.length > 0 ? patterns[0] : DEFAULT_PATTERNS[0],
        isLoading: false,
      })
    } catch (error) {
      console.error("Error loading patterns:", error)
      set({
        patterns: DEFAULT_PATTERNS,
        selectedPattern: DEFAULT_PATTERNS[0],
        error: error instanceof Error ? error.message : "Failed to load patterns",
        isLoading: false,
      })
    }
  },

  loadEdgeOptions: async () => {
    const { databaseAvailable } = get()

    if (!databaseAvailable) {
      set({
        edgeOptions: DEFAULT_EDGE_OPTIONS,
        selectedEdgeOption: DEFAULT_EDGE_OPTIONS[0],
        error: null,
      })
      return
    }

    set({ isLoading: true, error: null })

    try {
      const edgeOptions = await getEdgeOptions()
      set({
        edgeOptions: edgeOptions.length > 0 ? edgeOptions : DEFAULT_EDGE_OPTIONS,
        selectedEdgeOption: edgeOptions.length > 0 ? edgeOptions[0] : DEFAULT_EDGE_OPTIONS[0],
        isLoading: false,
      })
    } catch (error) {
      console.error("Error loading edge options:", error)
      set({
        edgeOptions: DEFAULT_EDGE_OPTIONS,
        selectedEdgeOption: DEFAULT_EDGE_OPTIONS[0],
        error: error instanceof Error ? error.message : "Failed to load edge options",
        isLoading: false,
      })
    }
  },

  initializeStore: async () => {
    const { loadPatterns, loadEdgeOptions } = get()
    await Promise.all([loadPatterns(), loadEdgeOptions()])
  },
}))
