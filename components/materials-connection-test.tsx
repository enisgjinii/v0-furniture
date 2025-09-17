"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getAllWoodMaterials } from "@/utils/wood-materials-service"
import { getSupabaseClient, testSupabaseConnection } from "@/utils/supabase-client"

interface TestResult {
  test: string
  status: string
  details: string
  success?: boolean
}

export default function MaterialsConnectionTest() {
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const runConnectionTest = async () => {
    setIsLoading(true)
    const results: TestResult[] = []

    try {
      // Test 1: Environment Variables
      results.push({ test: "Environment Variables", status: "Testing...", details: "" })

      const hasUrl = !!process.env.NEXT_PUBLIC_SUPABASE_URL
      const hasKey = !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      if (hasUrl && hasKey) {
        results[0] = {
          test: "Environment Variables",
          status: "✅ Success",
          details: "Both SUPABASE_URL and SUPABASE_ANON_KEY are configured",
          success: true,
        }
      } else {
        results[0] = {
          test: "Environment Variables",
          status: "❌ Failed",
          details: `Missing: ${!hasUrl ? "SUPABASE_URL " : ""}${!hasKey ? "SUPABASE_ANON_KEY" : ""}`,
          success: false,
        }
      }

      // Test 2: Supabase Client Creation
      results.push({ test: "Supabase Client", status: "Testing...", details: "" })

      try {
        const supabase = getSupabaseClient()
        results[1] = {
          test: "Supabase Client",
          status: "✅ Success",
          details: "Client created successfully",
          success: true,
        }
      } catch (error) {
        results[1] = {
          test: "Supabase Client",
          status: "❌ Failed",
          details: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
          success: false,
        }
      }

      // Test 3: Connection Test
      results.push({ test: "Database Connection", status: "Testing...", details: "" })

      const connectionResult = await testSupabaseConnection()
      results[2] = {
        test: "Database Connection",
        status: connectionResult.success ? "✅ Success" : "❌ Failed",
        details: connectionResult.message,
        success: connectionResult.success,
      }

      // Test 4: Direct Patterns Query
      results.push({ test: "Patterns Table Query", status: "Testing...", details: "" })

      try {
        const supabase = getSupabaseClient()
        const { data: directData, error: directError } = await supabase
          .from("patterns")
          .select("id, name, category, active")
          .limit(5)

        if (directError) {
          results[3] = {
            test: "Patterns Table Query",
            status: "❌ Failed",
            details: `Error: ${directError.message}`,
            success: false,
          }
        } else {
          results[3] = {
            test: "Patterns Table Query",
            status: "✅ Success",
            details: `Found ${directData?.length || 0} patterns. Sample: ${directData?.map((p) => p.name).join(", ") || "None"}`,
            success: true,
          }
        }
      } catch (error) {
        results[3] = {
          test: "Patterns Table Query",
          status: "❌ Failed",
          details: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
          success: false,
        }
      }

      // Test 5: Wood Materials Service
      results.push({ test: "Wood Materials Service", status: "Testing...", details: "" })

      try {
        const materials = await getAllWoodMaterials(true)
        results[4] = {
          test: "Wood Materials Service",
          status: "✅ Success",
          details: `Loaded ${materials.length} materials. Active: ${materials.filter((m) => m.active).length}`,
          success: true,
        }
      } catch (error) {
        results[4] = {
          test: "Wood Materials Service",
          status: "❌ Failed",
          details: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
          success: false,
        }
      }

      setTestResults([...results])
    } catch (error) {
      console.error("Connection test error:", error)
      results.push({
        test: "Overall Test",
        status: "❌ Failed",
        details: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
        success: false,
      })
      setTestResults([...results])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    runConnectionTest()
  }, [])

  const allTestsPassed = testResults.length > 0 && testResults.every((result) => result.success !== false)

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span>🔍 Materials Connection Test</span>
          {allTestsPassed && <span className="text-green-600">✅</span>}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {testResults.map((result, index) => (
            <div key={index} className="flex justify-between items-start p-3 border rounded">
              <span className="font-medium">{result.test}</span>
              <div className="text-right max-w-md">
                <div className="font-mono text-sm">{result.status}</div>
                {result.details && <div className="text-xs text-gray-500 mt-1 break-words">{result.details}</div>}
              </div>
            </div>
          ))}

          {testResults.length === 0 && <div className="text-center py-4 text-gray-500">No tests run yet...</div>}

          <div className="flex gap-2">
            <Button onClick={runConnectionTest} disabled={isLoading} className="flex-1">
              {isLoading ? "🔄 Running Tests..." : "🔄 Run Tests Again"}
            </Button>

            {allTestsPassed && (
              <Button variant="outline" onClick={() => (window.location.href = "/admin/materials")} className="flex-1">
                📋 Go to Materials
              </Button>
            )}
          </div>

          {!allTestsPassed && testResults.length > 0 && (
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
              <p className="text-sm text-yellow-800">
                ⚠️ Some tests failed. Check your Supabase configuration and ensure the patterns table exists.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
