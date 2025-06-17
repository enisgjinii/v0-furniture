import { getSupabaseClient } from "@/utils/supabase-client"

/**
 * Check if current user has admin role
 */
export async function isAdmin(): Promise<boolean> {
  try {
    // Use the role-utils hasRole function for consistency
    const { hasRole } = await import("@/utils/role-utils")
    return await hasRole("admin")
  } catch (error) {
    console.error("Error checking admin status:", error)
    return false
  }
}

/**
 * Set admin role for a user (can only be called by existing admins)
 */
export async function setAdminRole(userId: string, isAdmin: boolean): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    // Get admin role ID
    const { data: adminRole, error: roleError } = await supabase
      .from("user_roles")
      .select("id")
      .eq("name", "admin")
      .single()

    if (roleError || !adminRole) {
      throw new Error("Admin role not found")
    }

    if (isAdmin) {
      // Add admin role assignment
      const { error: insertError } = await supabase
        .from("role_assignments")
        .insert({
          user_id: userId,
          role_id: adminRole.id,
          notes: "Admin role granted via admin panel",
        })
        .select()

      // Ignore duplicate key errors (user already has admin role)
      if (insertError && !insertError.message.includes("duplicate key")) {
        throw insertError
      }
    } else {
      // Remove admin role assignment
      const { error: deleteError } = await supabase
        .from("role_assignments")
        .delete()
        .eq("user_id", userId)
        .eq("role_id", adminRole.id)

      if (deleteError) {
        throw deleteError
      }
    }

    // Log the activity (optional - will fail silently if logging fails)
    try {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser()
      if (currentUser) {
        await supabase.from("admin_activity_logs").insert({
          user_id: currentUser.id,
          action_type: isAdmin ? "GRANT_ADMIN" : "REVOKE_ADMIN",
          entity_type: "user",
          entity_id: userId,
          details: {
            target_user_id: userId,
            is_admin: isAdmin,
            timestamp: new Date().toISOString(),
          },
        })
      }
    } catch (logError) {
      console.warn("Failed to log admin action:", logError)
      // Don't throw - logging failure shouldn't prevent the main action
    }

    return true
  } catch (error) {
    console.error("Error in setAdminRole:", error)
    throw error
  }
}

/**
 * Get all users with admin role
 */
export async function getAdminUsers(): Promise<{ id: string; email: string }[]> {
  try {
    const supabase = getSupabaseClient()

    // Query users with admin role from role_assignments
    const { data, error } = await supabase
      .from("role_assignments")
      .select(`
        user_id,
        user_roles!inner(name),
        profiles(full_name)
      `)
      .eq("user_roles.name", "admin")

    if (error) {
      console.error("Error fetching admin users:", error)
      return []
    }

    // We can't get email addresses from the database for security reasons
    // Only return user IDs and names
    return data.map((item) => ({
      id: item.user_id,
      email: "(protected)", // Email is protected for privacy
    }))
  } catch (error) {
    console.error("Error in getAdminUsers:", error)
    return []
  }
}
