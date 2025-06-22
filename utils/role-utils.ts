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

// Cache for role results to avoid repeated database calls
const roleCache = new Map<string, { roles: string[]; timestamp: number }>()
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

/**
 * Get all user roles at once (cached)
 */
async function getCachedUserRoles(userId: string): Promise<string[]> {
  const cacheKey = userId
  const cached = roleCache.get(cacheKey)

  // Return cached result if still valid
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    console.log(`[getCachedUserRoles] Using cached roles for user ${userId}:`, cached.roles)
    return cached.roles
  }

  try {
    const supabase = getSupabaseClient()

    // Get all role assignments in a single query
    const { data: assignments, error } = await supabase
      .from("role_assignments")
      .select(`
        user_roles!inner(name)
      `)
      .eq("user_id", userId)

    if (error) {
      console.error(`[getCachedUserRoles] Database error:`, error)
      return []
    }

    const roles = assignments?.map((assignment: any) => assignment.user_roles?.name).filter(Boolean) || []

    // Cache the result
    roleCache.set(cacheKey, { roles, timestamp: Date.now() })
    console.log(`[getCachedUserRoles] Cached roles for user ${userId}:`, roles)

    return roles
  } catch (error) {
    console.error(`[getCachedUserRoles] Error:`, error)
    return []
  }
}

/**
 * Check if the current user has a specific role (optimized)
 */
export async function hasRole(roleName: string): Promise<boolean> {
  try {
    console.log(`[hasRole] Checking role: ${roleName}`)

    const supabase = getSupabaseClient()

    // Add timeout to prevent hanging
    const sessionPromise = supabase.auth.getSession()
    const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Session timeout")), 2000))

    const { data, error } = (await Promise.race([sessionPromise, timeoutPromise])) as any

    if (error || !data.session) {
      console.log(`[hasRole] No valid session`)
      return false
    }

    const userId = data.session.user.id

    // Special case for setles.si emails (development) - instant return
    if (data.session.user.email?.includes("setles.si")) {
      console.log(`[hasRole] Granting ${roleName} access for setles.si email`)
      return true
    }

    // Get all user roles at once with timeout
    const userRoles = (await Promise.race([
      getCachedUserRoles(userId),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Role fetch timeout")), 1500)),
    ])) as string[]

    const hasRequestedRole = userRoles.includes(roleName)

    console.log(`[hasRole] User roles:`, userRoles, `Has ${roleName}:`, hasRequestedRole)
    return hasRequestedRole
  } catch (error) {
    console.error(`[hasRole] Error checking role ${roleName}:`, error)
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
 * Get all of the current user's assigned roles (optimized)
 */
export async function getUserRoles(): Promise<UserRole[]> {
  try {
    const supabase = getSupabaseClient()
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error || !session) {
      console.log(`[getUserRoles] No session found`)
      return []
    }

    const userId = session.user.id
    const roles: UserRole[] = []

    // Special case for setles.si emails (development)
    if (session.user.email?.includes("setles.si")) {
      roles.push(
        {
          id: "admin-dev",
          name: "admin",
          description: "Administrator (Development)",
          permissions: { all: true },
        },
        {
          id: "operator-dev",
          name: "operator",
          description: "Operator (Development)",
          permissions: { read: true, write: true },
        },
      )
    }

    // Get role assignments from database
    const { data: assignments, error: assignmentError } = await supabase
      .from("role_assignments")
      .select(`
        role_id,
        user_roles!inner(id, name, description, permissions)
      `)
      .eq("user_id", userId)

    if (!assignmentError && assignments) {
      roles.push(
        ...assignments.map((assignment: any) => ({
          id: assignment.user_roles.id,
          name: assignment.user_roles.name,
          description: assignment.user_roles.description || assignment.user_roles.name,
          permissions: assignment.user_roles.permissions || {},
        })),
      )
    }

    console.log(
      `[getUserRoles] Found ${roles.length} roles:`,
      roles.map((r) => r.name),
    )
    return roles
  } catch (error) {
    console.error(`[getUserRoles] Error:`, error)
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

export async function getAllRoles(): Promise<UserRole[]> {
  try {
    const supabase = getSupabaseClient()

    const { data: roles, error } = await supabase
      .from("user_roles")
      .select("id, name, description, permissions")
      .order("name")

    if (error) {
      console.error("Error fetching all roles:", error)
      return []
    }

    return roles || []
  } catch (error) {
    console.error("Error getting all roles:", error)
    return []
  }
}

export async function addRoleToUser(userId: string, roleName: string, notes?: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    // Check if the current user is an admin
    const isAdmin = await hasRole("admin")

    if (!isAdmin) {
      throw new Error("Only administrators can assign roles")
    }

    // Get the current user's ID for the audit log
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const currentUserId = session?.user?.id

    if (!currentUserId) {
      throw new Error("User not authenticated")
    }

    // Get the role ID
    const { data: role, error: roleError } = await supabase
      .from("user_roles")
      .select("id")
      .eq("name", roleName)
      .single()

    if (roleError || !role) {
      throw new Error(`Role '${roleName}' not found`)
    }

    // Check if assignment already exists
    const { data: existing } = await supabase
      .from("role_assignments")
      .select("id")
      .eq("user_id", userId)
      .eq("role_id", role.id)
      .single()

    if (existing) {
      return true // Already assigned
    }

    // Create the assignment
    const { error: assignError } = await supabase.from("role_assignments").insert({
      user_id: userId,
      role_id: role.id,
      assigned_by: currentUserId,
      notes: notes,
    })

    if (assignError) {
      throw assignError
    }

    return true
  } catch (error) {
    console.error("Error adding role to user:", error)
    return false
  }
}

export async function removeRoleFromUser(userId: string, roleName: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    // Check if the current user is an admin
    const isAdmin = await hasRole("admin")

    if (!isAdmin) {
      throw new Error("Only administrators can remove roles")
    }

    // Get the role ID
    const { data: role, error: roleError } = await supabase
      .from("user_roles")
      .select("id")
      .eq("name", roleName)
      .single()

    if (roleError || !role) {
      throw new Error(`Role '${roleName}' not found`)
    }

    // Remove the assignment
    const { error: removeError } = await supabase
      .from("role_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("role_id", role.id)

    if (removeError) {
      throw removeError
    }

    return true
  } catch (error) {
    console.error("Error removing role from user:", error)
    return false
  }
}

export async function getUsersWithRoles(): Promise<
  {
    id: string
    email?: string
    full_name?: string
    roles: { name: string; id: string }[]
  }[]
> {
  try {
    const supabase = getSupabaseClient()

    // Check if the user is an admin
    const isAdmin = await hasRole("admin")

    if (!isAdmin) {
      throw new Error("Only administrators can view user roles")
    }

    // Get all profiles
    const { data: profiles, error: profileError } = await supabase.from("profiles").select(`id, full_name`)

    if (profileError || !profiles) {
      throw profileError || new Error("Failed to fetch profiles")
    }

    // Get all roles first
    const { data: roles, error: rolesError } = await supabase.from("user_roles").select("id, name")

    if (rolesError) {
      console.error("Error fetching roles:", rolesError)
      throw rolesError
    }

    // Create a map of role IDs to role names
    const roleMap = (roles || []).reduce(
      (map, role) => {
        map[role.id] = { id: role.id, name: role.name }
        return map
      },
      {} as Record<string, { id: string; name: string }>,
    )

    // Initialize user roles map
    const userRolesMap = new Map<string, { id: string; name: string }[]>()
    for (const profile of profiles) {
      userRolesMap.set(profile.id, [])
    }

    // Get all role assignments
    const { data: assignments, error: assignmentsError } = await supabase
      .from("role_assignments")
      .select(`user_id, role_id`)

    if (!assignmentsError && assignments) {
      for (const assignment of assignments) {
        const userRoles = userRolesMap.get(assignment.user_id) || []
        if (roleMap[assignment.role_id]) {
          userRoles.push(roleMap[assignment.role_id])
          userRolesMap.set(assignment.user_id, userRoles)
        }
      }
    }

    // Format the results
    return profiles.map((profile) => ({
      id: profile.id,
      full_name: profile.full_name,
      roles: userRolesMap.get(profile.id) || [],
    }))
  } catch (error) {
    console.error("Error getting users with roles:", error)
    return []
  }
}

export async function hasPermission(permission: string): Promise<boolean> {
  try {
    const roles = await getUserRoles()

    // Check if any role has the permission
    return roles.some((role) => role.permissions[permission] === true)
  } catch (error) {
    console.error("Error checking permission:", error)
    return false
  }
}

/**
 * Clear role cache (call when roles change)
 */
export function clearRoleCache(userId?: string) {
  if (userId) {
    roleCache.delete(userId)
    console.log(`[clearRoleCache] Cleared cache for user ${userId}`)
  } else {
    roleCache.clear()
    console.log(`[clearRoleCache] Cleared all role cache`)
  }
}
