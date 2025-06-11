"use client"

import { useState, useEffect } from "react"
import { getSupabaseClient } from "@/utils/supabase-client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function TestSupabasePage() {
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [debugInfo, setDebugInfo] = useState<any[]>([])

  const addDebugInfo = (message: string, data?: any) => {
    const timestamp = new Date().toLocaleTimeString()
    setDebugInfo((prev) => [...prev, { timestamp, message, data }])
    console.log(`[${timestamp}] ${message}`, data || "")
  }

  const testConnection = async () => {
    setLoading(true)
    setError(null)
    setResults([])
    setDebugInfo([])

    try {
      addDebugInfo("🔍 Starting Supabase connection test...")

      // Check environment variables first
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      addDebugInfo("📋 Environment variables check", {
        hasUrl: !!supabaseUrl,
        hasKey: !!supabaseAnonKey,
        urlPreview: supabaseUrl ? `${supabaseUrl.substring(0, 30)}...` : "Missing",
      })

      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error(
          "Missing environment variables. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY",
        )
      }

      const supabase = getSupabaseClient()
      addDebugInfo("✅ Supabase client created")

      // Test 1: Test basic connection with a simple table that shouldn't have complex RLS
      addDebugInfo("🧪 Test 1: Testing basic connection")

      // Try to access a system table first to test basic connectivity
      try {
        const { data: healthCheck, error: healthError } = await supabase.from("patterns").select("id").limit(1)

        if (healthError) {
          if (healthError.message.includes("infinite recursion")) {
            addDebugInfo("⚠️ RLS Policy Issue Detected", {
              issue: "Infinite recursion in role_assignments policies",
              solution: "Need to fix RLS policies",
            })

            // Try with a different approach - test auth first
            addDebugInfo("🔄 Trying alternative connection test...")

            const { data: authData, error: authError } = await supabase.auth.getSession()

            if (authError) {
              throw new Error(`Auth connection failed: ${authError.message}`)
            }

            addDebugInfo("✅ Basic Supabase connection working", {
              authWorking: true,
              issue: "RLS policies need fixing",
            })

            // Set a mock result to show connection is working
            setResults([
              {
                id: "connection-test",
                name: "Connection Test",
                category: "System Test",
                note: "Basic connection works, but RLS policies need fixing",
              },
            ])
          } else {
            throw healthError
          }
        } else {
          addDebugInfo("✅ Basic table access successful", { recordCount: healthCheck?.length || 0 })

          // If basic access works, try to get more data
          const { data: patterns, error: patternsError } = await supabase.from("patterns").select("*").limit(10)

          if (patternsError) {
            addDebugInfo("⚠️ Full patterns query failed", patternsError)
          } else {
            addDebugInfo("✅ Patterns data fetched", { count: patterns?.length || 0 })
            setResults(patterns || [])
          }
        }
      } catch (connectionError: any) {
        addDebugInfo("❌ Connection test failed", connectionError)
        throw connectionError
      }

      // Test 2: Check authentication (this should work regardless of RLS issues)
      addDebugInfo("🧪 Test 2: Checking authentication")
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          addDebugInfo("⚠️ Session check warning", sessionError)
        } else {
          addDebugInfo("✅ Session check complete", {
            hasSession: !!sessionData.session,
            userId: sessionData.session?.user?.id || "No user",
          })
        }
      } catch (authError: any) {
        addDebugInfo("⚠️ Auth check failed (non-critical)", authError)
      }

      addDebugInfo("🎉 Connection test completed!")
    } catch (err: any) {
      console.error("Test failed:", err)

      let errorMessage = "Unknown error occurred"

      if (err instanceof Error) {
        errorMessage = err.message
      } else if (typeof err === "string") {
        errorMessage = err
      } else if (err && typeof err === "object") {
        errorMessage = err.message || err.error || JSON.stringify(err)
      }

      addDebugInfo("💥 Test failed", { error: err, errorType: typeof err })
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const fixRLSPolicies = async () => {
    addDebugInfo("🔧 This would run RLS policy fixes...")
    // This is just for UI - the actual fix needs to be run in Supabase SQL editor
  }

  useEffect(() => {
    testConnection()
  }, [])

  return (
    <div className="container mx-auto px-4 py-8">
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle>Supabase Connection Test</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button onClick={testConnection} disabled={loading}>
                {loading ? "Testing..." : "Test Connection"}
              </Button>
            </div>

            {/* RLS Policy Warning */}
            {error && error.includes("infinite recursion") && (
              <div className="p-4 bg-orange-50 border border-orange-200 rounded">
                <h3 className="font-medium text-orange-800">🔧 RLS Policy Issue Detected</h3>
                <p className="text-orange-700 mb-3">
                  Your Supabase database has Row Level Security policies that are causing infinite recursion. This needs
                  to be fixed in your Supabase SQL editor.
                </p>
                <div className="bg-white p-3 rounded border">
                  <h4 className="font-medium mb-2">Run this SQL in your Supabase SQL Editor:</h4>
                  <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto">
                    {`-- Fix infinite recursion in RLS policies
-- Drop problematic policies
DROP POLICY IF EXISTS "Allow users to see their own roles" ON user_roles;
DROP POLICY IF EXISTS "Allow users to see roles they have" ON user_roles;
DROP POLICY IF EXISTS "Allow users to see their own role assignments" ON role_assignments;

-- Temporarily disable RLS on problematic tables for testing
ALTER TABLE role_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles DISABLE ROW LEVEL SECURITY;

-- Re-enable with simpler policies later
-- ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;`}
                  </pre>
                </div>
              </div>
            )}

            {/* Debug Information */}
            <div className="p-4 bg-gray-50 border rounded">
              <h3 className="font-medium mb-2">Debug Log:</h3>
              <div className="max-h-60 overflow-y-auto space-y-1">
                {debugInfo.map((info, index) => (
                  <div key={index} className="text-sm font-mono">
                    <span className="text-gray-500">[{info.timestamp}]</span> {info.message}
                    {info.data && (
                      <pre className="text-xs text-gray-600 ml-4 mt-1">{JSON.stringify(info.data, null, 2)}</pre>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded">
                <h3 className="font-medium text-red-800">Error:</h3>
                <p className="text-red-700 font-mono text-sm">{error}</p>
              </div>
            )}

            {results.length > 0 && (
              <div className="p-4 bg-green-50 border border-green-200 rounded">
                <h3 className="font-medium text-green-800">Connection Status: {results.length} result(s)</h3>
                <div className="mt-2 space-y-2">
                  {results.map((pattern, index) => (
                    <div key={index} className="p-2 bg-white rounded border">
                      <p>
                        <strong>Name:</strong> {pattern.name || "No name"}
                      </p>
                      <p>
                        <strong>Category:</strong> {pattern.category || "No category"}
                      </p>
                      <p>
                        <strong>ID:</strong> {pattern.id}
                      </p>
                      {pattern.note && (
                        <p className="text-sm text-gray-600">
                          <strong>Note:</strong> {pattern.note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 p-4 bg-gray-50 rounded">
              <h3 className="font-medium">Environment Check:</h3>
              <ul className="mt-2 space-y-1 text-sm">
                <li>SUPABASE_URL: {process.env.NEXT_PUBLIC_SUPABASE_URL ? "✅ Set" : "❌ Missing"}</li>
                <li>SUPABASE_ANON_KEY: {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "✅ Set" : "❌ Missing"}</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
