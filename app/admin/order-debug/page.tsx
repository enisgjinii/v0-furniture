"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, CheckCircle2, XCircle, Loader2 } from "lucide-react"

interface TestResult {
  name: string
  status: "pending" | "success" | "error" | "warning"
  message: string
  details?: any
  duration?: number
}

export default function OrderDebugPage() {
  const [testing, setTesting] = useState(false)
  const [results, setResults] = useState<TestResult[]>([])

  const updateResult = (index: number, result: TestResult) => {
    setResults((prev) => {
      const newResults = [...prev]
      newResults[index] = result
      return newResults
    })
  }

  const runTests = async () => {
    setTesting(true)

    // Initialize all tests as pending
    const initialResults: TestResult[] = [
      { name: "Environment Variables", status: "pending", message: "Checking..." },
      { name: "Database Connection", status: "pending", message: "Testing..." },
      { name: "Orders Table", status: "pending", message: "Checking..." },
      { name: "Service Role Key", status: "pending", message: "Validating..." },
      { name: "Orders API", status: "pending", message: "Testing..." },
      { name: "User Roles", status: "pending", message: "Checking..." },
    ]
    setResults(initialResults)

    // Test 1: Check environment variables
    try {
      const envResponse = await fetch("/api/diagnostics/env-check")
      const envData = await envResponse.json()

      if (envResponse.ok && envData.allPresent) {
        updateResult(0, {
          name: "Environment Variables",
          status: "success",
          message: "All required environment variables are present",
          details: envData,
        })
      } else {
        updateResult(0, {
          name: "Environment Variables",
          status: "error",
          message: "Missing environment variables",
          details: envData,
        })
      }
    } catch (error) {
      updateResult(0, {
        name: "Environment Variables",
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
      })
    }

    // Test 2: Check database connectivity
    try {
      const dbResponse = await fetch("/api/diagnostics/db-check")
      const dbData = await dbResponse.json()

      if (dbResponse.ok && dbData.connected) {
        updateResult(1, {
          name: "Database Connection",
          status: "success",
          message: "Database connection successful",
          details: dbData,
        })
      } else {
        updateResult(1, {
          name: "Database Connection",
          status: "error",
          message: "Database connection failed",
          details: dbData,
        })
      }
    } catch (error) {
      updateResult(1, {
        name: "Database Connection",
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
      })
    }

    // Test 3: Check orders table
    try {
      const tableResponse = await fetch("/api/diagnostics/orders-table-check")
      const tableData = await tableResponse.json()

      if (tableResponse.ok && tableData.exists) {
        updateResult(2, {
          name: "Orders Table",
          status: "success",
          message: `Orders table exists with ${tableData.count} records`,
          details: tableData,
        })
      } else {
        updateResult(2, {
          name: "Orders Table",
          status: "error",
          message: "Orders table check failed",
          details: tableData,
        })
      }
    } catch (error) {
      updateResult(2, {
        name: "Orders Table",
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
      })
    }

    // Test 4: Check service role key
    try {
      const serviceResponse = await fetch("/api/diagnostics/service-role-check")
      const serviceData = await serviceResponse.json()

      if (serviceResponse.ok && serviceData.valid) {
        updateResult(3, {
          name: "Service Role Key",
          status: "success",
          message: "Service role key is valid and can bypass RLS",
          details: serviceData,
        })
      } else {
        updateResult(3, {
          name: "Service Role Key",
          status: "error",
          message: "Service role key validation failed",
          details: serviceData,
        })
      }
    } catch (error) {
      updateResult(3, {
        name: "Service Role Key",
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
      })
    }

    // Test 5: Test orders API endpoint
    const apiStart = Date.now()
    try {
      const ordersResponse = await fetch("/api/orders/list")
      const apiDuration = Date.now() - apiStart
      const ordersData = await ordersResponse.json()

      if (ordersResponse.ok) {
        updateResult(4, {
          name: "Orders API",
          status: "success",
          message: `API returned ${ordersData.orders?.length || 0} orders`,
          details: ordersData,
          duration: apiDuration,
        })
      } else {
        updateResult(4, {
          name: "Orders API",
          status: "error",
          message: `API error: ${ordersData.error || "Unknown error"}`,
          details: ordersData,
          duration: apiDuration,
        })
      }
    } catch (error) {
      const apiDuration = Date.now() - apiStart
      updateResult(4, {
        name: "Orders API",
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
        duration: apiDuration,
      })
    }

    // Test 6: Check user roles
    try {
      const rolesResponse = await fetch("/api/diagnostics/user-roles-check")
      const rolesData = await rolesResponse.json()

      if (rolesResponse.ok) {
        const hasAccess = rolesData.roles?.includes("admin") || rolesData.roles?.includes("operator")
        updateResult(5, {
          name: "User Roles",
          status: hasAccess ? "success" : "warning",
          message: hasAccess
            ? `User has access with roles: ${rolesData.roles.join(", ")}`
            : `User lacks required roles. Current: ${rolesData.roles?.join(", ") || "None"}`,
          details: rolesData,
        })
      } else {
        updateResult(5, {
          name: "User Roles",
          status: "error",
          message: "Failed to check user roles",
          details: rolesData,
        })
      }
    } catch (error) {
      updateResult(5, {
        name: "User Roles",
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
      })
    }

    setTesting(false)
  }

  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-600" />
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-600" />
      case "pending":
        return <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
    }
  }

  const getStatusColor = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return "bg-green-50 border-green-200"
      case "error":
        return "bg-red-50 border-red-200"
      case "warning":
        return "bg-yellow-50 border-yellow-200"
      case "pending":
        return "bg-blue-50 border-blue-200"
    }
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Order Loading Diagnostics</h1>
        <p className="text-gray-600">
          This page runs comprehensive tests to identify why orders aren't loading in production.
        </p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Run Diagnostic Tests</CardTitle>
        </CardHeader>
        <CardContent>
          <Button onClick={runTests} disabled={testing} className="w-full" size="lg">
            {testing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Running Tests...
              </>
            ) : (
              "Start Diagnostic Tests"
            )}
          </Button>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-900">Test Results</h2>

          {results.map((result, index) => (
            <Card key={index} className={getStatusColor(result.status)}>
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">{getStatusIcon(result.status)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{result.name}</h3>
                      {result.duration && <span className="text-sm text-gray-500">{result.duration}ms</span>}
                    </div>
                    <p className="text-gray-700 mb-3">{result.message}</p>
                    {result.details && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-sm font-medium text-gray-600 hover:text-gray-900">
                          View Details
                        </summary>
                        <pre className="mt-2 p-3 bg-gray-900 text-gray-100 rounded text-xs overflow-x-auto">
                          {JSON.stringify(result.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {results.length > 0 && !testing && (
        <Alert className="mt-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <p className="font-semibold">Next Steps:</p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                {results.some((r) => r.status === "error" && r.name === "Environment Variables") && (
                  <li>Check that SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in Vercel project settings</li>
                )}
                {results.some((r) => r.status === "error" && r.name === "Database Connection") && (
                  <li>Verify Supabase integration is properly connected in project settings</li>
                )}
                {results.some((r) => r.status === "error" && r.name === "Orders Table") && (
                  <li>Run database migrations to create the orders table</li>
                )}
                {results.some((r) => r.status === "error" && r.name === "Service Role Key") && (
                  <li>Verify the service role key has correct permissions in Supabase dashboard</li>
                )}
                {results.some((r) => r.status === "warning" && r.name === "User Roles") && (
                  <li>Assign operator or admin role to your user account</li>
                )}
                {results.every((r) => r.status === "success") && (
                  <li className="text-green-700">All tests passed! Orders should be loading correctly.</li>
                )}
              </ul>
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
