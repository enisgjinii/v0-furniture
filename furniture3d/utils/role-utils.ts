import { supabase } from "./supabase-client"

export interface UserRole {
  id: string
  user_id: string
  role: "admin" | "operator" | "user"
  active: boolean
  created_at: string
  updated_at: string
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, defaultValue: T): Promise<T> {
  const timeoutPromise = new Promise<T>((resolve) => {
    setTimeout(() => {
      console.log(`[v0] Operation timed out after ${timeoutMs}ms, using default value`)
      resolve(defaultValue)
    }, timeoutMs)
  })

  return Promise.race([promise, timeoutPromise])
}

export async function getCurrentUserRole(): Promise<string | null> {
  try {
    const userResult = await withTimeout(supabase.auth.getUser(), 2000, { data: { user: null } })

    if (!userResult.data.user) {
      return null
    }

    const rpcResult = await withTimeout(
      supabase.rpc("get_user_role", {
        check_user_id: userResult.data.user.id,
      }),
      2000,
      { data: null, error: { message: "Timeout" } as any },
    )

    if (rpcResult.error) {
      console.error("Error getting user role:", rpcResult.error)
      return null
    }

    return rpcResult.data || "user"
  } catch (error) {
    console.error("Error in getCurrentUserRole:", error)
    return null
  }
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  try {
    const userResult = await withTimeout(supabase.auth.getUser(), 2000, { data: { user: null } })

    if (!userResult.data.user) {
      return false
    }

    const rpcResult = await withTimeout(
      supabase.rpc("is_admin", {
        check_user_id: userResult.data.user.id,
      }),
      2000,
      { data: false, error: null },
    )

    if (rpcResult.error) {
      console.error("Error checking admin status:", rpcResult.error)
      return false
    }

    return rpcResult.data === true
  } catch (error) {
    console.error("Error in isCurrentUserAdmin:", error)
    return false
  }
}

export async function hasRole(role: "admin" | "operator" | "user"): Promise<boolean> {
  try {
    const userResult = await withTimeout(supabase.auth.getUser(), 2000, { data: { user: null } })

    if (!userResult.data.user) {
      return false
    }

    const rpcResult = await withTimeout(
      supabase.rpc("user_has_role", {
        check_user_id: userResult.data.user.id,
        role_name: role,
      }),
      2000,
      { data: false, error: null },
    )

    if (rpcResult.error) {
      console.error("Error checking user role:", rpcResult.error)
      return false
    }

    return rpcResult.data === true
  } catch (error) {
    console.error("Error in hasRole:", error)
    return false
  }
}

export async function getUserRoles(userId?: string): Promise<UserRole[]> {
  try {
    const userResult = await withTimeout(supabase.auth.getUser(), 2000, { data: { user: null } })

    if (!userResult.data.user && !userId) {
      return []
    }

    const targetUserId = userId || userResult.data.user!.id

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
