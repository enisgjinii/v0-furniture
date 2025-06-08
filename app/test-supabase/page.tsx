"use client"

import { useState, useEffect } from "react"
import { getSupabaseClient } from "@/utils/supabase-client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function TestSupabasePage() {
  const [results, setResults] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const testConnection = async () => {
    setLoading(true)
    setError(null)
    setResults([])

    try {
      console.log("Testing Supabase connection...")
      const supabase = getSupabaseClient()

      // Test 1: Basic connection
      console.log("Test 1: Basic connection test")
      const { data: testData, error: testError } = await supabase.from("patterns").select("count(*)").limit(1)

      if (testError) {
        throw new Error(`Connection test failed: ${testError.message}`)
      }

      console.log("Test 1 passed:", testData)

      // Test 2: Get actual data
      console.log("Test 2: Fetching patterns data")
      const { data: patterns, error: patternsError } = await supabase.from("patterns").select("*").limit(10)

      if (patternsError) {
        throw new Error(`Patterns query failed: ${patternsError.message}`)
      }

      console.log("Test 2 passed:", patterns)
      setResults(patterns || [])

      // Test 3: Check user session
      console.log("Test 3: Checking user session")
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      if (sessionError) {
        console.warn("Session error:", sessionError)
      } else {
        console.log("Session:", session ? "Active" : "No session")
      }
    } catch (err: any) {
      console.error("Test failed:", err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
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
            <Button onClick={testConnection} disabled={loading}>
              {loading ? "Testing..." : "Test Connection"}
            </Button>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded">
                <h3 className="font-medium text-red-800">Error:</h3>
                <p className="text-red-700">{error}</p>
              </div>
            )}

            {results.length > 0 && (
              <div className="p-4 bg-green-50 border border-green-200 rounded">
                <h3 className="font-medium text-green-800">Success! Found {results.length} patterns:</h3>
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
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!loading && !error && results.length === 0 && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded">
                <h3 className="font-medium text-yellow-800">No patterns found</h3>
                <p className="text-yellow-700">The patterns table exists but contains no data.</p>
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
