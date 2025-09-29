"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Database,
  Key,
  Users,
  ShoppingCart,
  Server,
  Clock,
} from "lucide-react"

interface DiagnosticResult {
  name: string
  status: "success" | "error" | "warning" | "pending"
  message: string
  details?: any
  duration?: number
}

export default function OrderDiagnosticsPage() {
  const [running, setRunning] = useState(false)
  const [results, setResults] = useState<DiagnosticResult[]>([])

  console.log("[v0] Diagnostics page rendered")

  const runDiagnostics = async () => {
    console.log("[v0] Starting diagnostics...")
    setRunning(true)
    setResults([])

    const diagnostics: DiagnosticResult[] = []

    // 1. Check environment variables
    const envCheck = await checkEnvironmentVariables()
    diagnostics.push(envCheck)
    setResults([...diagnostics])

    // 2. Check database connectivity
    const dbCheck = await checkDatabaseConnectivity()
    diagnostics.push(dbCheck)
    setResults([...diagnostics])

    // 3. Check orders table
    const ordersTableCheck = await checkOrdersTable()
    diagnostics.push(ordersTableCheck)
    setResults([...diagnostics])

    // 4. Check role tables
    const roleTablesCheck = await checkRoleTables()
    diagnostics.push(roleTablesCheck)
    setResults([...diagnostics])

    // 5. Check API endpoint
    const apiCheck = await checkOrdersAPI()
    diagnostics.push(apiCheck)
    setResults([...diagnostics])

    // 6. Check user roles
    const userRolesCheck = await checkCurrentUserRoles()
    diagnostics.push(userRolesCheck)
    setResults([...diagnostics])

    // 7. Check service role key
    const serviceRoleCheck = await checkServiceRoleKey()
    diagnostics.push(serviceRoleCheck)
    setResults([...diagnostics])

    setRunning(false)
    console.log("[v0] Diagnostics complete:", diagnostics)
  }

  const checkEnvironmentVariables = async (): Promise<DiagnosticResult> => {
    const startTime = Date.now()
    try {
      console.log("[v0] Checking environment variables...")
      const response = await fetch("/api/diagnostics/env-check")
      const data = await response.json()

      if (data.allPresent) {
        return {
          name: "Environment Variables",
          status: "success",
          message: "All required environment variables are present",
          details: data.variables,
          duration: Date.now() - startTime,
        }
      } else {
        return {
          name: "Environment Variables",
          status: "error",
          message: `Missing ${data.missing.length} required environment variable(s)`,
          details: { present: data.variables, missing: data.missing },
          duration: Date.now() - startTime,
        }
      }
    } catch (error) {
      console.error("[v0] Environment check failed:", error)
      return {
        name: "Environment Variables",
        status: "error",
        message: "Failed to check environment variables",
        details: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      }
    }
  }

  const checkDatabaseConnectivity = async (): Promise<DiagnosticResult> => {
    const startTime = Date.now()
    try {
      console.log("[v0] Checking database connectivity...")
      const response = await fetch("/api/diagnostics/db-check")
      const data = await response.json()

      if (data.connected) {
        return {
          name: "Database Connectivity",
          status: "success",
          message: "Successfully connected to Supabase database",
          details: { url: data.url, responseTime: data.responseTime },
          duration: Date.now() - startTime,
        }
      } else {
        return {
          name: "Database Connectivity",
          status: "error",
          message: "Failed to connect to database",
          details: data.error,
          duration: Date.now() - startTime,
        }
      }
    } catch (error) {
      console.error("[v0] Database check failed:", error)
      return {
        name: "Database Connectivity",
        status: "error",
        message: "Database connection test failed",
        details: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      }
    }
  }

  const checkOrdersTable = async (): Promise<DiagnosticResult> => {
    const startTime = Date.now()
    try {
      console.log("[v0] Checking orders table...")
      const response = await fetch("/api/diagnostics/orders-table-check")
      const data = await response.json()

      if (data.exists) {
        return {
          name: "Orders Table",
          status: "success",
          message: `Orders table exists with ${data.count} record(s)`,
          details: { count: data.count, sampleOrder: data.sample },
          duration: Date.now() - startTime,
        }
      } else {
        return {
          name: "Orders Table",
          status: "error",
          message: "Orders table does not exist or is not accessible",
          details: data.error,
          duration: Date.now() - startTime,
        }
      }
    } catch (error) {
      console.error("[v0] Orders table check failed:", error)
      return {
        name: "Orders Table",
        status: "error",
        message: "Failed to check orders table",
        details: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      }
    }
  }

  const checkRoleTables = async (): Promise<DiagnosticResult> => {
    const startTime = Date.now()
    try {
      console.log("[v0] Checking role tables...")
      const response = await fetch("/api/diagnostics/role-tables-check")
      const data = await response.json()

      if (data.allExist) {
        return {
          name: "Role Tables",
          status: "success",
          message: "All role tables exist and are accessible",
          details: data.tables,
          duration: Date.now() - startTime,
        }
      } else {
        return {
          name: "Role Tables",
          status: "warning",
          message: `${data.missing.length} role table(s) missing`,
          details: { existing: data.tables, missing: data.missing },
          duration: Date.now() - startTime,
        }
      }
    } catch (error) {
      console.error("[v0] Role tables check failed:", error)
      return {
        name: "Role Tables",
        status: "error",
        message: "Failed to check role tables",
        details: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      }
    }
  }

  const checkOrdersAPI = async (): Promise<DiagnosticResult> => {
    const startTime = Date.now()
    try {
      console.log("[v0] Checking orders API...")
      const response = await fetch("/api/orders/list")
      const data = await response.json()

      if (response.ok && data.orders) {
        return {
          name: "Orders API Endpoint",
          status: "success",
          message: `API returned ${data.orders.length} order(s)`,
          details: { count: data.orders.length, responseTime: Date.now() - startTime },
          duration: Date.now() - startTime,
        }
      } else {
        return {
          name: "Orders API Endpoint",
          status: "error",
          message: "API request failed",
          details: { status: response.status, error: data.error, debug: data.debug },
          duration: Date.now() - startTime,
        }
      }
    } catch (error) {
      console.error("[v0] Orders API check failed:", error)
      return {
        name: "Orders API Endpoint",
        status: "error",
        message: "Failed to call orders API",
        details: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      }
    }
  }

  const checkCurrentUserRoles = async (): Promise<DiagnosticResult> => {
    const startTime = Date.now()
    try {
      console.log("[v0] Checking user roles...")
      const response = await fetch("/api/diagnostics/user-roles-check")
      const data = await response.json()

      if (data.roles && data.roles.length > 0) {
        const hasRequiredRole = data.roles.includes("admin") || data.roles.includes("operator")
        return {
          name: "User Roles",
          status: hasRequiredRole ? "success" : "warning",
          message: hasRequiredRole
            ? `User has required roles: ${data.roles.join(", ")}`
            : `User roles: ${data.roles.join(", ")} - Missing admin or operator role`,
          details: { roles: data.roles, userId: data.userId },
          duration: Date.now() - startTime,
        }
      } else {
        return {
          name: "User Roles",
          status: "warning",
          message: "No roles assigned to current user",
          details: data,
          duration: Date.now() - startTime,
        }
      }
    } catch (error) {
      console.error("[v0] User roles check failed:", error)
      return {
        name: "User Roles",
        status: "error",
        message: "Failed to check user roles",
        details: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      }
    }
  }

  const checkServiceRoleKey = async (): Promise<DiagnosticResult> => {
    const startTime = Date.now()
    try {
      console.log("[v0] Checking service role key...")
      const response = await fetch("/api/diagnostics/service-role-check")
      const data = await response.json()

      if (data.valid) {
        return {
          name: "Service Role Key",
          status: "success",
          message: "Service role key is configured and valid",
          details: { keyLength: data.keyLength, canBypassRLS: data.canBypassRLS },
          duration: Date.now() - startTime,
        }
      } else {
        return {
          name: "Service Role Key",
          status: "error",
          message: "Service role key is missing or invalid",
          details: data.error,
          duration: Date.now() - startTime,
        }
      }
    } catch (error) {
      console.error("[v0] Service role key check failed:", error)
      return {
        name: "Service Role Key",
        status: "error",
        message: "Failed to validate service role key",
        details: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      }
    }
  }

  const getStatusIcon = (status: DiagnosticResult["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-600" />
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />
      case "pending":
        return <Clock className="h-5 w-5 text-gray-400 animate-pulse" />
    }
  }

  const getStatusBadge = (status: DiagnosticResult["status"]) => {
    switch (status) {
      case "success":
        return <Badge className="bg-green-100 text-green-800">Passed</Badge>
      case "error":
        return <Badge className="bg-red-100 text-red-800">Failed</Badge>
      case "warning":
        return <Badge className="bg-yellow-100 text-yellow-800">Warning</Badge>
      case "pending":
        return <Badge className="bg-gray-100 text-gray-800">Pending</Badge>
    }
  }

  const getCategoryIcon = (name: string) => {
    if (name.includes("Environment")) return <Key className="h-5 w-5" />
    if (name.includes("Database") || name.includes("Table")) return <Database className="h-5 w-5" />
    if (name.includes("Role") || name.includes("User")) return <Users className="h-5 w-5" />
    if (name.includes("API") || name.includes("Endpoint")) return <Server className="h-5 w-5" />
    if (name.includes("Orders")) return <ShoppingCart className="h-5 w-5" />
    return <AlertTriangle className="h-5 w-5" />
  }

  const overallStatus =
    results.length > 0
      ? {
          total: results.length,
          passed: results.filter((r) => r.status === "success").length,
          failed: results.filter((r) => r.status === "error").length,
          warnings: results.filter((r) => r.status === "warning").length,
        }
      : null

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Order Loading Diagnostics</h1>
        <p className="text-gray-600">Comprehensive system check to diagnose why orders aren't loading in production</p>
      </div>

      {/* Run Diagnostics Button */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold mb-1">Run Full Diagnostic Suite</h3>
              <p className="text-sm text-gray-600">
                This will check environment variables, database connectivity, tables, roles, and API endpoints
              </p>
            </div>
            <Button onClick={runDiagnostics} disabled={running} size="lg">
              {running ? (
                <>
                  <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
                  Running...
                </>
              ) : (
                <>
                  <RefreshCw className="h-5 w-5 mr-2" />
                  Run Diagnostics
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Overall Status */}
      {overallStatus && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Checks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{overallStatus.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-green-600">Passed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{overallStatus.passed}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-red-600">Failed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">{overallStatus.failed}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-yellow-600">Warnings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">{overallStatus.warnings}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Diagnostic Results */}
      {results.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold mb-4">Diagnostic Results</h2>
          {results.map((result, index) => (
            <Card key={index} className={result.status === "error" ? "border-red-300" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {getCategoryIcon(result.name)}
                    <div>
                      <CardTitle className="text-lg">{result.name}</CardTitle>
                      <CardDescription>{result.message}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {result.duration && <span className="text-sm text-gray-500">{result.duration}ms</span>}
                    {getStatusBadge(result.status)}
                    {getStatusIcon(result.status)}
                  </div>
                </div>
              </CardHeader>
              {result.details && (
                <CardContent>
                  <details className="cursor-pointer">
                    <summary className="text-sm font-medium text-gray-700 mb-2">Show Details</summary>
                    <pre className="bg-gray-50 p-4 rounded text-xs overflow-auto max-h-64">
                      {JSON.stringify(result.details, null, 2)}
                    </pre>
                  </details>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Recommendations */}
      {results.length > 0 && overallStatus && overallStatus.failed > 0 && (
        <Alert className="mt-6 border-blue-300 bg-blue-50">
          <AlertTriangle className="h-4 w-4 text-blue-600" />
          <AlertTitle className="text-blue-900">Recommended Actions</AlertTitle>
          <AlertDescription className="text-blue-800">
            <ul className="list-disc list-inside space-y-1 mt-2">
              {results.find((r) => r.name.includes("Environment") && r.status === "error") && (
                <li>
                  <strong>Environment Variables:</strong> Add missing environment variables in your Vercel project
                  settings
                </li>
              )}
              {results.find((r) => r.name.includes("Service Role") && r.status === "error") && (
                <li>
                  <strong>Service Role Key:</strong> Ensure SUPABASE_SERVICE_ROLE_KEY is set correctly in production
                </li>
              )}
              {results.find((r) => r.name.includes("Orders Table") && r.status === "error") && (
                <li>
                  <strong>Orders Table:</strong> Run the database migration scripts to create the orders table
                </li>
              )}
              {results.find((r) => r.name.includes("Role Tables") && r.status !== "success") && (
                <li>
                  <strong>Role Tables:</strong> Create missing role tables (user_roles, role_assignments)
                </li>
              )}
              {results.find((r) => r.name.includes("User Roles") && r.status === "warning") && (
                <li>
                  <strong>User Roles:</strong> Assign admin or operator role to your user account
                </li>
              )}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* No Results Yet */}
      {results.length === 0 && !running && (
        <Card>
          <CardContent className="py-12 text-center">
            <Database className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Diagnostics Run Yet</h3>
            <p className="text-gray-600 mb-4">Click "Run Diagnostics" to start the system health check</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
