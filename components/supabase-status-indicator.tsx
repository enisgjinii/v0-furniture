"use client"

import { useEffect, useState } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertTriangle, CheckCircle } from "lucide-react"

export default function SupabaseStatusIndicator() {
  const [isUsingMockClient, setIsUsingMockClient] = useState<boolean | null>(null)

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    // If either is missing, we're using the mock client
    setIsUsingMockClient(!url || !anonKey)
  }, [])

  if (isUsingMockClient === null) return null

  return (
    <div className="fixed top-4 right-4 z-50 max-w-md">
      {isUsingMockClient ? (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Mock Mode:</strong> Using fake database. Data won't be saved permanently.
          </AlertDescription>
        </Alert>
      ) : (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <strong>Connected:</strong> Using real Supabase database.
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
