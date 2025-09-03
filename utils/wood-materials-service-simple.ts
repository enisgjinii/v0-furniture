import { MATERIAL_CATEGORIES, REALISTIC_WOOD_MATERIALS } from "@/constants/furniture-constants"

// Types
export interface Dimension {
  width: number
  height: number
  thickness: number
  base_price: number
  price_per_sqm: number
  wait_time_days: number
}

export interface WoodMaterialImage {
  url: string
  alt: string
}

export interface WoodMaterial {
  id: string
  material_id: string
  name: string
  description?: string
  material_type: string
  texture_url?: string
  thumbnail_url?: string
  base_price: number
  price_per_sqm: number
  images: WoodMaterialImage[]
  available_dimensions: Dimension[]
  wait_time_days: number
  active: boolean
  created_at?: string
  updated_at?: string
  created_by?: string
  color?: string // Color for solid color materials or base color for wood
  pattern_type?: string // Pattern type for wood texture generation
  popularity?: number
  subcategory?: string
}

// Convert realistic wood materials and static categories to WoodMaterial format
function convertStaticMaterialsToWoodMaterials(): WoodMaterial[] {
  const materials: WoodMaterial[] = []

  // Add realistic wood materials first (these will be the primary options)
  REALISTIC_WOOD_MATERIALS.forEach((woodMaterial) => {
    const material: WoodMaterial = {
      id: woodMaterial.id,
      material_id: woodMaterial.material_id,
      name: woodMaterial.name,
      description: woodMaterial.description,
      material_type: woodMaterial.material_type,
      texture_url: woodMaterial.texture_url || null,
      thumbnail_url: woodMaterial.thumbnail_url || null,
      base_price: woodMaterial.base_price,
      price_per_sqm: woodMaterial.price_per_sqm,
      images: [],
      available_dimensions: woodMaterial.available_dimensions,
      wait_time_days: woodMaterial.available_dimensions[0]?.wait_time_days || 7,
      active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      created_by: null,
      color: woodMaterial.color,
      pattern_type: woodMaterial.pattern_type,
      popularity: woodMaterial.popularity,
      subcategory: woodMaterial.subcategory,
    }
    materials.push(material)
  })

  // Add color-based materials from MATERIAL_CATEGORIES as fallback/additional options
  MATERIAL_CATEGORIES.forEach((category) => {
    category.options.forEach((option) => {
      const material: WoodMaterial = {
        id: `${category.id}-${option.id}`,
        material_id: `${category.id}-${option.id}`,
        name: option.name,
        description: option.description,
        material_type: category.id,
        texture_url: null,
        thumbnail_url: null,
        base_price: 50,
        price_per_sqm: Math.round(25 * (option.price || 1.0)),
        images: [],
        available_dimensions: [
          {
            width: 2440,
            height: 1220,
            thickness: 18, // Standard thickness for body/front materials
            base_price: 50,
            price_per_sqm: Math.round(25 * (option.price || 1.0)),
            wait_time_days: 5,
          },
          {
            width: 2440,
            height: 1220,
            thickness: 8, // Standard thickness for back panels
            base_price: 40,
            price_per_sqm: Math.round(20 * (option.price || 1.0)),
            wait_time_days: 3,
          }
        ],
        wait_time_days: 5,
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        created_by: null,
        color: option.color,
        pattern_type: null, // No pattern for solid color materials
        popularity: option.popularity,
        subcategory: option.subcategory,
      }
      materials.push(material)
    })
  })

  return materials
}

// Get all wood materials (static version)
export async function getAllWoodMaterials(includeInactive = false): Promise<WoodMaterial[]> {
  try {
    console.log("🎨 Loading static materials from constants...")
    
    const materials = convertStaticMaterialsToWoodMaterials()
    
    // Filter by active status if requested
    const filteredMaterials = includeInactive ? materials : materials.filter(m => m.active)
    
    console.log(`✅ Loaded ${filteredMaterials.length} static materials`)
    return filteredMaterials
  } catch (error) {
    console.error("❌ Error loading static materials:", error)
    return []
  }
}

// Get a specific wood material by ID
export async function getWoodMaterialById(id: string): Promise<WoodMaterial | null> {
  try {
    const materials = await getAllWoodMaterials(true)
    return materials.find(m => m.id === id) || null
  } catch (error) {
    console.error("❌ Error getting material by ID:", error)
    return null
  }
}

// Get material by material_id
export async function getWoodMaterialByMaterialId(materialId: string): Promise<WoodMaterial | null> {
  try {
    const materials = await getAllWoodMaterials(true)
    return materials.find(m => m.material_id === materialId) || null
  } catch (error) {
    console.error("❌ Error getting material by material_id:", error)
    return null
  }
}

// Get materials by type
export async function getWoodMaterialsByType(materialType: string): Promise<WoodMaterial[]> {
  try {
    const materials = await getAllWoodMaterials()
    return materials.filter(m => m.material_type === materialType)
  } catch (error) {
    console.error("❌ Error getting materials by type:", error)
    return []
  }
}

// Placeholder functions for database operations (not implemented in static version)
export async function createWoodMaterial(): Promise<WoodMaterial | null> {
  console.log("⚠️ createWoodMaterial: Not available in static materials mode")
  return null
}

export async function updateWoodMaterial(): Promise<WoodMaterial | null> {
  console.log("⚠️ updateWoodMaterial: Not available in static materials mode")
  return null
}

export async function toggleWoodMaterialStatus(): Promise<boolean> {
  console.log("⚠️ toggleWoodMaterialStatus: Not available in static materials mode")
  return false
}

export async function deleteWoodMaterial(): Promise<boolean> {
  console.log("⚠️ deleteWoodMaterial: Not available in static materials mode")
  return false
}

export async function uploadWoodMaterialImage(): Promise<string | null> {
  console.log("⚠️ uploadWoodMaterialImage: Not available in static materials mode")
  return null
}

export async function getStorageStatus() {
  return {
    buckets: [],
    hasAccessibleBucket: false,
    recommendedAction: "Static materials mode - no storage operations available",
  }
}

export async function generateUniqueMaterialId(): Promise<string> {
  return `STATIC_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
}
