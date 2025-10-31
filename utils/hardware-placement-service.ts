import { getSupabaseClient } from "@/utils/supabase-client"

export interface HardwarePlacement {
  id: string
  furniture_id: string
  hardware_component_id: string
  position_x: number
  position_y: number
  position_z: number
  rotation_x: number
  rotation_y: number
  rotation_z: number
  scale_factor: number
  attached_to: string
  attachment_point?: string
  quantity: number
  created_at: string
  updated_at: string
  created_by: string
}

export interface CreateHardwarePlacementData {
  furniture_id: string
  hardware_component_id: string
  position_x: number
  position_y: number
  position_z: number
  rotation_x?: number
  rotation_y?: number
  rotation_z?: number
  scale_factor?: number
  attached_to: string
  attachment_point?: string
  quantity?: number
}

/**
 * Get all hardware placements for a furniture piece
 */
export async function getFurnitureHardwarePlacements(furnitureId: string): Promise<HardwarePlacement[]> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("hardware_placements")
      .select(`
        *,
        hardware_components (
          id,
          name,
          type,
          model_3d_url,
          default_scale,
          bounding_box
        )
      `)
      .eq("furniture_id", furnitureId)
      .order("created_at", { ascending: false })

    if (error) {
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error fetching furniture hardware placements:", error)
    return []
  }
}

/**
 * Create a new hardware placement
 */
export async function createHardwarePlacement(
  placement: CreateHardwarePlacementData,
): Promise<HardwarePlacement | null> {
  try {
    const supabase = getSupabaseClient()

    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session) {
      throw new Error("User not authenticated")
    }

    const { data, error } = await supabase
      .from("hardware_placements")
      .insert([
        {
          ...placement,
          rotation_x: placement.rotation_x || 0,
          rotation_y: placement.rotation_y || 0,
          rotation_z: placement.rotation_z || 0,
          scale_factor: placement.scale_factor || 1.0,
          quantity: placement.quantity || 1,
          created_by: session.user.id,
        },
      ])
      .select()
      .single()

    if (error) {
      throw error
    }

    return data as HardwarePlacement
  } catch (error) {
    console.error("Error creating hardware placement:", error)
    throw error
  }
}

/**
 * Update hardware placement position
 */
export async function updateHardwarePlacementPosition(
  id: string,
  position: { x: number; y: number; z: number },
): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("hardware_placements")
      .update({
        position_x: position.x,
        position_y: position.y,
        position_z: position.z,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error("Error updating hardware placement position:", error)
    return false
  }
}

/**
 * Update hardware placement rotation
 */
export async function updateHardwarePlacementRotation(
  id: string,
  rotation: { x: number; y: number; z: number },
): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("hardware_placements")
      .update({
        rotation_x: rotation.x,
        rotation_y: rotation.y,
        rotation_z: rotation.z,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error("Error updating hardware placement rotation:", error)
    return false
  }
}

/**
 * Delete hardware placement
 */
export async function deleteHardwarePlacement(id: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    const { error } = await supabase.from("hardware_placements").delete().eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error("Error deleting hardware placement:", error)
    return false
  }
}

/**
 * Get hardware placement statistics for a furniture piece
 */
export async function getHardwarePlacementStats(furnitureId: string) {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("hardware_placements")
      .select(`
        hardware_component_id,
        quantity,
        hardware_components (
          name,
          type,
          price
        )
      `)
      .eq("furniture_id", furnitureId)

    if (error) {
      throw error
    }

    // Calculate totals
    const stats = {
      totalComponents: data?.length || 0,
      totalQuantity: data?.reduce((sum: number, item: any) => sum + item.quantity, 0) || 0,
      totalCost:
        data?.reduce((sum: number, item: any) => {
          const price = item.hardware_components?.price || 0
          return sum + price * item.quantity
        }, 0) || 0,
      componentsByType: {} as Record<string, number>,
    }

    // Group by type
    data?.forEach((item: any) => {
      const type = item.hardware_components?.type || "unknown"
      stats.componentsByType[type] = (stats.componentsByType[type] || 0) + item.quantity
    })

    return stats
  } catch (error) {
    console.error("Error getting hardware placement stats:", error)
    return {
      totalComponents: 0,
      totalQuantity: 0,
      totalCost: 0,
      componentsByType: {},
    }
  }
}
