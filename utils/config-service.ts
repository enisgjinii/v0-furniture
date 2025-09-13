import { getSupabaseClient } from "@/utils/supabase-client"
import type { FurnitureConfig } from "@/types/config-types"

// Mock config for fallback
const mockConfigs: FurnitureConfig[] = [
  {
    id: "default",
    name: "Default Cabinet",
    width: 800,
    height: 600,
    depth: 400,
    material: "oak",
    finish: "natural",
    hasDoors: true,
    hasBackPanel: true,
    shelfCount: 2,
    doorStyle: "flat",
    hingeType: "blum",
    userId: "temp-user-id",
  },
  {
    id: "modern-bookshelf",
    name: "Modern Oak Bookshelf",
    width: 800,
    height: 1800,
    depth: 350,
    material: "oak",
    finish: "natural",
    hasDoors: false,
    hasBackPanel: true,
    shelfCount: 4,
    doorStyle: "flat",
    hingeType: "standard",
    userId: "admin-user-id",
  },
  {
    id: "walnut-cabinet",
    name: "Walnut Storage Cabinet",
    width: 1200,
    height: 900,
    depth: 450,
    material: "walnut",
    finish: "glossy",
    hasDoors: true,
    hasBackPanel: true,
    shelfCount: 2,
    doorStyle: "shaker",
    hingeType: "blum",
    userId: "admin-user-id",
  },
  {
    id: "pine-sideboard",
    name: "Pine Media Sideboard",
    width: 1600,
    height: 600,
    depth: 450,
    material: "pine",
    finish: "matte",
    hasDoors: true,
    hasBackPanel: true,
    shelfCount: 1,
    doorStyle: "flat",
    hingeType: "soft-close",
    userId: "admin-user-id",
  },
]

export async function getConfigurations(userId = "temp-user-id"): Promise<FurnitureConfig[]> {
  try {
    const supabase = getSupabaseClient()

    // Use the correct table name from the existing schema
    const { data, error } = await supabase.from("furniture_configurations").select("*").eq("user_id", userId)

    if (error) {
      console.error("Error fetching configurations:", error)
      return mockConfigs
    }

    // If no data from database, return mock configs
    if (!data || data.length === 0) {
      return mockConfigs
    }

    // Transform database data to FurnitureConfig format
    return data.map(transformDbToConfig)
  } catch (error) {
    console.error("Error fetching configurations:", error)
    return mockConfigs
  }
}

export async function getAllPublicConfigurations(): Promise<FurnitureConfig[]> {
  try {
    const supabase = getSupabaseClient()

    // Fetch public configurations only, avoid non-existent columns
    const { data, error } = await supabase
      .from("furniture_configurations")
      .select("*")
      .contains("configuration", { isPublic: true }) // use JSON filter for public items
      .neq("name", "Default Cabinet")
      .order("updated_at", { ascending: false })

    if (error) {
      console.error("Error fetching public configurations:", error)
      return []
    }

    const rows = data ?? []

    // Treat "activated in admin" as these JSON flags. If none present, exclude.
    const activated = rows.filter((row: any) => {
      const cfg = row?.configuration ?? {}
      const isActive =
        cfg.isActive === true ||
        cfg.activated === true ||
        cfg.active === true ||
        cfg.status === "active" ||
        cfg.status === "published"
      const isPublic = cfg.isPublic === true || cfg.public === true || cfg.visibility === "public"

      return isPublic && isActive
    })

    return activated.map(transformDbToConfig)
  } catch (error) {
    console.error("Error fetching public configurations:", error)
    return []
  }
}

export async function getConfigurationById(id: string): Promise<FurnitureConfig | null> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("furniture_configurations").select("*").eq("id", id).single()

    if (error) {
      console.error("Error fetching configuration:", error)
      return mockConfigs.find((c) => c.id === id) || null
    }

    return transformDbToConfig(data)
  } catch (error) {
    console.error("Error fetching configuration:", error)
    return mockConfigs.find((c) => c.id === id) || null
  }
}

export async function createConfiguration(config: Omit<FurnitureConfig, "id">): Promise<FurnitureConfig | null> {
  try {
    const supabase = getSupabaseClient()

    // Transform config to database format
    const dbConfig = transformConfigToDb(config)

    const { data, error } = await supabase.from("furniture_configurations").insert([dbConfig]).select().single()

    if (error) {
      console.error("Error creating configuration:", error)
      return null
    }

    return transformDbToConfig(data)
  } catch (error) {
    console.error("Error creating configuration:", error)
    return null
  }
}

export async function updateConfiguration(
  id: string,
  config: Partial<FurnitureConfig>,
): Promise<FurnitureConfig | null> {
  try {
    const supabase = getSupabaseClient()

    // Transform config to database format
    const dbConfig = transformConfigToDb(config)

    const { data, error } = await supabase
      .from("furniture_configurations")
      .update(dbConfig)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating configuration:", error)
      return null
    }

    return transformDbToConfig(data)
  } catch (error) {
    console.error("Error updating configuration:", error)
    return null
  }
}

export async function deleteConfiguration(id: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    const { error } = await supabase.from("furniture_configurations").delete().eq("id", id)

    if (error) {
      console.error("Error deleting configuration:", error)
      return false
    }

    return true
  } catch (error) {
    console.error("Error deleting configuration:", error)
    return false
  }
}

/**
 * Save scaling information for a furniture configuration
 */
export async function saveScalingInformation(
  configId: string,
  scalingData: {
    oldDimensions: { width: number; height: number; depth: number }
    newDimensions: { width: number; height: number; depth: number }
    scalingFactors: { width: number; height: number; depth: number }
    connectedElementsAffected: {
      shelves: Array<{ index: number; oldPosition: number; newPosition: number }>
      columns: Array<{ index: number; oldPosition: number; newPosition: number }>
    }
    enabledProportionalScaling: boolean
    referenceDimension: 'width' | 'height' | 'depth'
  }
): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    
    // Get current configuration
    const { data: currentConfig, error: fetchError } = await supabase
      .from("furniture_configurations")
      .select("configuration")
      .eq("id", configId)
      .single()
    
    if (fetchError) {
      console.error("Error fetching current configuration:", fetchError)
      return false
    }
    
    const currentConfiguration = currentConfig.configuration || {}
    
    // Update configuration with scaling information
    const updatedConfiguration = {
      ...currentConfiguration,
      scaling: {
        ...currentConfiguration.scaling,
        enableProportionalScaling: scalingData.enabledProportionalScaling,
        referenceDimension: scalingData.referenceDimension,
        scalingFactors: scalingData.scalingFactors,
        connectedElementsScaled: true,
        lastScalingOperation: {
          timestamp: new Date().toISOString(),
          oldDimensions: scalingData.oldDimensions,
          newDimensions: scalingData.newDimensions,
          connectedElementsAffected: scalingData.connectedElementsAffected
        },
        scalingHistory: [
          ...(currentConfiguration.scaling?.scalingHistory || []),
          {
            timestamp: new Date().toISOString(),
            operation: 'dimension_change',
            oldDimensions: scalingData.oldDimensions,
            newDimensions: scalingData.newDimensions,
            scalingFactors: scalingData.scalingFactors,
            affectedElements: Object.keys(scalingData.connectedElementsAffected).filter(
              key => scalingData.connectedElementsAffected[key as keyof typeof scalingData.connectedElementsAffected].length > 0
            )
          }
        ].slice(-10) // Keep only last 10 scaling operations
      }
    }
    
    // Update the configuration in database
    const { error: updateError } = await supabase
      .from("furniture_configurations")
      .update({
        configuration: updatedConfiguration,
        updated_at: new Date().toISOString()
      })
      .eq("id", configId)
    
    if (updateError) {
      console.error("Error updating configuration with scaling data:", updateError)
      return false
    }
    
    return true
  } catch (error) {
    console.error("Error saving scaling information:", error)
    return false
  }
}

/**
 * Get scaling history for a configuration
 */
export async function getScalingHistory(configId: string): Promise<any[]> {
  try {
    const supabase = getSupabaseClient()
    
    const { data, error } = await supabase
      .from("furniture_configurations")
      .select("configuration")
      .eq("id", configId)
      .single()
    
    if (error) {
      console.error("Error fetching scaling history:", error)
      return []
    }
    
    return data?.configuration?.scaling?.scalingHistory || []
  } catch (error) {
    console.error("Error getting scaling history:", error)
    return []
  }
}

/**
 * Update dimensions with automatic scaling information save
 */
export async function updateConfigurationDimensions(
  configId: string,
  oldDimensions: { width: number; height: number; depth: number },
  newDimensions: { width: number; height: number; depth: number },
  scalingOptions?: {
    enableProportionalScaling?: boolean
    referenceDimension?: 'width' | 'height' | 'depth'
    connectedElementsAffected?: {
      shelves: Array<{ index: number; oldPosition: number; newPosition: number }>
      columns: Array<{ index: number; oldPosition: number; newPosition: number }>
    }
  }
): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    
    // Calculate scaling factors
    const scalingFactors = {
      width: newDimensions.width / oldDimensions.width,
      height: newDimensions.height / oldDimensions.height,
      depth: newDimensions.depth / oldDimensions.depth
    }
    
    // Update dimensions in database
    const { error: dimensionError } = await supabase
      .from("furniture_configurations")
      .update({
        dimensions: newDimensions,
        updated_at: new Date().toISOString()
      })
      .eq("id", configId)
    
    if (dimensionError) {
      console.error("Error updating dimensions:", dimensionError)
      return false
    }
    
    // Save scaling information if options provided
    if (scalingOptions) {
      await saveScalingInformation(configId, {
        oldDimensions,
        newDimensions,
        scalingFactors,
        connectedElementsAffected: scalingOptions.connectedElementsAffected || { shelves: [], columns: [] },
        enabledProportionalScaling: scalingOptions.enableProportionalScaling || false,
        referenceDimension: scalingOptions.referenceDimension || 'width'
      })
    }
    
    return true
  } catch (error) {
    console.error("Error updating configuration dimensions:", error)
    return false
  }
}

export async function publishConfiguration(id: string, isPublic = true): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    // Update the configuration field to mark as public
    const { error } = await supabase
      .from("furniture_configurations")
      .update({
        configuration: { isPublic },
      })
      .eq("id", id)

    if (error) {
      console.error("Error publishing configuration:", error)
      return false
    }

    return true
  } catch (error) {
    console.error("Error publishing configuration:", error)
    return false
  }
}

// Helper function to transform database record to FurnitureConfig
function transformDbToConfig(dbRecord: any): FurnitureConfig {
  const dimensions = dbRecord.dimensions || {}
  const materials = dbRecord.materials || {}
  const config = dbRecord.configuration || {}
  const modelConfig = dbRecord.model_config || {}

  return {
    id: dbRecord.id,
    name: dbRecord.name || "Untitled Furniture",
    width: dimensions.width || modelConfig.width || 800,
    height: dimensions.height || modelConfig.height || 600,
    depth: dimensions.depth || modelConfig.depth || 400,
    material: materials.type || materials.material || "oak",
    finish: materials.finish || "natural",
    hasDoors: config.hasDoors || modelConfig.hasDoors || false,
    hasBackPanel: config.hasBackPanel || modelConfig.hasBackPanel || true,
    shelfCount: config.shelfCount || modelConfig.shelfCount || 0,
    doorStyle: config.doorStyle || "flat",
    hingeType: config.hingeType || "standard",
    userId: dbRecord.user_id || "unknown",
  }
}

// Helper function to transform FurnitureConfig to database format
function transformConfigToDb(config: Partial<FurnitureConfig>): any {
  return {
    name: config.name,
    user_id: config.userId,
    furniture_type: "closet", // Default type
    dimensions: {
      width: config.width,
      height: config.height,
      depth: config.depth,
    },
    materials: {
      type: config.material,
      finish: config.finish,
    },
    configuration: {
      hasDoors: config.hasDoors,
      hasBackPanel: config.hasBackPanel,
      shelfCount: config.shelfCount,
      doorStyle: config.doorStyle,
      hingeType: config.hingeType,
      // Enhanced scaling configuration
      scaling: {
        enableProportionalScaling: true,
        referenceDimension: 'width',
        scalingFactors: {
          width: 1.0,
          height: 1.0,
          depth: 1.0
        },
        connectedElementsScaled: true,
        lastScalingOperation: {
          timestamp: new Date().toISOString(),
          oldDimensions: null,
          newDimensions: {
            width: config.width,
            height: config.height,
            depth: config.depth
          }
        }
      }
    },
    model_config: {
      width: config.width,
      height: config.height,
      depth: config.depth,
      hasDoors: config.hasDoors,
      hasBackPanel: config.hasBackPanel,
      shelfCount: config.shelfCount,
      // 3D Model scaling metadata
      scaling: {
        appliedAt: new Date().toISOString(),
        originalDimensions: {
          width: config.width,
          height: config.height,
          depth: config.depth
        },
        currentScaleFactor: 1.0,
        maintainAspectRatio: true
      }
    },
  }
}
