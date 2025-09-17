import { supabase } from "./supabase-client"

export interface UserRole {
  id: string
  user_id: string
  role: "admin" | "operator" | "user"
  active: boolean
  created_at: string
  updated_at: string
}

export async function getCurrentUserRole(): Promise<string | null> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return null
    }

    const { data, error } = await supabase.rpc("get_user_role", {
      check_user_id: user.id,
    })

    if (error) {
      console.error("Error getting user role:", error)
      return null
    }

    return data || "user"
  } catch (error) {
    console.error("Error in getCurrentUserRole:", error)
    return null
  }
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return false
    }

    const { data, error } = await supabase.rpc("is_admin", {
      check_user_id: user.id,
    })

    if (error) {
      console.error("Error checking admin status:", error)
      return false
    }

    return data === true
  } catch (error) {
    console.error("Error in isCurrentUserAdmin:", error)
    return false
  }
}

export async function hasRole(role: "admin" | "operator" | "user"): Promise<boolean> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return false
    }

    const { data, error } = await supabase.rpc("user_has_role", {
      check_user_id: user.id,
      role_name: role,
    })

    if (error) {
      console.error("Error checking user role:", error)
      return false
    }

    return data === true
  } catch (error) {
    console.error("Error in hasRole:", error)
    return false
  }
}

export async function getUserRoles(userId?: string): Promise<UserRole[]> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user && !userId) {
      return []
    }

    const targetUserId = userId || user!.id

    const { data, error } = await supabase
      .from("user_roles")
      .select("*")
      .eq("user_id", targetUserId)
      .eq("active", true)
      .order("role")

    if (error) {
      console.error("Error getting user roles:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getUserRoles:", error)
    return []
  }
}
