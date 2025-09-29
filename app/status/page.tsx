"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { getCurrentUserRoles } from "@/utils/role-utils"
import { getSupabaseClient } from "@/utils/supabase-client"
import { CheckCircle2, XCircle, AlertCircle, User, Shield, ArrowRight, RefreshCw, Database, Key } from "lucide-react"
import Link from "next/link"

export default function StatusPage() {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [roles, setRoles] = useState<string[]>([])
  const [ordersCount, setOrdersCount] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const [apiDebugInfo, setApiDebugInfo] = useState<any>(null)
  const [envCheck, setEnvCheck] = useState({
    supabaseUrl: false,
    supabaseAnonKey: false,
    supabaseServiceKey: false,
  })

  useEffect(() => {
    console.log("[v0] Status page mounted")
    checkStatus()
  }, [])

  const checkStatus = async () => {
    console.log("[v0] Starting status check")
    setLoading(true)
    setError(null)
    setApiDebugInfo(null)

    try {
      const hasSupabaseUrl = typeof window !== "undefined" && !!process.env.NEXT_PUBLIC_SUPABASE_URL
      const hasSupabaseAnonKey = typeof window !== "undefined" && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      console.log("[v0] Env check:", { hasSupabaseUrl, hasSupabaseAnonKey })

      setEnvCheck({
        supabaseUrl: hasSupabaseUrl,
        supabaseAnonKey: hasSupabaseAnonKey,
        supabaseServiceKey: true,
      })

      console.log("[v0] Getting Supabase client")
      const supabase = getSupabaseClient()
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()

      console.log("[v0] Session check:", { hasSession: !!session, error: sessionError?.message })

      if (sessionError) {
        throw new Error(`Session error: ${sessionError.message}`)
      }

      if (!session) {
        console.log("[v0] No session found")
        setError("Not logged in")
        setLoading(false)
        return
      }

      console.log("[v0] User logged in:", session.user.email)
      setUser(session.user)

      console.log("[v0] Getting user roles")
      const userRoles = await getCurrentUserRoles()
      console.log("[v0] User roles:", userRoles)
      setRoles(userRoles)

      try {
        console.log("[v0] Fetching orders count")
        const response = await fetch("/api/orders/list")
        console.log("[v0] Orders API response status:", response.status)

        const data = await response.json()
        console.log("[v0] Orders API response data:", data)

        if (response.ok) {
          const count = data.orders?.length || 0
          console.log("[v0] Orders count:", count)
          setOrdersCount(count)
          setApiDebugInfo({
            status: response.status,
            ordersCount: count,
            success: true,
          })
        } else {
          console.log("[v0] Orders API error:", data)
          setError(`Orders API error: ${data.error || response.statusText}`)
          setApiDebugInfo({
            status: response.status,
            error: data.error,
            details: data.details,
            debug: data.debug,
            success: false,
          })
          setOrdersCount(0)
        }
      } catch (ordersError) {
        console.log("[v0] Orders fetch error:", ordersError)
        const errorMessage = ordersError instanceof Error ? ordersError.message : "Unknown error"
        setError(`Failed to fetch orders: ${errorMessage}`)
        setApiDebugInfo({
          fetchError: errorMessage,
          success: false,
        })
        setOrdersCount(0)
      }

      setLastRefresh(new Date())
    } catch (err) {
      console.log("[v0] Status check error:", err)
      setError(err instanceof Error ? err.message : "Unknown error occurred")
    } finally {
      console.log("[v0] Status check complete")
      setLoading(false)
    }
  }

  console.log(
    "[v0] Rendering status page - loading:",
    loading,
    "ordersCount:",
    ordersCount,
    "lastRefresh:",
    lastRefresh?.toISOString(),
  )

  if (loading) {
    return (
      <div className="container max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center space-y-4">
            <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-gray-600">Checking your status...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">System Status</h1>
          <p className="text-gray-600 mt-1">
            Check your account status and permissions
            {lastRefresh && (
              <span className="text-xs text-gray-400 ml-2">(Last updated: {lastRefresh.toLocaleTimeString()})</span>
            )}
          </p>
        </div>
        <Button onClick={checkStatus} variant="outline" size="sm">
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* User Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            User Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {user ? (
            <>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Status</span>
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  Logged In
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Email</span>
                <span className="text-sm font-medium">{user.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">User ID</span>
                <span className="text-sm font-mono text-gray-500">{user.id.slice(0, 8)}...</span>
              </div>
            </>
          ) : (
            <div className="text-center py-4">
              <XCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
              <p className="text-gray-600">Not logged in</p>
              <Button asChild className="mt-4">
                <Link href="/login">Go to Login</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Roles Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            User Roles
          </CardTitle>
          <CardDescription>Your current permissions and access levels</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {roles.length > 0 ? (
            <>
              <div className="flex flex-wrap gap-2">
                {roles.map((role) => (
                  <Badge key={role} variant="outline" className="text-sm">
                    {role}
                  </Badge>
                ))}
              </div>
              <div className="pt-4 border-t space-y-2">
                <p className="text-sm font-medium text-gray-700">Available Pages:</p>
                <div className="space-y-2">
                  {roles.includes("admin") && (
                    <Button asChild variant="outline" className="w-full justify-between bg-transparent">
                      <Link href="/admin/orders">
                        Admin Orders
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  )}
                  {(roles.includes("operator") || roles.includes("admin")) && (
                    <Button asChild variant="outline" className="w-full justify-between bg-transparent">
                      <Link href="/operator/orders">
                        Operator Orders
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  )}
                  <Button asChild variant="outline" className="w-full justify-between bg-transparent">
                    <Link href="/dashboard">
                      Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No roles assigned. Contact an administrator to get access to operator or admin features.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Database Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Database Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Orders in Database</span>
            {ordersCount !== null ? (
              <Badge className="bg-blue-100 text-blue-800">
                <CheckCircle2 className="mr-1 h-3 w-3" />
                {ordersCount} {ordersCount === 1 ? "order" : "orders"}
              </Badge>
            ) : (
              <Badge variant="destructive">
                <XCircle className="mr-1 h-3 w-3" />
                Unable to fetch
              </Badge>
            )}
          </div>
          {ordersCount === 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No orders found in the database. This might be normal if no orders have been placed yet.
              </AlertDescription>
            </Alert>
          )}
          {ordersCount !== null && ordersCount > 0 && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Database is working correctly. Found {ordersCount} {ordersCount === 1 ? "order" : "orders"} in the
                system.
              </AlertDescription>
            </Alert>
          )}
          {apiDebugInfo && !apiDebugInfo.success && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>API Error Details</AlertTitle>
              <AlertDescription className="mt-2 space-y-2">
                {apiDebugInfo.status && <div className="text-sm">Status Code: {apiDebugInfo.status}</div>}
                {apiDebugInfo.error && <div className="text-sm font-semibold">Error: {apiDebugInfo.error}</div>}
                {apiDebugInfo.details && <div className="text-sm">Details: {apiDebugInfo.details}</div>}
                {apiDebugInfo.fetchError && <div className="text-sm">Fetch Error: {apiDebugInfo.fetchError}</div>}
                {apiDebugInfo.debug && (
                  <div className="mt-2 p-2 bg-red-50 rounded text-xs font-mono">
                    <div>Debug Info:</div>
                    <pre className="mt-1">{JSON.stringify(apiDebugInfo.debug, null, 2)}</pre>
                  </div>
                )}
                <div className="mt-3 text-sm">
                  <strong>Possible causes:</strong>
                  <ul className="list-disc list-inside mt-1 space-y-1">
                    <li>Environment variables not set in production (check Vercel project settings)</li>
                    <li>Different Supabase project in production vs development</li>
                    <li>Row Level Security (RLS) policies blocking access</li>
                    <li>Database connection issues</li>
                  </ul>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Environment Check */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Environment Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Supabase URL</span>
            {envCheck.supabaseUrl ? (
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            ) : (
              <XCircle className="h-5 w-5 text-red-600" />
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Supabase Anon Key</span>
            {envCheck.supabaseAnonKey ? (
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            ) : (
              <XCircle className="h-5 w-5 text-red-600" />
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Supabase Service Key</span>
            <Badge variant="outline" className="text-xs">
              Server-side only
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Diagnostic Tools */}
      <Card>
        <CardHeader>
          <CardTitle>Diagnostic Tools</CardTitle>
          <CardDescription>Advanced debugging and system checks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button asChild variant="outline" className="w-full justify-between bg-transparent">
            <Link href="/admin/diagnostics">
              Full System Diagnostics
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full justify-between bg-transparent">
            <Link href="/admin/order-debug">
              Order Debug Page
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full justify-between bg-transparent">
            <Link href="/admin/system">
              System Settings
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
