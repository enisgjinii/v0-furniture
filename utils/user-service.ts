import { getSupabaseClient } from "@/utils/supabase-client"

/**
 * Check if the current user has a specific role
 */
export async function hasRole(roleName: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    // Get the user's session
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error || !session) {
      return false
    }

    // Special case for admin role - check app_metadata for backward compatibility
    if (roleName === "admin" && session.user.app_metadata?.is_admin === true) {
      return true
    }

    // TEMPORARY: For development, allow admin access if user email contains 'setles.si'
    if (roleName === "admin" && session.user.email?.includes("setles.si")) {
      return true
    }

    // TEMPORARY: For development, allow operator access if user email contains 'setles.si'
    if (roleName === "operator" && session.user.email?.includes("setles.si")) {
      return true
    }

    return false
  } catch (error) {
    console.error("Error checking user role:", error)
    return false
  }
}
