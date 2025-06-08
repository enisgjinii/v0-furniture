"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getAllWoodMaterials } from "@/utils/wood-materials-service"
import { getSupabaseClient } from "@/utils/supabase-client"

export default function MaterialsConnectionTest() {
  const [testResults, setTestResults] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const runConnectionTest = async () => {
    setIsLoading(true)
    const results = []

    try {
      // Test 1: Basic Supabase connection
      results.push({ test: "Supabase Client", status: "Testing...", details: "" })

      const supabase = getSupabaseClient()
      results[0] = { test: "Supabase Client", status: "✅ Success", details: "Client created successfully" }

      // Test 2: Direct patterns table query
      results.push({ test: "Direct Patterns Query", status: "Testing...", details: "" })

      const { data: directData, error: directError } = await supabase.from("patterns").select("*").limit(5)

      if (directError) {
        results[1] = {
          test: "Direct Patterns Query",
          status: "❌ Failed",
          details: `Error: ${directError.message}`,
        }
      } else {
        results[1] = {
          test: "Direct Patterns Query",
          status: "✅ Success",
          details: `Found ${directData?.length || 0} patterns`,
        }
      }

      // Test 3: Wood materials service
      results.push({ test: "Wood Materials Service", status: "Testing...", details: "" })

      const materials = await getAllWoodMaterials(true)
      results[2] = {
        test: "Wood Materials Service",
        status: "✅ Success",
        details: `Loaded ${materials.length} materials`,
      }

      // Test 4: Environment variables
      results.push({ test: "Environment Variables", status: "Testing...", details: "" })

      const hasUrl = !!process.env.NEXT_PUBLIC_SUPABASE_URL
      const hasKey = !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      if (hasUrl && hasKey) {
        results[3] = {
          test: "Environment Variables",
          status: "✅ Success",
          details: "Both SUPABASE_URL and SUPABASE_ANON_KEY are set",
        }
      } else {
        results[3] = {
          test: "Environment Variables",
          status: "❌ Failed",
          details: `Missing: ${!hasUrl ? "SUPABASE_URL " : ""}${!hasKey ? "SUPABASE_ANON_KEY" : ""}`,
        }
      }

      setTestResults([...results])
    } catch (error) {
      console.error("Connection test error:", error)
      results.push({
        test: "Overall Test",
        status: "❌ Failed",
        details: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
      setTestResults([...results])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    runConnectionTest()
  }, [])

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Materials Connection Test</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {testResults.map((result, index) => (
            <div key={index} className="flex justify-between items-center p-3 border rounded">
              <span className="font-medium">{result.test}</span>
              <div className="text-right">
                <div className="font-mono text-sm">{result.status}</div>
                {result.details && <div className="text-xs text-gray-500 mt-1">{result.details}</div>}
              </div>
            </div>
          ))}

          <Button onClick={runConnectionTest} disabled={isLoading} className="w-full">
            {isLoading ? "Running Tests..." : "Run Tests Again"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
