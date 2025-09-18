import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole } from "@/utils/role-utils"

export type OrderStatus =
  | "pending"
  | "processing"
  | "ready"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "in_progress"
  | "not_started"

export interface Order {
  id: string
  user_id: string
  customer_name: string
  email: string
  phone?: string
  address?: string
  status: OrderStatus
  total: number
  furniture_type: string
  dimensions: Record<string, any>
  materials: Record<string, any>
  features: Record<string, any>
  notes?: string
  configuration_id?: string
  created_at: string
  updated_at: string
  assigned_to?: string
  assignment_date?: string
  estimated_completion_date?: string
  priority?: string
  production_status?: string
  customer_approval?: boolean
}

export interface OrderItem {
  id: string
  order_id: string
  description: string
  price: number
  quantity: number
  created_at?: string
}

export interface TimelineEvent {
  id: string
  order_id: string
  status: string
  details?: string
  created_by?: string
  created_at: string
}

export interface OrderWithDetails {
  id: string
  customer_name: string
  email: string
  phone?: string
  status: string
  total: number
  created_at: string
  updated_at: string
  furniture_type?: string
  dimensions?: Record<string, any>
  materials?: Record<string, any> | string
  description?: string
  address?: string
  notes?: string
  shipping_address?: string
  shipping_city?: string
  shipping_postal_code?: string
  payment_status?: string
  items?: OrderItem[]
  timeline?: TimelineEvent[]
  customer?: {
    name: string
    email: string
    phone?: string
  }
}

/**
 * Get all orders - using server-side API to bypass RLS
 */
export async function getAllOrders(): Promise<OrderWithDetails[]> {
  try {
    console.log("[v0] Fetching all orders from API...")

    const response = await fetch("/api/orders/list", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    console.log("[v0] API response status:", response.status)
    console.log("[v0] API response ok:", response.ok)

    if (!response.ok) {
      const errorData = await response.json()
      console.error("[v0] API error:", errorData)
      throw new Error(`Failed to fetch orders: ${errorData.error}`)
    }

    const result = await response.json()
    console.log("[v0] API result orders count:", result.orders?.length || 0)

    const mappedData = (result.orders || []).map((order: any) => {
      return {
        ...order,
        customer: {
          name: order.customer_name,
          email: order.email,
          phone: order.phone,
        },
      }
    }) as OrderWithDetails[]

    console.log("[v0] Mapped orders:", mappedData.length)
    return mappedData
  } catch (error) {
    console.error("[v0] Error in getAllOrders:", error)
    throw error
  }
}

/**
 * Get orders assigned to the current user (for operators)
 */
export async function getMyAssignedOrders(): Promise<OrderWithDetails[]> {
  try {
    const supabase = getSupabaseClient()

    // Get the current user's ID
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      throw new Error("User not authenticated")
    }

    const userId = session.user.id

    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, customer_name, email, phone, status, total, created_at, updated_at, furniture_type, dimensions, materials, address, notes, assigned_to, priority, production_status",
      )
      .eq("assigned_to", userId)
      .order("created_at", { ascending: false })

    if (error) {
      throw error
    }

    return (data || []).map((order) => {
      return {
        ...order,
        customer: {
          name: order.customer_name,
          email: order.email,
          phone: order.phone,
        },
      }
    }) as OrderWithDetails[]
  } catch (error) {
    console.error("Error fetching assigned orders:", error)
    throw error
  }
}

/**
 * Get order by ID with details
 */
export async function getOrderWithDetails(orderId: string): Promise<OrderWithDetails | null> {
  try {
    console.log("[v0] Fetching order details from API for ID:", orderId)

    const response = await fetch(`/api/orders/${orderId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        // Add authorization header for the [id] route
        Authorization: `Bearer ${await getAuthToken()}`,
      },
    })

    console.log("[v0] Order details API response status:", response.status)
    console.log("[v0] Order details API response ok:", response.ok)

    if (!response.ok) {
      if (response.status === 404) {
        console.log("[v0] Order not found")
        return null
      }
      const errorData = await response.json()
      console.error("[v0] Order details API error:", errorData)
      throw new Error(`Failed to fetch order details: ${errorData.error}`)
    }

    const result = await response.json()
    console.log("[v0] Order details fetched successfully")

    return result.order as OrderWithDetails
  } catch (error) {
    console.error(`[v0] Error in getOrderWithDetails for ID ${orderId}:`, error)
    throw error
  }
}

/**
 * Get order processing records for an order
 */
export async function getOrderProcessing(orderId: string): Promise<any[]> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("order_processing")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching order processing:", error)
      throw error
    }

    return data || []
  } catch (error) {
    console.error(`Error fetching order processing for ID ${orderId}:`, error)
    throw error
  }
}

/**
 * Get all order processing records for assigned orders
 */
export async function getMyOrderProcessing(): Promise<any[]> {
  try {
    const supabase = getSupabaseClient()

    // Get the current user's ID
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      throw new Error("User not authenticated")
    }

    const userId = session.user.id

    const { data, error } = await supabase
      .from("order_processing")
      .select("*")
      .eq("created_by", userId)
      .order("created_at", { ascending: false })

    if (error) {
      throw error
    }

    return data || []
  } catch (error) {
    console.error("Error fetching my order processing:", error)
    throw error
  }
}

/**
 * Assign an order to an operator
 */
export async function assignOrder(orderId: string, operatorId: string): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can assign orders")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("orders")
      .update({
        assigned_to: operatorId,
        assignment_date: new Date().toISOString(),
        status: "processing",
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)

    if (error) {
      throw error
    }

    // Add a timeline event
    await addOrderTimelineEvent(orderId, "assigned", `Order assigned for processing`)

    return true
  } catch (error) {
    console.error(`Error assigning order ${orderId}:`, error)
    return false
  }
}

/**
 * Update order status
 */
export async function updateOrderStatus(orderId: string, status: OrderStatus, details?: string): Promise<boolean> {
  try {
    console.log(`🔄 Attempting to update order ${orderId} status to ${status}`)

    const supabase = getSupabaseClient()

    // Get current user session
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError) {
      console.error("❌ Session error:", sessionError)
      throw new Error("Authentication error")
    }

    if (!session) {
      console.error("❌ No active session")
      throw new Error("User not authenticated")
    }

    console.log(`👤 Current user: ${session.user.email}`)

    // Verify the user has appropriate rights
    const isAdmin = await hasRole("admin")
    const isOperator = await hasRole("operator")

    console.log(`🔐 User permissions - Admin: ${isAdmin}, Operator: ${isOperator}`)

    if (!isAdmin && !isOperator) {
      console.error("❌ Insufficient permissions")
      throw new Error("Insufficient permissions to update order status")
    }

    // First, check if the order exists
    const { data: existingOrder, error: fetchError } = await supabase
      .from("orders")
      .select("id, status, customer_name")
      .eq("id", orderId)
      .single()

    if (fetchError) {
      console.error("❌ Error fetching order:", fetchError)
      throw new Error(`Failed to fetch order: ${fetchError.message}`)
    }

    if (!existingOrder) {
      console.error("❌ Order not found")
      throw new Error("Order not found")
    }

    console.log(`📋 Found order: ${existingOrder.customer_name}, current status: ${existingOrder.status}`)

    // Update the order status
    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)

    if (updateError) {
      console.error("❌ Error updating order:", updateError)
      throw new Error(`Failed to update order: ${updateError.message}`)
    }

    console.log(`✅ Order status updated successfully`)

    // Add a timeline event
    try {
      const timelineSuccess = await addOrderTimelineEvent(
        orderId,
        status,
        details || `Order status updated to ${status}`,
      )
      if (!timelineSuccess) {
        console.warn("⚠️ Failed to add timeline event, but order update succeeded")
      }
    } catch (timelineError) {
      console.warn("⚠️ Timeline event failed:", timelineError)
      // Don't fail the entire operation if timeline fails
    }

    return true
  } catch (error) {
    console.error(`❌ Error updating order status for ID ${orderId}:`, error)
    return false
  }
}

/**
 * Update order production status
 */
export async function updateProductionStatus(
  orderId: string,
  productionStatus: string,
  details?: string,
): Promise<boolean> {
  try {
    // Verify the user has appropriate rights
    const isAdmin = await hasRole("admin")
    const isOperator = await hasRole("operator")

    if (!isAdmin && !isOperator) {
      throw new Error("Insufficient permissions to update production status")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("orders")
      .update({
        production_status: productionStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)

    if (error) {
      throw error
    }

    // Add a timeline event
    await addOrderTimelineEvent(
      orderId,
      "production_update",
      details || `Production status updated to ${productionStatus}`,
    )

    return true
  } catch (error) {
    console.error(`Error updating production status for order ID ${orderId}:`, error)
    return false
  }
}

/**
 * Add a timeline event to an order
 */
export async function addOrderTimelineEvent(orderId: string, status: string, details: string): Promise<boolean> {
  try {
    console.log(`📝 Adding timeline event for order ${orderId}: ${status}`)

    const supabase = getSupabaseClient()

    // Get current user
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError) {
      console.error("❌ Session error in timeline:", sessionError)
      return false
    }

    if (!session) {
      console.error("❌ No session for timeline event")
      return false
    }

    const { error } = await supabase.from("order_timeline").insert([
      {
        order_id: orderId,
        status,
        details,
        created_by: session.user.id,
      },
    ])

    if (error) {
      console.error("❌ Timeline insert error:", error)
      return false
    }

    console.log(`✅ Timeline event added successfully`)
    return true
  } catch (error) {
    console.error(`❌ Error adding timeline event to order ${orderId}:`, error)
    return false
  }
}

/**
 * Get available operators for assigning orders
 */
export async function getAvailableOperators(): Promise<{ id: string; full_name: string }[]> {
  try {
    const supabase = getSupabaseClient()

    // Check if the user is an admin
    const isAdminUser = await hasRole("admin")

    if (!isAdminUser) {
      throw new Error("Only administrators can view available operators")
    }

    // Get the operator role ID
    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("id")
      .eq("name", "operator")
      .single()

    if (roleError || !roleData) {
      throw new Error("Operator role not found")
    }

    // Get all profiles with operator role
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id, full_name, role_id")
      .eq("role_id", roleData.id)

    if (error) {
      throw error
    }

    return profiles.map((profile) => ({
      id: profile.id,
      full_name: profile.full_name || "Unnamed Operator",
    }))
  } catch (error) {
    console.error("Error fetching available operators:", error)
    return []
  }
}

/**
 * Get order statistics
 */
export async function getOrderStats(): Promise<{
  total: number
  pending: number
  processing: number
  ready: number
  shipped: number
  delivered: number
  cancelled: number
}> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("orders").select("status")

    if (error) {
      throw error
    }

    const stats = {
      total: data?.length || 0,
      pending: 0,
      processing: 0,
      ready: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    }

    data?.forEach((order) => {
      const status = order.status as OrderStatus
      if (status in stats) {
        stats[status]++
      }
    })

    return stats
  } catch (error) {
    console.error("Error fetching order stats:", error)
    throw error
  }
}

async function getAuthToken(): Promise<string> {
  const supabase = getSupabaseClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()
  return session?.access_token || ""
}
