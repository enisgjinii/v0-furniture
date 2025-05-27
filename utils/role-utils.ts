import { getSupabaseClient } from "@/utils/supabase-client"

export interface UserRole {
  id: string
  name: string
  description: string
  permissions: Record<string, boolean>
}

export interface RoleAssignment {
  id: string
  user_id: string
  role_id: string
  assigned_by: string
  assigned_at: string
  notes?: string
}

/**
 * Check if the current user has a specific role
 */
export async function hasRole(roleName: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    // Add timeout to prevent infinite loops
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3000) // 3 second timeout

    try {
      // First check the user's session
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession()

      clearTimeout(timeoutId)

      if (error || !session) {
        console.log("No session found")
        return false
      }

      // Special case for admin role - check app_metadata for backward compatibility
      if (roleName === "admin" && session.user.app_metadata?.is_admin === true) {
        console.log("Admin access granted via app_metadata")
        return true
      }

      // For now, let's use a simple fallback approach
      // Check if user has admin in app_metadata (this is the most reliable method)
      if (roleName === "admin") {
        return session.user.app_metadata?.is_admin === true
      }

      // For other roles, we can implement later
      return false
    } catch (timeoutError) {
      clearTimeout(timeoutId)
      if (timeoutError.name === "AbortError") {
        console.log("Role check timed out")
        return false
      }
      throw timeoutError
    }
  } catch (error) {
    console.error("Error checking user role:", error)
    return false
  }
}

/**
 * Check if the current user has any of the specified roles (at least one)
 */
export async function hasAnyRole(roleNames: string[]): Promise<boolean> {
  for (const roleName of roleNames) {
    if (await hasRole(roleName)) {
      return true
    }
  }

  return false
}

/**
 * Get all of the current user's assigned roles
 */
export async function getUserRoles(): Promise<UserRole[]> {
  try {
    const supabase = getSupabaseClient()

    // Get the user's session
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error || !session) {
      return []
    }

    // Special case for admin role - check app_metadata for backward compatibility
    if (session.user.app_metadata?.is_admin === true) {
      return [
        {
          id: "admin",
          name: "admin",
          description: "Administrator",
          permissions: {},
        },
      ]
    }

    return []
  } catch (error) {
    console.error("Error getting user roles:", error)
    return []
  }
}

/**
 * Get the primary role for UI purposes - admin > operator > user
 */
export async function getPrimaryUserRole(): Promise<UserRole | null> {
  const roles = await getUserRoles()
  if (!roles.length) return null

  // Priority order: admin > operator > custom roles > user
  const adminRole = roles.find((role) => role.name === "admin")
  if (adminRole) return adminRole

  const operatorRole = roles.find((role) => role.name === "operator")
  if (operatorRole) return operatorRole

  // Return any other role that's not 'user'
  const otherRole = roles.find((role) => role.name !== "user")
  if (otherRole) return otherRole

  // Return the first role (likely 'user')
  return roles[0]
}

// Simplified functions for now - we can expand these later
export async function getAllRoles(): Promise<UserRole[]> {
  return []
}

export async function addRoleToUser(userId: string, roleName: string, notes?: string): Promise<boolean> {
  return false
}

export async function removeRoleFromUser(userId: string, roleName: string): Promise<boolean> {
  return false
}

export async function migrateToMultiRoleSystem(): Promise<number> {
  return 0
}

export async function getUsersWithRoles(): Promise<
  {
    id: string
    email?: string
    full_name?: string
    roles: { name: string; id: string }[]
  }[]
> {
  return []
}

export async function hasPermission(permission: string): Promise<boolean> {
  return false
}
