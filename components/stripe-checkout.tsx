'use client'

import { useEffect, useState } from 'react'
import {
  EmbeddedCheckoutProvider,
  EmbeddedCheckout,
} from '@stripe/react-stripe-js'
import { loadStripe } from '@stripe/stripe-js'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

export function StripeCheckout({
  clientSecret,
  onComplete,
}: {
  clientSecret: string
  onComplete?: () => void
}) {
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    console.log('[v0] StripeCheckout mounted with clientSecret:', clientSecret ? 'present' : 'missing')
  }, [clientSecret])

  if (!clientSecret) {
    return (
      <div className="p-4 bg-red-50 text-red-600 rounded-lg">
        Error: No payment session available. Please try again.
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-600 rounded-lg">
        {error}
      </div>
    )
  }

  return (
    <div id="stripe-checkout-container">
      <EmbeddedCheckoutProvider
        stripe={stripePromise}
        options={{
          clientSecret,
          onComplete: () => {
            console.log('[v0] Stripe checkout completed')
            onComplete?.()
          },
        }}
      >
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  )
}
