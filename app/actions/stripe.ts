'use server'

import { stripe } from '@/lib/stripe'

export async function createCheckoutSession(orderId: string, amount: number, customerEmail: string) {
  try {
    console.log('[v0] Creating Stripe checkout session:', { orderId, amount, customerEmail })
    
    const session = await stripe.checkout.sessions.create({
      ui_mode: 'embedded',
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: `Furniture Order #${orderId.slice(0, 8)}`,
              description: 'Custom furniture order with cutting specifications',
            },
            unit_amount: Math.round(amount * 100), // Convert to cents
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      return_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/checkout/success?session_id={CHECKOUT_SESSION_ID}&orderId=${orderId}`,
      customer_email: customerEmail,
      metadata: {
        order_id: orderId,
      },
    })

    console.log('[v0] Stripe session created:', session.id)
    return { clientSecret: session.client_secret, sessionId: session.id }
  } catch (error) {
    console.error('[v0] Error creating Stripe session:', error)
    throw error
  }
}

export async function getCheckoutSession(sessionId: string) {
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    return {
      status: session.status,
      payment_status: session.payment_status,
      customer_email: session.customer_email,
    }
  } catch (error) {
    console.error('[v0] Error retrieving session:', error)
    throw error
  }
}
