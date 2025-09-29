import { getSupabaseClient } from "./supabase-client"

const supabase = getSupabaseClient()

let roleCache: { [userId: string]: { roles: string[]; timestamp: number } } = {}
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

let inFlightRequests: { [userId: string]: Promise<string[]> } = {}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, defaultValue: T): Promise<T> {
  const timeoutPromise = new Promise<T>((resolve) => {
    setTimeout(() => {
      resolve(defaultValue)
    }, timeoutMs)
  })

  return Promise.race([promise, timeoutPromise])
}

export async function getCurrentUserRoles(): Promise<string[]> {
  try {
    const userResult = await withTimeout(supabase.auth.getUser(), 2000, { data: { user: null }, error: null })

    if (userResult.error || !userResult.data.user) {
      return []
    }

    const userId = userResult.data.user.id

    const cached = roleCache[userId]
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.roles
    }

    if (inFlightRequests[userId]) {
      return await withTimeout(inFlightRequests[userId], 3000, [])
    }

    const fetchPromise = (async () => {
      try {
        const roleResult = await withTimeout(
          supabase
            .from("role_assignments")
            .select(`
              user_roles!inner (
                name
              )
            `)
            .eq("user_id", userId),
          2000,
          { data: null, error: { message: "Timeout" } as any },
        )

        if (roleResult.error) {
          console.error("[v0] Error fetching user roles:", roleResult.error)
          return []
        }

        const roles = roleResult.data?.map((item: any) => item.user_roles?.name).filter(Boolean) || []

        roleCache[userId] = {
          roles,
          timestamp: Date.now(),
        }

        return roles
      } finally {
        delete inFlightRequests[userId]
      }
    })()

    inFlightRequests[userId] = fetchPromise
    return await fetchPromise
  } catch (error) {
    console.error("[v0] Error in getCurrentUserRoles:", error)
    return []
  }
}

export async function hasRole(roleName: string): Promise<boolean> {
  try {
    const roles = await withTimeout(getCurrentUserRoles(), 2000, [])
    return roles.includes(roleName)
  } catch (error) {
    console.error("[v0] Error in hasRole:", error)
    return false
  }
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
  inFlightRequests = {}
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

export async function hasRoleWithFallback(roleName: string, fallbackCheck?: () => boolean): Promise<boolean> {
  try {
    const roles = await withTimeout(getCurrentUserRoles(), 2000, [])
    const hasRole = roles.includes(roleName)

    if (hasRole) {
      return true
    }

    // If no role found but fallback check provided, use it
    if (fallbackCheck) {
      const fallbackResult = fallbackCheck()
      console.log(`[v0] Using fallback check for role ${roleName}:`, fallbackResult)
      return fallbackResult
    }

    return false
  } catch (error) {
    console.error(`[v0] Role check failed for ${roleName}:`, error)

    // If fallback check provided, use it when role check fails
    if (fallbackCheck) {
      const fallbackResult = fallbackCheck()
      console.log(`[v0] Using fallback check due to error for role ${roleName}:`, fallbackResult)
      return fallbackResult
    }

    return false
  }
}
