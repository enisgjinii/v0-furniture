"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Database,
  Key,
  Server,
  Clock,
  ShoppingCart,
  Globe,
  Code,
} from "lucide-react"

interface TestStep {
  id: string
  name: string
  description: string
  status: "pending" | "running" | "success" | "error" | "warning"
  message: string
  details?: any
  duration?: number
  recommendation?: string
}

export default function OrdersTestPage() {
  const [running, setRunning] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [steps, setSteps] = useState<TestStep[]>([])
  const [progress, setProgress] = useState(0)

  const totalSteps = 8

  const updateStep = (index: number, updates: Partial<TestStep>) => {
    setSteps((prev) => {
      const newSteps = [...prev]
      newSteps[index] = { ...newSteps[index], ...updates }
      return newSteps
    })
  }

  const runOrdersTest = async () => {
    console.log("[v0] Starting comprehensive orders test...")
    setRunning(true)
    setCurrentStep(0)
    setProgress(0)

    // Initialize all test steps
    const initialSteps: TestStep[] = [
      {
        id: "env",
        name: "Step 1: Environment Variables",
        description: "Checking if all required environment variables are present",
        status: "pending",
        message: "Waiting to start...",
      },
      {
        id: "db-connection",
        name: "Step 2: Database Connection",
        description: "Testing connection to Supabase database",
        status: "pending",
        message: "Waiting to start...",
      },
      {
        id: "service-role",
        name: "Step 3: Service Role Key",
        description: "Validating service role key can bypass RLS policies",
        status: "pending",
        message: "Waiting to start...",
      },
      {
        id: "orders-table",
        name: "Step 4: Orders Table",
        description: "Checking if orders table exists and has data",
        status: "pending",
        message: "Waiting to start...",
      },
      {
        id: "table-structure",
        name: "Step 5: Table Structure",
        description: "Verifying orders table has correct columns",
        status: "pending",
        message: "Waiting to start...",
      },
      {
        id: "rls-policies",
        name: "Step 6: RLS Policies",
        description: "Checking Row Level Security policies on orders table",
        status: "pending",
        message: "Waiting to start...",
      },
      {
        id: "api-endpoint",
        name: "Step 7: Orders API",
        description: "Testing the /api/orders/list endpoint",
        status: "pending",
        message: "Waiting to start...",
      },
      {
        id: "production-check",
        name: "Step 8: Production Environment",
        description: "Comparing development vs production configuration",
        status: "pending",
        message: "Waiting to start...",
      },
    ]

    setSteps(initialSteps)

    // Step 1: Check environment variables
    await runStep(0, async () => {
      const response = await fetch("/api/diagnostics/env-check")
      const data = await response.json()

      if (data.allPresent) {
        return {
          status: "success" as const,
          message: `All ${data.variables.length} required environment variables are present`,
          details: data.variables,
        }
      } else {
        return {
          status: "error" as const,
          message: `Missing ${data.missing.length} environment variable(s)`,
          details: { present: data.variables, missing: data.missing },
          recommendation: "Add missing environment variables in Vercel Project Settings → Environment Variables",
        }
      }
    })

    // Step 2: Check database connection
    await runStep(1, async () => {
      const response = await fetch("/api/diagnostics/db-check")
      const data = await response.json()

      if (data.connected) {
        return {
          status: "success" as const,
          message: `Connected to database successfully (${data.responseTime}ms)`,
          details: { url: data.url, responseTime: data.responseTime },
        }
      } else {
        return {
          status: "error" as const,
          message: "Failed to connect to database",
          details: data.error,
          recommendation: "Check that NEXT_PUBLIC_SUPABASE_URL is correct and Supabase project is active",
        }
      }
    })

    // Step 3: Check service role key
    await runStep(2, async () => {
      const response = await fetch("/api/diagnostics/service-role-check")
      const data = await response.json()

      if (data.valid) {
        return {
          status: "success" as const,
          message: "Service role key is valid and can bypass RLS",
          details: { keyLength: data.keyLength, canBypassRLS: data.canBypassRLS },
        }
      } else {
        return {
          status: "error" as const,
          message: "Service role key is missing or invalid",
          details: data.error,
          recommendation: "Set SUPABASE_SERVICE_ROLE_KEY in Vercel. Find it in Supabase Dashboard → Settings → API",
        }
      }
    })

    // Step 4: Check orders table
    await runStep(3, async () => {
      const response = await fetch("/api/diagnostics/orders-table-check")
      const data = await response.json()

      if (data.exists && data.count > 0) {
        return {
          status: "success" as const,
          message: `Orders table exists with ${data.count} order(s)`,
          details: { count: data.count, sample: data.sample },
        }
      } else if (data.exists && data.count === 0) {
        return {
          status: "warning" as const,
          message: "Orders table exists but has no data",
          details: { count: 0 },
          recommendation: "This is normal if no orders have been placed yet",
        }
      } else {
        return {
          status: "error" as const,
          message: "Orders table does not exist or is not accessible",
          details: data.error,
          recommendation: "Run database migration scripts to create the orders table",
        }
      }
    })

    // Step 5: Check table structure
    await runStep(4, async () => {
      const response = await fetch("/api/test/orders-structure")
      const data = await response.json()

      if (data.valid) {
        return {
          status: "success" as const,
          message: `Table structure is correct with ${data.columns.length} columns`,
          details: { columns: data.columns },
        }
      } else {
        return {
          status: "warning" as const,
          message: "Table structure may have issues",
          details: data,
          recommendation: "Review table schema and compare with expected structure",
        }
      }
    })

    // Step 6: Check RLS policies
    await runStep(5, async () => {
      const response = await fetch("/api/test/orders-rls")
      const data = await response.json()

      if (data.rlsEnabled) {
        if (data.policies && data.policies.length > 0) {
          return {
            status: "success" as const,
            message: `RLS is enabled with ${data.policies.length} policy/policies`,
            details: { policies: data.policies },
          }
        } else {
          return {
            status: "warning" as const,
            message: "RLS is enabled but no policies found",
            details: data,
            recommendation: "Add RLS policies or disable RLS if not needed",
          }
        }
      } else {
        return {
          status: "warning" as const,
          message: "RLS is not enabled on orders table",
          details: data,
          recommendation: "Consider enabling RLS for security",
        }
      }
    })

    // Step 7: Test orders API
    await runStep(6, async () => {
      const startTime = Date.now()
      const response = await fetch("/api/orders/list")
      const duration = Date.now() - startTime
      const data = await response.json()

      if (response.ok && data.orders) {
        return {
          status: "success" as const,
          message: `API returned ${data.orders.length} order(s) in ${duration}ms`,
          details: { count: data.orders.length, orders: data.orders, responseTime: duration },
          duration,
        }
      } else {
        return {
          status: "error" as const,
          message: `API failed: ${data.error || "Unknown error"}`,
          details: { status: response.status, error: data.error, debug: data.debug },
          duration,
          recommendation: "Check API logs in Vercel dashboard for detailed error messages",
        }
      }
    })

    // Step 8: Production environment check
    await runStep(7, async () => {
      const isProduction = window.location.hostname !== "localhost"
      const response = await fetch("/api/test/environment-info")
      const data = await response.json()

      return {
        status: "success" as const,
        message: isProduction ? "Running in PRODUCTION environment" : "Running in DEVELOPMENT environment",
        details: {
          environment: isProduction ? "production" : "development",
          hostname: window.location.hostname,
          ...data,
        },
      }
    })

    setRunning(false)
    setProgress(100)
    console.log("[v0] Orders test complete")
  }

  const runStep = async (
    index: number,
    testFn: () => Promise<{
      status: "success" | "error" | "warning"
      message: string
      details?: any
      duration?: number
      recommendation?: string
    }>,
  ) => {
    setCurrentStep(index)
    updateStep(index, { status: "running", message: "Running test..." })

    const startTime = Date.now()

    try {
      const result = await testFn()
      const duration = Date.now() - startTime

      updateStep(index, {
        status: result.status,
        message: result.message,
        details: result.details,
        duration: result.duration || duration,
        recommendation: result.recommendation,
      })

      setProgress(((index + 1) / totalSteps) * 100)
    } catch (error) {
      const duration = Date.now() - startTime
      console.error(`[v0] Step ${index + 1} failed:`, error)

      updateStep(index, {
        status: "error",
        message: error instanceof Error ? error.message : "Test failed with unknown error",
        details: error,
        duration,
        recommendation: "Check browser console and Vercel logs for more details",
      })

      setProgress(((index + 1) / totalSteps) * 100)
    }

    // Small delay between steps for better UX
    await new Promise((resolve) => setTimeout(resolve, 300))
  }

  const getStatusIcon = (status: TestStep["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle2 className="h-5 w-5 text-green-600" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-600" />
      case "warning":
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />
      case "running":
        return <RefreshCw className="h-5 w-5 text-blue-600 animate-spin" />
      case "pending":
        return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusBadge = (status: TestStep["status"]) => {
    switch (status) {
      case "success":
        return <Badge className="bg-green-100 text-green-800">Passed</Badge>
      case "error":
        return <Badge className="bg-red-100 text-red-800">Failed</Badge>
      case "warning":
        return <Badge className="bg-yellow-100 text-yellow-800">Warning</Badge>
      case "running":
        return <Badge className="bg-blue-100 text-blue-800">Running</Badge>
      case "pending":
        return <Badge className="bg-gray-100 text-gray-800">Pending</Badge>
    }
  }

  const getStepIcon = (id: string) => {
    switch (id) {
      case "env":
        return <Key className="h-5 w-5" />
      case "db-connection":
        return <Database className="h-5 w-5" />
      case "service-role":
        return <Key className="h-5 w-5" />
      case "orders-table":
        return <ShoppingCart className="h-5 w-5" />
      case "table-structure":
        return <Code className="h-5 w-5" />
      case "rls-policies":
        return <Database className="h-5 w-5" />
      case "api-endpoint":
        return <Server className="h-5 w-5" />
      case "production-check":
        return <Globe className="h-5 w-5" />
      default:
        return <AlertTriangle className="h-5 w-5" />
    }
  }

  const summary =
    steps.length > 0
      ? {
          total: steps.length,
          passed: steps.filter((s) => s.status === "success").length,
          failed: steps.filter((s) => s.status === "error").length,
          warnings: steps.filter((s) => s.status === "warning").length,
        }
      : null

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Orders System Test</h1>
        <p className="text-gray-600">
          Comprehensive step-by-step test to diagnose why orders aren't loading in production
        </p>
      </div>

      {/* Run Test Button */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold mb-1">Run Complete Orders Test</h3>
              <p className="text-sm text-gray-600">
                This will run {totalSteps} sequential tests to identify the exact issue
              </p>
            </div>
            <Button onClick={runOrdersTest} disabled={running} size="lg">
              {running ? (
                <>
                  <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <RefreshCw className="h-5 w-5 mr-2" />
                  Start Test
                </>
              )}
            </Button>
          </div>

          {running && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm text-gray-600">
                <span>
                  Step {currentStep + 1} of {totalSteps}
                </span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">Total Tests</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{summary.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-green-600">Passed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{summary.passed}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-red-600">Failed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">{summary.failed}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-yellow-600">Warnings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">{summary.warnings}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Test Steps */}
      {steps.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold mb-4">Test Results</h2>
          {steps.map((step, index) => (
            <Card
              key={step.id}
              className={
                step.status === "error"
                  ? "border-red-300"
                  : step.status === "warning"
                    ? "border-yellow-300"
                    : step.status === "success"
                      ? "border-green-300"
                      : ""
              }
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {getStepIcon(step.id)}
                    <div>
                      <CardTitle className="text-lg">{step.name}</CardTitle>
                      <CardDescription>{step.description}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {step.duration && <span className="text-sm text-gray-500">{step.duration}ms</span>}
                    {getStatusBadge(step.status)}
                    {getStatusIcon(step.status)}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 mb-3">{step.message}</p>

                {step.recommendation && (
                  <Alert className="mb-3 border-blue-300 bg-blue-50">
                    <AlertTriangle className="h-4 w-4 text-blue-600" />
                    <AlertTitle className="text-blue-900">Recommendation</AlertTitle>
                    <AlertDescription className="text-blue-800">{step.recommendation}</AlertDescription>
                  </Alert>
                )}

                {step.details && (
                  <details className="cursor-pointer">
                    <summary className="text-sm font-medium text-gray-700 mb-2 hover:text-gray-900">
                      Show Technical Details
                    </summary>
                    <pre className="bg-gray-900 text-gray-100 p-4 rounded text-xs overflow-auto max-h-64">
                      {JSON.stringify(step.details, null, 2)}
                    </pre>
                  </details>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Final Summary */}
      {steps.length > 0 && !running && summary && (
        <Alert className="mt-6 border-blue-300 bg-blue-50">
          <AlertTriangle className="h-4 w-4 text-blue-600" />
          <AlertTitle className="text-blue-900 text-lg">Test Summary</AlertTitle>
          <AlertDescription className="text-blue-800">
            {summary.failed === 0 && summary.warnings === 0 ? (
              <div className="space-y-2">
                <p className="font-semibold text-green-700">✓ All tests passed successfully!</p>
                <p>Your orders system is configured correctly and should be working in production.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="font-semibold">
                  Found {summary.failed} error(s) and {summary.warnings} warning(s)
                </p>
                <div className="space-y-2">
                  <p className="font-medium">Action Items:</p>
                  <ul className="list-disc list-inside space-y-1">
                    {steps
                      .filter((s) => s.status === "error" || s.status === "warning")
                      .map((step, idx) => (
                        <li key={idx}>
                          <strong>{step.name}:</strong> {step.recommendation || step.message}
                        </li>
                      ))}
                  </ul>
                </div>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* No Results Yet */}
      {steps.length === 0 && !running && (
        <Card>
          <CardContent className="py-12 text-center">
            <ShoppingCart className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready to Test Orders System</h3>
            <p className="text-gray-600 mb-4">
              Click "Start Test" to run a comprehensive diagnostic of your orders system
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
