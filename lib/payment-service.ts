export interface PaymentSession {
  id: string
  url: string
  order_id: string
  amount: number
  currency: string
  status: string
}

export interface CreatePaymentSessionParams {
  order_id: string
  order_number: string
  amount: number
  currency?: string
  customer_email: string
  customer_name: string
  success_url: string
  cancel_url: string
  cutting_list_data?: string // JSON string of cutting list data
}

/**
 * Create a Stripe checkout session for an order
 * In a real implementation, this would use the Stripe SDK
 */
export async function createPaymentSession(params: CreatePaymentSessionParams): Promise<PaymentSession> {
  try {
    // Mock implementation - in reality, you would use Stripe SDK:
    // const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)
    // const session = await stripe.checkout.sessions.create({
    //   payment_method_types: ['card'],
    //   line_items: [{
    //     price_data: {
    //       currency: params.currency || 'eur',
    //       product_data: {
    //         name: `Furniture Order ${params.order_number}`,
    //       },
    //       unit_amount: Math.round(params.amount * 100), // Convert to cents
    //     },
    //     quantity: 1,
    //   }],
    //   mode: 'payment',
    //   success_url: params.success_url,
    //   cancel_url: params.cancel_url,
    //   customer_email: params.customer_email,
    //   metadata: {
    //     order_id: params.order_id,
    //     order_number: params.order_number,
    //     cutting_list_data: params.cutting_list_data,
    //   },
    // })

    // Mock response for development
    const mockSession: PaymentSession = {
      id: `cs_mock_${Date.now()}`,
      url: `${params.success_url}?session_id=cs_mock_${Date.now()}`,
      order_id: params.order_id,
      amount: params.amount,
      currency: params.currency || "eur",
      status: "open",
    }

    console.log(`[v0] Created mock payment session for order ${params.order_number}`)
    return mockSession
  } catch (error) {
    console.error("[v0] Error creating payment session:", error)
    throw new Error(`Failed to create payment session: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

/**
 * Retrieve a payment session by ID
 */
export async function getPaymentSession(sessionId: string): Promise<PaymentSession | null> {
  try {
    // Mock implementation - in reality, you would use Stripe SDK:
    // const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY)
    // const session = await stripe.checkout.sessions.retrieve(sessionId)

    // Mock response for development
    if (sessionId.startsWith("cs_mock_")) {
      return {
        id: sessionId,
        url: "",
        order_id: "mock_order_id",
        amount: 0,
        currency: "eur",
        status: "complete",
      }
    }

    return null
  } catch (error) {
    console.error("[v0] Error retrieving payment session:", error)
    return null
  }
}

/**
 * Process order after successful payment
 * This function is called from the webhook handler
 */
export async function processOrderAfterPayment(orderId: string, sessionId: string) {
  try {
    console.log(`[v0] Processing order ${orderId} after payment ${sessionId}`)

    // The actual processing is handled in the webhook
    // This function can be used for additional business logic
    // such as sending confirmation emails, updating inventory, etc.

    return true
  } catch (error) {
    console.error("[v0] Error processing order after payment:", error)
    return false
  }
}
