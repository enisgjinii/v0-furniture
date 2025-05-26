"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

export default function SupabaseDiagnostic() {
  const [envVars, setEnvVars] = useState<{
    url: string | undefined
    anonKey: string | undefined
    allSupabaseVars: string[]
  }>({
    url: undefined,
    anonKey: undefined,
    allSupabaseVars: [],
  })

  useEffect(() => {
    // Check environment variables
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    // Get all environment variables that contain "SUPABASE"
    const allSupabaseVars = Object.keys(process.env).filter((key) => key.includes("SUPABASE"))

    setEnvVars({ url, anonKey, allSupabaseVars })

    // Log to console for debugging
    console.log("=== Supabase Environment Variables Check ===")
    console.log("NEXT_PUBLIC_SUPABASE_URL:", url ? "✓ Set" : "✗ Missing")
    console.log("NEXT_PUBLIC_SUPABASE_ANON_KEY:", anonKey ? "✓ Set" : "✗ Missing")
    console.log("All Supabase env vars:", allSupabaseVars)
    console.log("============================================")
  }, [])

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Supabase Environment Variables Diagnostic</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-4">
          <div className="flex items-center justify-between">
            <span className="font-medium">NEXT_PUBLIC_SUPABASE_URL:</span>
            <Badge variant={envVars.url ? "default" : "destructive"}>{envVars.url ? "✓ Set" : "✗ Missing"}</Badge>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-medium">NEXT_PUBLIC_SUPABASE_ANON_KEY:</span>
            <Badge variant={envVars.anonKey ? "default" : "destructive"}>
              {envVars.anonKey ? "✓ Set" : "✗ Missing"}
            </Badge>
          </div>
        </div>

        {envVars.url && (
          <div className="mt-4 p-3 bg-gray-100 rounded">
            <p className="text-sm font-medium">Supabase URL:</p>
            <p className="text-xs text-gray-600 break-all">{envVars.url}</p>
          </div>
        )}

        {envVars.anonKey && (
          <div className="mt-4 p-3 bg-gray-100 rounded">
            <p className="text-sm font-medium">Anon Key (first 20 chars):</p>
            <p className="text-xs text-gray-600">{envVars.anonKey.substring(0, 20)}...</p>
          </div>
        )}

        <div className="mt-4 p-3 bg-blue-50 rounded">
          <p className="text-sm font-medium">All Supabase Environment Variables Found:</p>
          <div className="mt-2 space-y-1">
            {envVars.allSupabaseVars.length > 0 ? (
              envVars.allSupabaseVars.map((varName) => (
                <Badge key={varName} variant="outline" className="mr-2 mb-1">
                  {varName}
                </Badge>
              ))
            ) : (
              <p className="text-xs text-gray-500">No Supabase environment variables found</p>
            )}
          </div>
        </div>

        <div className="mt-4 p-3 bg-yellow-50 rounded">
          <p className="text-sm font-medium">Status:</p>
          <p className="text-sm">
            {envVars.url && envVars.anonKey
              ? "✅ Supabase should be working properly"
              : "❌ Supabase integration is not properly configured"}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
