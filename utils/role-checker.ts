import { getSupabaseClient } from "./supabase-client"

/**
 * Check if the current user has a specific role
 * @param role The role to check for
 * @returns True if the user has the role, false otherwise
 */
export async function hasRole(role: string): Promise<boolean> {
  try {
    // Set a timeout to prevent hanging
    const timeoutPromise = new Promise<boolean>((_, reject) => {
      setTimeout(() => {
        reject(new Error("Role check timed out after 10 seconds"))
      }, 10000)
    })

    const checkRolePromise = async (): Promise<boolean> => {
      const supabase = getSupabaseClient()

      // Get the current user session
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) return false

      // For development: setles.si users automatically get admin/operator access
      if (session.user.email?.includes("@setles.si")) {
        console.log("Development user detected, granting access")
        return true
      }

      // Check app_metadata first (legacy method)
      if (session.user.app_metadata?.is_admin && role === "admin") {
        return true
      }

      // Check role_assignments table
      const { data: roleAssignments, error } = await supabase
        .from("role_assignments")
        .select("*")
        .eq("user_id", session.user.id)
        .eq("role_id", role)

      if (error) {
        console.error("Error checking role assignments:", error)
        return false
      }

      return roleAssignments && roleAssignments.length > 0
    }

    // Race the role check against the timeout
    return await Promise.race([checkRolePromise(), timeoutPromise])
  } catch (error) {
    console.error(`Error checking role ${role}:`, error)

    // Fallback for development
    try {
      const supabase = getSupabaseClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (session?.user.email?.includes("@setles.si")) {
        console.log("Role check failed but development user detected, granting access")
        return true
      }
    } catch (e) {
      console.error("Fallback check failed:", e)
    }

    return false
  }
}
