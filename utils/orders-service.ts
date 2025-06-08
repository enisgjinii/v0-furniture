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
}

/**
 * Get all orders
 */
export async function getAllOrders(): Promise<OrderWithDetails[]> {
  try {
    console.log("🔍 Fetching all orders from database...")
    const supabase = getSupabaseClient()

    // First check if orders table exists
    const { data: tableCheck, error: tableError } = await supabase.from("orders").select("count").limit(1)

    if (tableError) {
      console.error("❌ Orders table not accessible:", tableError)
      // Return mock data for now
      return [
        {
          id: "mock-1",
          customer_name: "John Doe",
          email: "john@example.com",
          phone: "+1234567890",
          status: "pending",
          total: 1250.0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          furniture_type: "Cabinet",
          dimensions: { width: 120, height: 80, depth: 40 },
          materials: { wood: "Oak", finish: "Natural" },
          description: "Custom kitchen cabinet",
          address: "123 Main St, City, State",
        },
        {
          id: "mock-2",
          customer_name: "Jane Smith",
          email: "jane@example.com",
          status: "processing",
          total: 890.0,
          created_at: new Date(Date.now() - 86400000).toISOString(),
          updated_at: new Date().toISOString(),
          furniture_type: "Shelf",
          dimensions: { width: 100, height: 200, depth: 30 },
          materials: { wood: "Pine", finish: "Stained" },
          description: "Bookshelf unit",
        },
      ]
    }

    const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false })

    if (error) {
      console.error("❌ Error fetching orders:", error)
      throw error
    }

    console.log(`✅ Found ${data?.length || 0} orders`)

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
    console.error("❌ Error in getAllOrders:", error)
    // Return empty array instead of throwing to prevent dashboard crash
    return []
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
      .select("*")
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
    return []
  }
}

/**
 * Get order by ID with details
 */
export async function getOrderWithDetails(orderId: string): Promise<OrderWithDetails | null> {
  try {
    const supabase = getSupabaseClient()

    // Get the order
    const { data: order, error } = await supabase.from("orders").select("*").eq("id", orderId).single()

    if (error) {
      throw error
    }

    if (!order) {
      return null
    }

    // Get order items
    const { data: items, error: itemsError } = await supabase.from("order_items").select("*").eq("order_id", orderId)

    if (itemsError) {
      console.error("Error fetching order items:", itemsError)
    }

    // Get order timeline
    const { data: timeline, error: timelineError } = await supabase
      .from("order_timeline")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: false })

    if (timelineError) {
      console.error("Error fetching order timeline:", timelineError)
    }

    return {
      ...order,
      items: items || [],
      timeline: timeline || [],
      customer: {
        name: order.customer_name,
        email: order.email,
        phone: order.phone,
      },
    } as OrderWithDetails
  } catch (error) {
    console.error(`Error fetching order details for ID ${orderId}:`, error)
    return null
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
    // Verify the user has appropriate rights
    const isAdmin = await hasRole("admin")
    const isOperator = await hasRole("operator")

    if (!isAdmin && !isOperator) {
      throw new Error("Insufficient permissions to update order status")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("orders")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)

    if (error) {
      throw error
    }

    // Add a timeline event
    await addOrderTimelineEvent(orderId, status, details || `Order status updated to ${status}`)

    return true
  } catch (error) {
    console.error(`Error updating order status for ID ${orderId}:`, error)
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
    const supabase = getSupabaseClient()

    // Get current user
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session) {
      throw new Error("User not authenticated")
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
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error adding timeline event to order ${orderId}:`, error)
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
