import { getSupabaseClient } from "@/utils/supabase-client"
import type { Order, OrderItem, TimelineEvent } from "@/types/order-types"

/**
 * Get all orders (admin only)
 */
export async function getAllOrders(): Promise<Order[]> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        items:order_items(*),
        timeline:order_timeline(*)
      `)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching all orders:", error)
      return []
    }

    return data as Order[]
  } catch (error) {
    console.error("Error in getAllOrders:", error)
    return []
  }
}

/**
 * Get orders for a specific user
 */
export async function getUserOrders(userId: string): Promise<Order[]> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        items:order_items(*),
        timeline:order_timeline(*)
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching user orders:", error)
      return []
    }

    return data as Order[]
  } catch (error) {
    console.error("Error in getUserOrders:", error)
    return []
  }
}

/**
 * Get an order by ID
 */
export async function getOrderById(id: string): Promise<Order | null> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        items:order_items(*),
        timeline:order_timeline(*)
      `)
      .eq("id", id)
      .single()

    if (error) {
      console.error("Error fetching order by ID:", error)
      return null
    }

    return data as Order
  } catch (error) {
    console.error("Error in getOrderById:", error)
    return null
  }
}

/**
 * Create a new order
 */
export async function createOrder(order: Omit<Order, "id" | "created_at" | "updated_at">, items: Omit<OrderItem, "id" | "order_id" | "created_at">[]): Promise<Order | null> {
  try {
    const supabase = getSupabaseClient()
    
    // Start a transaction by using a single request
    const { data: newOrder, error: orderError } = await supabase
      .from("orders")
      .insert([order])
      .select()
      .single()

    if (orderError) {
      console.error("Error creating order:", orderError)
      return null
    }

    // Add initial timeline event
    const { error: timelineError } = await supabase
      .from("order_timeline")
      .insert([{
        order_id: newOrder.id,
        status: "Order placed",
        details: "Order submitted by customer",
        created_by: order.user_id
      }])

    if (timelineError) {
      console.error("Error creating timeline event:", timelineError)
      // Continue anyway since the order was created
    }

    // Add order items
    if (items.length > 0) {
      const orderItems = items.map(item => ({
        ...item,
        order_id: newOrder.id
      }))

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems)

      if (itemsError) {
        console.error("Error creating order items:", itemsError)
        // Continue anyway since the order was created
      }
    }

    // Get the complete order with items and timeline
    return getOrderById(newOrder.id)
  } catch (error) {
    console.error("Error in createOrder:", error)
    return null
  }
}

/**
 * Update an order's status (admin only)
 */
export async function updateOrderStatus(id: string, status: string, details: string, userId: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    
    // Update the order status
    const { error: orderError } = await supabase
      .from("orders")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", id)

    if (orderError) {
      console.error("Error updating order status:", orderError)
      return false
    }

    // Add a timeline event
    const { error: timelineError } = await supabase
      .from("order_timeline")
      .insert([{
        order_id: id,
        status: `Status updated to ${status}`,
        details,
        created_by: userId
      }])

    if (timelineError) {
      console.error("Error creating timeline event:", timelineError)
      return false
    }

    return true
  } catch (error) {
    console.error("Error in updateOrderStatus:", error)
    return false
  }
}

/**
 * Delete an order (admin only)
 */
export async function deleteOrder(id: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    
    // Order items and timeline events will be deleted automatically due to ON DELETE CASCADE
    const { error } = await supabase
      .from("orders")
      .delete()
      .eq("id", id)

    if (error) {
      console.error("Error deleting order:", error)
      return false
    }

    return true
  } catch (error) {
    console.error("Error in deleteOrder:", error)
    return false
  }
}
