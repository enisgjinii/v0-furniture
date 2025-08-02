import { getSupabaseClient } from "@/utils/supabase-client"
import { cacheUserRoles, getCachedUserRoles, clearUserRolesCache } from "@/utils/cache-utils"

export interface UserRole {
  id: string
  name: string
  description?: string
  permissions?: string[]
}

export interface RoleAssignment {
  id: string
  user_id: string
  role_id: string
  assigned_at: string
  assigned_by?: string
  notes?: string
}

/**
 * Get current user's roles from database
 */
async function fetchUserRoles(userId: string): Promise<string[]> {
  try {
    console.log("RoleUtils: Fetching roles for user:", userId)

    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("role_assignments")
      .select(`
        role_id,
        user_roles!inner(
          name
        )
      `)
      .eq("user_id", userId)

    if (error) {
      console.error("RoleUtils: Error fetching user roles:", error)
      throw new Error(`Failed to fetch user roles: ${error.message}`)
    }

    const roles = data?.map((assignment) => assignment.user_roles.name) || []
    console.log("RoleUtils: User roles:", roles)

    // Cache the roles
    cacheUserRoles(userId, roles)

    return roles
  } catch (error) {
    console.error("RoleUtils: Error in fetchUserRoles:", error)
    throw error
  }
}

/**
 * Get current user's roles (with caching)
 */
export async function getCurrentUserRoles(): Promise<string[]> {
  try {
    const supabase = getSupabaseClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      console.log("RoleUtils: No authenticated user")
      return []
    }

    // Check cache first
    const cachedRoles = getCachedUserRoles(user.id)
    if (cachedRoles) {
      console.log("RoleUtils: Using cached roles:", cachedRoles)
      return cachedRoles
    }

    // Fetch from database
    return await fetchUserRoles(user.id)
  } catch (error) {
    console.error("RoleUtils: Error getting current user roles:", error)
    return []
  }
}

/**
 * Check if current user has a specific role
 */
export async function hasRole(roleName: string): Promise<boolean> {
  try {
    // Development mode bypass
    if (process.env.NODE_ENV === "development") {
      console.log("RoleUtils: Development mode - granting role access:", roleName)
      return true
    }

    const roles = await getCurrentUserRoles()
    const hasRoleResult = roles.includes(roleName)

    console.log(`RoleUtils: User has role "${roleName}":`, hasRoleResult)
    return hasRoleResult
  } catch (error) {
    console.error(`RoleUtils: Error checking role "${roleName}":`, error)
    return false
  }
}

/**
 * Check if current user has any of the specified roles
 */
export async function hasAnyRole(roleNames: string[]): Promise<boolean> {
  try {
    // Development mode bypass
    if (process.env.NODE_ENV === "development") {
      console.log("RoleUtils: Development mode - granting any role access:", roleNames)
      return true
    }

    const roles = await getCurrentUserRoles()
    const hasAnyRoleResult = roleNames.some((roleName) => roles.includes(roleName))

    console.log(`RoleUtils: User has any role from [${roleNames.join(", ")}]:`, hasAnyRoleResult)
    return hasAnyRoleResult
  } catch (error) {
    console.error(`RoleUtils: Error checking any role from [${roleNames.join(", ")}]:`, error)
    return false
  }
}

/**
 * Check if current user is admin
 */
export async function isAdmin(): Promise<boolean> {
  return await hasRole("admin")
}

/**
 * Check if current user is operator
 */
export async function isOperator(): Promise<boolean> {
  return await hasRole("operator")
}

/**
 * Check if current user is admin or operator
 */
export async function isAdminOrOperator(): Promise<boolean> {
  return await hasAnyRole(["admin", "operator"])
}

/**
 * Require admin role (throws error if not admin)
 */
export async function requireAdmin(): Promise<void> {
  const adminCheck = await isAdmin()
  if (!adminCheck) {
    throw new Error("Admin access required")
  }
}

/**
 * Require operator role (throws error if not operator)
 */
export async function requireOperator(): Promise<void> {
  const operatorCheck = await isOperator()
  if (!operatorCheck) {
    throw new Error("Operator access required")
  }
}

/**
 * Require admin or operator role (throws error if neither)
 */
export async function requireAdminOrOperator(): Promise<void> {
  const accessCheck = await isAdminOrOperator()
  if (!accessCheck) {
    throw new Error("Admin or operator access required")
  }
}

/**
 * Clear role cache for current user
 */
export async function clearCurrentUserRoleCache(): Promise<void> {
  try {
    const supabase = getSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user) {
      clearUserRolesCache(user.id)
      console.log("RoleUtils: Cleared role cache for current user")
    }
  } catch (error) {
    console.error("RoleUtils: Error clearing current user role cache:", error)
  }
}

/**
 * Get all available roles
 */
export async function getAllRoles(): Promise<UserRole[]> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("user_roles").select("*").order("name")

    if (error) {
      console.error("RoleUtils: Error fetching all roles:", error)
      throw new Error(`Failed to fetch roles: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("RoleUtils: Error in getAllRoles:", error)
    throw error
  }
}

/**
 * Get role assignments for a user
 */
export async function getUserRoleAssignments(userId: string): Promise<RoleAssignment[]> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("role_assignments")
      .select(`
        *,
        user_roles(name, description)
      `)
      .eq("user_id", userId)

    if (error) {
      console.error("RoleUtils: Error fetching user role assignments:", error)
      throw new Error(`Failed to fetch user role assignments: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("RoleUtils: Error in getUserRoleAssignments:", error)
    throw error
  }
}
