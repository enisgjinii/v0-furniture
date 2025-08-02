import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Simple cache to prevent loops
let roleCache: { [userId: string]: { roles: string[]; timestamp: number } } = {}
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes
let isCurrentlyFetching = false

export async function getCurrentUserRoles(): Promise<string[]> {
  if (isCurrentlyFetching) {
    // Wait a bit and try again to avoid concurrent calls
    await new Promise((resolve) => setTimeout(resolve, 100))
    return getCurrentUserRoles()
  }

  try {
    isCurrentlyFetching = true

    // Get current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      console.log("No authenticated user found")
      return []
    }

    const userId = user.id

    // Check cache
    const cached = roleCache[userId]
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.roles
    }

    // Fetch roles from database
    const { data: roleData, error: roleError } = await supabase
      .from("role_assignments")
      .select(`
        user_roles!inner (
          name
        )
      `)
      .eq("user_id", userId)

    if (roleError) {
      console.error("Error fetching user roles:", roleError)
      return []
    }

    const roles = roleData?.map((item: any) => item.user_roles?.name).filter(Boolean) || []

    // Cache the result
    roleCache[userId] = {
      roles,
      timestamp: Date.now(),
    }

    return roles
  } catch (error) {
    console.error("Error in getCurrentUserRoles:", error)
    return []
  } finally {
    isCurrentlyFetching = false
  }
}

export async function hasRole(roleName: string): Promise<boolean> {
  const roles = await getCurrentUserRoles()
  return roles.includes(roleName)
}

export async function hasAnyRole(rolesToCheck: string[]): Promise<boolean> {
  const roles = await getCurrentUserRoles()
  return rolesToCheck.some((role) => roles.includes(role))
}

export async function isAdmin(): Promise<boolean> {
  return await hasRole("admin")
}

export async function isOperator(): Promise<boolean> {
  return await hasRole("operator")
}

export async function checkRoles(rolesToCheck: string[]): Promise<{ [role: string]: boolean }> {
  const userRoles = await getCurrentUserRoles()
  const result: { [role: string]: boolean } = {}

  rolesToCheck.forEach((role) => {
    result[role] = userRoles.includes(role)
  })

  return result
}

export function clearRoleCache(): void {
  roleCache = {}
}

export const clearCurrentUserRoleCache = clearRoleCache

// Admin functions
export async function addRoleToUser(userId: string, roleName: string): Promise<boolean> {
  try {
    // First get the role ID
    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("id")
      .eq("name", roleName)
      .single()

    if (roleError || !roleData) {
      console.error("Role not found:", roleName)
      return false
    }

    // Add role assignment
    const { error: assignError } = await supabase.from("role_assignments").insert({
      user_id: userId,
      role_id: roleData.id,
    })

    if (assignError) {
      console.error("Error assigning role:", assignError)
      return false
    }

    // Clear cache for this user
    delete roleCache[userId]
    return true
  } catch (error) {
    console.error("Error in addRoleToUser:", error)
    return false
  }
}

export async function removeRoleFromUser(userId: string, roleName: string): Promise<boolean> {
  try {
    // First get the role ID
    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("id")
      .eq("name", roleName)
      .single()

    if (roleError || !roleData) {
      console.error("Role not found:", roleName)
      return false
    }

    // Remove role assignment
    const { error: removeError } = await supabase
      .from("role_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("role_id", roleData.id)

    if (removeError) {
      console.error("Error removing role:", removeError)
      return false
    }

    // Clear cache for this user
    delete roleCache[userId]
    return true
  } catch (error) {
    console.error("Error in removeRoleFromUser:", error)
    return false
  }
}

export async function getUsersWithRoles(): Promise<any[]> {
  try {
    const { data, error } = await supabase.from("role_assignments").select(`
        user_id,
        user_roles!inner (
          name
        )
      `)

    if (error) {
      console.error("Error fetching users with roles:", error)
      return []
    }

    // Group by user_id and collect roles
    const userRoleMap: { [userId: string]: string[] } = {}

    data?.forEach((item: any) => {
      const userId = item.user_id
      const roleName = item.user_roles?.name

      if (!userRoleMap[userId]) {
        userRoleMap[userId] = []
      }

      if (roleName && !userRoleMap[userId].includes(roleName)) {
        userRoleMap[userId].push(roleName)
      }
    })

    // Convert to array format expected by components
    return Object.entries(userRoleMap).map(([userId, roles]) => ({
      id: userId,
      email: `user-${userId.substring(0, 8)}@example.com`, // Placeholder
      roles: roles,
    }))
  } catch (error) {
    console.error("Error in getUsersWithRoles:", error)
    return []
  }
}

export async function hasAllRoles(rolesToCheck: string[]): Promise<boolean> {
  try {
    const userRoles = await getCurrentUserRoles()
    return rolesToCheck.every((role) => userRoles.includes(role))
  } catch (error) {
    console.error("Error checking all roles:", error)
    return false
  }
}

export async function getAllRoles(): Promise<Array<{ id: string; name: string; description?: string }>> {
  try {
    const { data: roles, error } = await supabase.from("user_roles").select("id, name, description").order("name")

    if (error) {
      console.error("Error fetching roles:", error)
      return []
    }

    return roles || []
  } catch (error) {
    console.error("Error in getAllRoles:", error)
    return []
  }
}

export async function hasPermission(permission: string): Promise<boolean> {
  const roles = await getCurrentUserRoles()

  // Admin has all permissions
  if (roles.includes("admin")) {
    return true
  }

  // Define role-based permissions
  const rolePermissions: Record<string, string[]> = {
    operator: ["view_orders", "update_order_status", "view_materials", "manage_inventory"],
    designer: ["create_designs", "view_designs", "edit_designs"],
    customer: ["create_orders", "view_own_orders", "save_configurations"],
  }

  return roles.some((role) => rolePermissions[role]?.includes(permission))
}

export async function isDesigner(): Promise<boolean> {
  return await hasRole("designer")
}

export async function migrateToMultiRoleSystem(): Promise<boolean> {
  try {
    // This function would handle migration from single role to multi-role system
    // Implementation depends on your specific migration needs
    console.log("Multi-role system migration not implemented yet")
    return true
  } catch (error) {
    console.error("Error in migrateToMultiRoleSystem:", error)
    return false
  }
}
