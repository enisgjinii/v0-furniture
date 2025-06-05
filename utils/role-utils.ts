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

    console.log(`[hasRole] Starting role check for: ${roleName}`)

    // Add timeout with longer duration
    const controller = new AbortController()
    const timeoutId = setTimeout(() => {
      console.log(`[hasRole] Timeout reached for role: ${roleName}`)
      controller.abort()
    }, 10000) // Increased to 10 seconds

    try {
      // First check the user's session
      console.log(`[hasRole] Getting session...`)
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession()

      if (error) {
        console.error(`[hasRole] Session error:`, error)
        clearTimeout(timeoutId)
        return false
      }

      if (!session) {
        console.log(`[hasRole] No session found`)
        clearTimeout(timeoutId)
        return false
      }

      const userId = session.user.id
      console.log(`[hasRole] Checking role '${roleName}' for user:`, userId)

      // Special case for admin role - check app_metadata for backward compatibility
      if (roleName === "admin" && session.user.app_metadata?.is_admin === true) {
        console.log(`[hasRole] Admin access granted via app_metadata`)
        clearTimeout(timeoutId)
        return true
      }

      // TEMPORARY: For development, allow admin access if user email contains 'setles.si'
      if (roleName === "admin" && session.user.email?.includes("setles.si")) {
        console.log(`[hasRole] Admin access granted for setles.si email`)
        clearTimeout(timeoutId)
        return true
      }

      // TEMPORARY: For development, allow operator access if user email contains 'setles.si'
      if (roleName === "operator" && session.user.email?.includes("setles.si")) {
        console.log(`[hasRole] Operator access granted for setles.si email`)
        clearTimeout(timeoutId)
        return true
      }

      // Try to check role assignments in the database
      console.log(`[hasRole] Checking role assignments for user: ${userId}`)

      try {
        // First, get all role assignments for this user
        const { data: assignments, error: assignmentError } = await supabase
          .from("role_assignments")
          .select("role_id")
          .eq("user_id", userId)

        if (assignmentError) {
          console.error(`[hasRole] Error fetching role assignments:`, assignmentError)
          // Don't fail completely, continue with fallback
        } else if (assignments && assignments.length > 0) {
          console.log(`[hasRole] Role assignments found:`, assignments)

          // Get the role IDs
          const roleIds = assignments.map((a) => a.role_id)

          // Now check if any of these roles match the requested role name
          const { data: roles, error: rolesError } = await supabase.from("user_roles").select("name").in("id", roleIds)

          if (rolesError) {
            console.error(`[hasRole] Error fetching roles:`, rolesError)
            // Don't fail completely, continue with fallback
          } else if (roles && roles.length > 0) {
            console.log(`[hasRole] Roles found:`, roles)

            // Check if the requested role is in the list
            const hasRequestedRole = roles.some((role) => role.name === roleName)
            console.log(`[hasRole] User has '${roleName}' role:`, hasRequestedRole)

            clearTimeout(timeoutId)
            return hasRequestedRole
          }
        } else {
          console.log(`[hasRole] No role assignments found for user`)
        }
      } catch (dbError) {
        console.error(`[hasRole] Database error:`, dbError)
        // Continue with fallback logic
      }

      clearTimeout(timeoutId)
      return false
    } catch (timeoutError) {
      clearTimeout(timeoutId)
      if (timeoutError.name === "AbortError") {
        console.log(`[hasRole] Role check timed out for: ${roleName}`)
        return false
      }
      throw timeoutError
    }
  } catch (error) {
    console.error(`[hasRole] Error checking user role:`, error)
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

    console.log(`[getUserRoles] Getting user roles...`)

    // Get the user's session
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error || !session) {
      console.log(`[getUserRoles] No session found`)
      return []
    }

    const userId = session.user.id
    console.log(`[getUserRoles] Getting roles for user: ${userId}`)

    const roles: UserRole[] = []

    // Special case for admin role - check app_metadata for backward compatibility
    if (session.user.app_metadata?.is_admin === true) {
      roles.push({
        id: "admin-legacy",
        name: "admin",
        description: "Administrator (Legacy)",
        permissions: {},
      })
    }

    // TEMPORARY: For development, add admin role if user email contains 'setles.si'
    if (session.user.email?.includes("setles.si")) {
      roles.push({
        id: "admin-dev",
        name: "admin",
        description: "Administrator (Development)",
        permissions: {},
      })
      roles.push({
        id: "operator-dev",
        name: "operator",
        description: "Operator (Development)",
        permissions: {},
      })
    }

    try {
      // Get role assignments from database
      const { data: assignments, error: assignmentError } = await supabase
        .from("role_assignments")
        .select("role_id")
        .eq("user_id", userId)

      if (!assignmentError && assignments && assignments.length > 0) {
        const roleIds = assignments.map((a) => a.role_id)

        // Get the actual role details
        const { data: dbRoles, error: rolesError } = await supabase
          .from("user_roles")
          .select("id, name, description, permissions")
          .in("id", roleIds)

        if (!rolesError && dbRoles) {
          roles.push(
            ...dbRoles.map((role) => ({
              id: role.id,
              name: role.name,
              description: role.description || role.name,
              permissions: role.permissions || {},
            })),
          )
        }
      }
    } catch (dbError) {
      console.error(`[getUserRoles] Database error:`, dbError)
      // Continue with what we have
    }

    console.log(
      `[getUserRoles] Found ${roles.length} roles:`,
      roles.map((r) => r.name),
    )
    return roles
  } catch (error) {
    console.error(`[getUserRoles] Error getting user roles:`, error)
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
