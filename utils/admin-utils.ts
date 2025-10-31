import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole, getCurrentUserRoles, clearCurrentUserRoleCache } from "@/utils/role-utils"
import { clearRoleCache } from "@/utils/cache-utils"

export interface AdminStatus {
  isAdmin: boolean
  roles: string[]
  permissions: string[]
  userId?: string
}

/**
 * Check if current user is admin
 */
export async function isAdmin(): Promise<boolean> {
  try {
    return await hasRole("admin")
  } catch (error) {
    console.error("AdminUtils: Error checking admin status:", error)
    return false
  }
}

/**
 * Check admin access with detailed information
 */
export async function checkAdminAccess(): Promise<AdminStatus> {
  try {
    const supabase = getSupabaseClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return {
        isAdmin: false,
        roles: [],
        permissions: [],
      }
    }

    const roles = await getCurrentUserRoles()
    const adminStatus = roles.includes("admin")

    return {
      isAdmin: adminStatus,
      roles,
      permissions: adminStatus ? ["all"] : [],
      userId: user.id,
    }
  } catch (error) {
    console.error("AdminUtils: Error checking admin access:", error)
    return {
      isAdmin: false,
      roles: [],
      permissions: [],
    }
  }
}

/**
 * Require admin access (throws error if not admin)
 */
export async function requireAdminAccess(): Promise<void> {
  const adminStatus = await checkAdminAccess()
  if (!adminStatus.isAdmin) {
    throw new Error("Admin access required")
  }
}

/**
 * Get admin status for current user
 */
export async function getAdminStatus(): Promise<AdminStatus> {
  return await checkAdminAccess()
}

/**
 * Add role to user (admin only)
 */
export async function addRoleToUser(userId: string, roleName: string): Promise<boolean> {
  try {
    await requireAdminAccess()

    const supabase = getSupabaseClient()

    // Get role ID
    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("id")
      .eq("name", roleName)
      .single()

    if (roleError || !roleData) {
      throw new Error(`Role "${roleName}" not found`)
    }

    // Get current user for assignment tracking
    const {
      data: { user },
    } = await supabase.auth.getUser()

    // Add role assignment
    const { error: assignError } = await supabase.from("role_assignments").insert({
      user_id: userId,
      role_id: roleData.id,
      assigned_by: user?.id,
      assigned_at: new Date().toISOString(),
    })

    if (assignError) {
      console.error("AdminUtils: Error adding role to user:", assignError)
      throw new Error(`Failed to add role: ${assignError.message}`)
    }

    // Clear cache for the user
    clearCurrentUserRoleCache()

    console.log(`AdminUtils: Added role "${roleName}" to user ${userId}`)
    return true
  } catch (error) {
    console.error("AdminUtils: Error in addRoleToUser:", error)
    throw error
  }
}

/**
 * Remove role from user (admin only)
 */
export async function removeRoleFromUser(userId: string, roleName: string): Promise<boolean> {
  try {
    await requireAdminAccess()

    const supabase = getSupabaseClient()

    // Get role ID
    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("id")
      .eq("name", roleName)
      .single()

    if (roleError || !roleData) {
      throw new Error(`Role "${roleName}" not found`)
    }

    // Remove role assignment
    const { error: removeError } = await supabase
      .from("role_assignments")
      .delete()
      .eq("user_id", userId)
      .eq("role_id", roleData.id)

    if (removeError) {
      console.error("AdminUtils: Error removing role from user:", removeError)
      throw new Error(`Failed to remove role: ${removeError.message}`)
    }

    // Clear cache for the user
    clearCurrentUserRoleCache()

    console.log(`AdminUtils: Removed role "${roleName}" from user ${userId}`)
    return true
  } catch (error) {
    console.error("AdminUtils: Error in removeRoleFromUser:", error)
    throw error
  }
}

/**
 * Set admin role for user (super admin only)
 */
export async function setAdminRole(userId: string, isAdmin: boolean): Promise<boolean> {
  try {
    if (isAdmin) {
      return await addRoleToUser(userId, "admin")
    } else {
      return await removeRoleFromUser(userId, "admin")
    }
  } catch (error) {
    console.error("AdminUtils: Error in setAdminRole:", error)
    throw error
  }
}

/**
 * Get all users with their roles (admin only)
 */
export async function getAllUsersWithRoles(): Promise<
  Array<{
    id: string
    email: string
    roles: string[]
    created_at: string
    last_sign_in_at?: string
  }>
> {
  try {
    await requireAdminAccess()

    const supabase = getSupabaseClient()

    // Get all users from auth.users (requires service role)
    const { data: users, error: usersError } = await supabase.auth.admin.listUsers()

    if (usersError) {
      console.error("AdminUtils: Error fetching users:", usersError)
      throw new Error(`Failed to fetch users: ${usersError.message}`)
    }

    // Get role assignments for all users
    const { data: assignments, error: assignmentsError } = await supabase.from("role_assignments").select(`
        user_id,
        user_roles(name)
      `)

    if (assignmentsError) {
      console.error("AdminUtils: Error fetching role assignments:", assignmentsError)
      throw new Error(`Failed to fetch role assignments: ${assignmentsError.message}`)
    }

    // Combine user data with roles
    const usersWithRoles = users.users.map((user: any) => {
      const userAssignments = assignments?.filter((a: any) => a.user_id === user.id) || []
      const roles = userAssignments.map((a: any) => a.user_roles.name)

      return {
        id: user.id,
        email: user.email || "",
        roles,
        created_at: user.created_at,
        last_sign_in_at: user.last_sign_in_at,
      }
    })

    return usersWithRoles
  } catch (error) {
    console.error("AdminUtils: Error in getAllUsersWithRoles:", error)
    throw error
  }
}

/**
 * Clear all role caches (admin only)
 */
export async function clearAllRoleCaches(): Promise<void> {
  try {
    await requireAdminAccess()
    clearRoleCache()
    console.log("AdminUtils: Cleared all role caches")
  } catch (error) {
    console.error("AdminUtils: Error clearing role caches:", error)
    throw error
  }
}
