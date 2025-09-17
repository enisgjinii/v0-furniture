import { getSupabaseClient } from "@/utils/supabase-client"

/**
 * Check if current user has admin role
 */
export async function isAdmin(): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.auth.getSession()
    
    if (error || !data.session) {
      return false
    }
    
    // Check if is_admin is set in app_metadata
    return data.session.user.app_metadata?.is_admin === true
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
    
    // First, verify that the current user is an admin
    const { data, error } = await supabase.auth.getSession()
    if (error || !data.session || data.session.user.app_metadata?.is_admin !== true) {
      console.error("Permission denied: Only admins can set admin roles")
      return false
    }
    
    const { error: rpcError } = await supabase.rpc('set_admin_role', {
      user_id: userId,
      is_admin: isAdmin
    })
    
    if (rpcError) {
      console.error("Error setting admin role:", rpcError)
      return false
    }
    
    return true
  } catch (error) {
    console.error("Error in setAdminRole:", error)
    return false
  }
}

/**
 * Get all users with admin role
 */
export async function getAdminUsers(): Promise<{ id: string, email: string }[]> {
  try {
    const supabase = getSupabaseClient()
    
    // First, verify that the current user is an admin
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
    if (sessionError || !sessionData.session || sessionData.session.user.app_metadata?.is_admin !== true) {
      console.error("Permission denied: Only admins can view all admin users")
      return []
    }
    
    // Query users with admin role
    const { data, error } = await supabase.from('auth.users')
      .select('id, email, raw_app_meta_data')
      .filter('raw_app_meta_data->is_admin', 'eq', 'true')
    
    if (error) {
      console.error("Error fetching admin users:", error)
      return []
    }
    
    return data.map(user => ({
      id: user.id,
      email: user.email
    }))
  } catch (error) {
    console.error("Error in getAdminUsers:", error)
    return []
  }
}
