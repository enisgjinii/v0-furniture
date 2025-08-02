"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "@/components/ui/use-toast"
import { hasRole } from "@/utils/role-utils"
import { getSupabaseClient } from "@/utils/supabase-client"
import {
  Users,
  Package,
  ShoppingCart,
  Settings,
  Database,
  HardDrive,
  AlertCircle,
  CheckCircle,
  Loader2,
  ExternalLink,
} from "lucide-react"
import Link from "next/link"

interface SystemStatus {
  database: boolean
  storage: boolean
  auth: boolean
  patterns: number
  users: number
  orders: number
}

interface StorageBucket {
  name: string
  public: boolean
  file_size_limit: number
}

export default function AdminDashboard() {
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    database: false,
    storage: false,
    auth: false,
    patterns: 0,
    users: 0,
    orders: 0,
  })
  const [storageBuckets, setStorageBuckets] = useState<StorageBucket[]>([])
  const [checkingSystem, setCheckingSystem] = useState(false)

  // Check if user is admin
  useEffect(() => {
    const checkAdminRole = async () => {
      try {
        const adminRole = await hasRole("admin")
        setIsAdmin(adminRole)
      } catch (error) {
        console.error("Error checking admin role:", error)
        setIsAdmin(false)
      } finally {
        setLoading(false)
      }
    }

    checkAdminRole()
  }, [])

  // Check system status
  const checkSystemStatus = async () => {
    try {
      setCheckingSystem(true)
      console.log("🔍 Checking system status...")

      const supabase = getSupabaseClient()
      const status: SystemStatus = {
        database: false,
        storage: false,
        auth: false,
        patterns: 0,
        users: 0,
        orders: 0,
      }

      // Check database connection
      try {
        const { data, error } = await supabase.from("patterns").select("id", { count: "exact" })
        if (!error) {
          status.database = true
          status.patterns = data?.length || 0
        }
      } catch (dbError) {
        console.error("Database check failed:", dbError)
      }

      // Check storage
      try {
        const { data: buckets, error: storageError } = await supabase.storage.listBuckets()
        if (!storageError && buckets) {
          status.storage = true
          setStorageBuckets(buckets)
        }
      } catch (storageError) {
        console.error("Storage check failed:", storageError)
      }

      // Check auth
      try {
        const { data: user, error: authError } = await supabase.auth.getUser()
        if (!authError && user.user) {
          status.auth = true
        }
      } catch (authError) {
        console.error("Auth check failed:", authError)
      }

      // Check users count (if we have access)
      try {
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id", { count: "exact" })
        if (!profilesError) {
          status.users = profiles?.length || 0
        }
      } catch (profilesError) {
        console.log("Profiles check skipped:", profilesError)
      }

      // Check orders count (if we have access)
      try {
        const { data: orders, error: ordersError } = await supabase.from("orders").select("id", { count: "exact" })
        if (!ordersError) {
          status.orders = orders?.length || 0
        }
      } catch (ordersError) {
        console.log("Orders check skipped:", ordersError)
      }

      setSystemStatus(status)

      toast({
        title: "System Check Complete",
        description: "System status has been updated",
      })

      console.log("✅ System status:", status)
    } catch (error: any) {
      console.error("❌ Error checking system status:", error)
      toast({
        title: "System Check Failed",
        description: error.message || "Failed to check system status",
        variant: "destructive",
      })
    } finally {
      setCheckingSystem(false)
    }
  }

  // Run system check on component mount
  useEffect(() => {
    if (isAdmin) {
      checkSystemStatus()
    }
  }, [isAdmin])

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading admin dashboard...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Access denied. You need administrator privileges to view this page.</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-2">Manage your furniture application</p>
        </div>
        <Button onClick={checkSystemStatus} disabled={checkingSystem}>
          {checkingSystem ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Checking...
            </>
          ) : (
            "Check System Status"
          )}
        </Button>
      </div>

      {/* System Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Database</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {systemStatus.database ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-600" />
              )}
              <span className={systemStatus.database ? "text-green-600" : "text-red-600"}>
                {systemStatus.database ? "Connected" : "Disconnected"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">{systemStatus.patterns} patterns loaded</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Storage</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {systemStatus.storage ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-600" />
              )}
              <span className={systemStatus.storage ? "text-green-600" : "text-red-600"}>
                {systemStatus.storage ? "Available" : "Unavailable"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">{storageBuckets.length} buckets configured</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Authentication</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {systemStatus.auth ? (
                <CheckCircle className="h-4 w-4 text-green-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-red-600" />
              )}
              <span className={systemStatus.auth ? "text-green-600" : "text-red-600"}>
                {systemStatus.auth ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">{systemStatus.users} users registered</p>
          </CardContent>
        </Card>
      </div>

      {/* Storage Buckets Status */}
      {storageBuckets.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Storage Buckets</CardTitle>
            <CardDescription>Current storage bucket configuration</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {storageBuckets.map((bucket) => (
                <div key={bucket.name} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">{bucket.name}</h4>
                    <Badge variant={bucket.public ? "default" : "secondary"}>
                      {bucket.public ? "Public" : "Private"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Size limit: {Math.round((bucket.file_size_limit || 0) / 1048576)}MB
                  </p>
                </div>
              ))}
            </div>
            <Separator className="my-4" />
            <div className="flex gap-2">
              <Button asChild size="sm" variant="outline">
                <Link href="/test-storage">
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Test Storage
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/admin/materials">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Materials</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{systemStatus.patterns}</div>
              <p className="text-xs text-muted-foreground">Manage wood materials</p>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/admin/users">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{systemStatus.users}</div>
              <p className="text-xs text-muted-foreground">Manage user accounts</p>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/admin/orders">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Orders</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{systemStatus.orders}</div>
              <p className="text-xs text-muted-foreground">View and manage orders</p>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <Link href="/admin/system">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">System</CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Settings</div>
              <p className="text-xs text-muted-foreground">System configuration</p>
            </CardContent>
          </Link>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>System Information</CardTitle>
          <CardDescription>Current system status and configuration</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Database Connection</span>
              <Badge variant={systemStatus.database ? "default" : "destructive"}>
                {systemStatus.database ? "Connected" : "Disconnected"}
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Storage System</span>
              <Badge variant={systemStatus.storage ? "default" : "destructive"}>
                {systemStatus.storage ? "Available" : "Unavailable"}
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Authentication</span>
              <Badge variant={systemStatus.auth ? "default" : "destructive"}>
                {systemStatus.auth ? "Active" : "Inactive"}
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Storage Buckets</span>
              <Badge variant="outline">{storageBuckets.length} configured</Badge>
            </div>
          </div>

          {(!systemStatus.database || !systemStatus.storage || !systemStatus.auth) && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Some system components are not working properly. Please check your configuration.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
