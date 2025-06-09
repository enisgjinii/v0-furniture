"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, CheckCircle, XCircle, Database, Globe, Table, AlertTriangle } from "lucide-react"
import { testSupabaseConnection, getSupabaseClient } from "@/utils/supabase-client"

interface TestResult {
  name: string
  status: "pending" | "success" | "error" | "warning"
  message: string
  details?: any
}

export default function TestSupabasePage() {
  const [tests, setTests] = useState<TestResult[]>([
    { name: "Environment Variables", status: "pending", message: "Checking..." },
    { name: "Database Connection", status: "pending", message: "Checking..." },
    { name: "Patterns Table", status: "pending", message: "Checking..." },
    { name: "Edge Options Table", status: "pending", message: "Checking..." },
    { name: "Orders Table", status: "pending", message: "Checking..." },
    { name: "Configurations Table", status: "pending", message: "Checking..." },
  ])
  const [isRunning, setIsRunning] = useState(false)
  const [overallStatus, setOverallStatus] = useState<"pending" | "success" | "error" | "warning">("pending")

  const updateTest = (index: number, status: TestResult["status"], message: string, details?: any) => {
    setTests((prev) => prev.map((test, i) => (i === index ? { ...test, status, message, details } : test)))
  }

  const runTests = async () => {
    setIsRunning(true)
    setOverallStatus("pending")

    try {
      // Test 1: Environment Variables
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      if (!supabaseUrl || !supabaseAnonKey) {
        updateTest(0, "error", "Missing environment variables", {
          url: !!supabaseUrl,
          key: !!supabaseAnonKey,
          note: "Environment variables are not set in production. Check Vercel settings.",
        })

        // Continue with mock client tests
        updateTest(1, "warning", "Using mock client (no real database connection)", {
          reason: "Environment variables missing",
        })

        // Test mock tables
        const mockTables = ["patterns", "edge_options", "orders", "furniture_configurations"]
        mockTables.forEach((table, index) => {
          updateTest(index + 2, "warning", `Mock ${table} table (3 sample records)`, {
            type: "mock",
            records: 3,
          })
        })

        setOverallStatus("warning")
        setIsRunning(false)
        return
      }

      updateTest(0, "success", "Environment variables found", {
        url: supabaseUrl.substring(0, 50) + "...",
        keyLength: supabaseAnonKey.length,
      })

      // Test 2: Basic Connection - SIMPLIFIED
      try {
        console.log("Testing connection...")
        const connectionResult = await testSupabaseConnection()

        if (connectionResult.success) {
          updateTest(1, "success", connectionResult.message, connectionResult.details)
        } else {
          updateTest(1, "error", connectionResult.message, connectionResult.details)

          // If connection failed, mark remaining tests as error and stop
          const remainingTests = [2, 3, 4, 5]
          remainingTests.forEach((index) => {
            updateTest(index, "error", "Skipped due to connection failure", { skipped: true })
          })

          setOverallStatus("error")
          setIsRunning(false)
          return
        }
      } catch (error) {
        console.error("Connection test threw error:", error)
        updateTest(
          1,
          "error",
          `Connection test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          error,
        )
        setOverallStatus("error")
        setIsRunning(false)
        return
      }

      // Test 3-6: Table Access Tests - SIMPLIFIED
      const client = getSupabaseClient()
      const tables = [
        { name: "patterns", index: 2 },
        { name: "edge_options", index: 3 },
        { name: "orders", index: 4 },
        { name: "furniture_configurations", index: 5 },
      ]

      let allTablesOk = true
      let hasWarnings = false

      for (const table of tables) {
        try {
          console.log(`Testing table: ${table.name}`)

          // Simple query to check if table exists and count records
          const { data, error } = await client.from(table.name).select("id", { count: "exact" }).limit(1)

          if (error) {
            if (error.code === "42P01" || error.message.includes("does not exist")) {
              // Table doesn't exist
              updateTest(table.index, "error", `Table '${table.name}' does not exist`, {
                error_code: error.code,
                suggestion: `Run SQL script to create the ${table.name} table`,
              })
              allTablesOk = false
            } else {
              updateTest(table.index, "error", `Table error: ${error.message}`, error)
              allTablesOk = false
            }
          } else {
            // Table exists, check if it has data
            const recordCount = data?.length || 0
            if (recordCount === 0) {
              updateTest(table.index, "warning", `Table '${table.name}' exists but is empty`, { count: 0 })
              hasWarnings = true
            } else {
              updateTest(table.index, "success", `Table '${table.name}' accessible (${recordCount}+ records)`, {
                count: recordCount,
                hasData: true,
              })
            }
          }
        } catch (error) {
          console.error(`Error testing table ${table.name}:`, error)
          updateTest(
            table.index,
            "error",
            `Failed to test table: ${error instanceof Error ? error.message : "Unknown error"}`,
            error,
          )
          allTablesOk = false
        }
      }

      if (!allTablesOk) {
        setOverallStatus("error")
      } else if (hasWarnings) {
        setOverallStatus("warning")
      } else {
        setOverallStatus("success")
      }
    } catch (error) {
      console.error("Test suite error:", error)
      updateTest(1, "error", `Test suite error: ${error instanceof Error ? error.message : "Unknown error"}`, error)
      setOverallStatus("error")
    }

    setIsRunning(false)
  }

  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "pending":
        return <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
    }
  }

  const getStatusBadge = (status: TestResult["status"]) => {
    switch (status) {
      case "pending":
        return <Badge variant="secondary">Pending</Badge>
      case "success":
        return (
          <Badge variant="default" className="bg-green-500">
            Success
          </Badge>
        )
      case "warning":
        return (
          <Badge variant="default" className="bg-yellow-500">
            Warning
          </Badge>
        )
      case "error":
        return <Badge variant="destructive">Error</Badge>
    }
  }

  useEffect(() => {
    // Auto-run tests on page load
    runTests()
  }, [])

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Supabase Connection Test</h1>
        <p className="text-gray-600">
          Testing your Supabase database connection and table accessibility in production.
        </p>
      </div>

      {/* Overall Status */}
      <Alert
        className={`mb-6 ${
          overallStatus === "success"
            ? "border-green-500 bg-green-50"
            : overallStatus === "warning"
              ? "border-yellow-500 bg-yellow-50"
              : overallStatus === "error"
                ? "border-red-500 bg-red-50"
                : "border-blue-500 bg-blue-50"
        }`}
      >
        <Database className="h-4 w-4" />
        <AlertDescription>
          {overallStatus === "success" && "✅ All tests passed! Your Supabase connection is working properly."}
          {overallStatus === "warning" &&
            "⚠️ Tests completed with warnings. Some tables may be empty or using mock data."}
          {overallStatus === "error" && "❌ Some tests failed. Check the details below."}
          {overallStatus === "pending" && "🔄 Running tests..."}
        </AlertDescription>
      </Alert>

      {/* Test Results */}
      <div className="grid gap-4 mb-6">
        {tests.map((test, index) => (
          <Card key={index}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  {getStatusIcon(test.status)}
                  {test.name}
                </CardTitle>
                {getStatusBadge(test.status)}
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-2">{test.message}</CardDescription>
              {test.details && (
                <div className="bg-gray-50 p-3 rounded text-sm">
                  <pre className="whitespace-pre-wrap">{JSON.stringify(test.details, null, 2)}</pre>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-4 flex-wrap">
        <Button onClick={runTests} disabled={isRunning} className="flex items-center gap-2">
          {isRunning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Running Tests...
            </>
          ) : (
            <>
              <Database className="h-4 w-4" />
              Run Tests Again
            </>
          )}
        </Button>

        <Button variant="outline" asChild>
          <a href="/admin" className="flex items-center gap-2">
            <Table className="h-4 w-4" />
            Go to Admin Dashboard
          </a>
        </Button>

        {overallStatus === "error" && (
          <Button variant="outline" asChild>
            <a
              href="https://supabase.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2"
            >
              <Globe className="h-4 w-4" />
              Open Supabase Dashboard
            </a>
          </Button>
        )}
      </div>

      {/* Environment Info */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            Environment Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Environment:</strong> {process.env.NODE_ENV || "development"}
            </div>
            <div>
              <strong>Vercel URL:</strong> {process.env.VERCEL_URL || "localhost"}
            </div>
            <div>
              <strong>Supabase URL:</strong>{" "}
              {process.env.NEXT_PUBLIC_SUPABASE_URL
                ? process.env.NEXT_PUBLIC_SUPABASE_URL.substring(0, 50) + "..."
                : "❌ Not set"}
            </div>
            <div>
              <strong>API Key:</strong>{" "}
              {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
                ? "✅ Set (" + process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.length + " chars)"
                : "❌ Not set"}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Troubleshooting Guide */}
      {overallStatus === "error" && (
        <Card className="mt-6 border-red-200">
          <CardHeader>
            <CardTitle className="text-red-700">Troubleshooting Guide</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <strong>1. Missing Environment Variables:</strong>
              <ul className="list-disc list-inside ml-4 mt-1">
                <li>Go to your Vercel project dashboard</li>
                <li>Navigate to Settings → Environment Variables</li>
                <li>Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
                <li>Redeploy your application</li>
              </ul>
            </div>
            <div>
              <strong>2. Missing Database Tables:</strong>
              <ul className="list-disc list-inside ml-4 mt-1">
                <li>Run the SQL scripts in your Supabase dashboard</li>
                <li>Execute: scripts/create-missing-tables.sql</li>
                <li>Execute: scripts/update-patterns-table-schema.sql</li>
              </ul>
            </div>
            <div>
              <strong>3. Connection Issues:</strong>
              <ul className="list-disc list-inside ml-4 mt-1">
                <li>Verify your Supabase project is active</li>
                <li>Check if your API keys are correct</li>
                <li>Ensure your project isn't paused</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
