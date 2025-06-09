"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { hasRole } from "@/utils/role-utils"
import { Loader2, XCircle, Package, Scissors, SwatchBook, Grid3X3, Settings, ChevronRight } from "lucide-react"
import { getAllOrders } from "@/utils/orders-service"
import { getAllPatterns } from "@/utils/pattern-service"
import { getAllWoodMaterials } from "@/utils/wood-materials-service"
import { getAllEdgeOptions } from "@/utils/edge-options-service"

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [stats, setStats] = useState({
    orders: {
      total: 0,
      pending: 0,
      processing: 0,
      completed: 0,
    },
    patterns: 0,
    materials: 0,
    edges: 0,
  })
  const router = useRouter()

  useEffect(() => {
    let mounted = true

    async function checkAccessAndLoadStats() {
      console.log("Admin dashboard: Starting admin check")
      setLoading(true)
      setAuthError(null)

      try {
        // Add timeout to prevent infinite loading
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Auth check timeout")), 5000),
        )

        const authPromise = hasRole("admin")

        const isAdmin = (await Promise.race([authPromise, timeoutPromise])) as boolean

        if (!mounted) return

        console.log("Admin check result:", isAdmin)

        if (!isAdmin) {
          setAuthError("You do not have permission to access this page.")
          setLoading(false)
          return
        }

        setIsAuthorized(true)
        console.log("User is admin - loading dashboard stats")
        await loadDashboardStats()
      } catch (error) {
        console.error("Error checking admin access:", error)
        if (mounted) {
          if (error.message === "Auth check timeout") {
            setAuthError("Authentication check timed out. Please try again.")
          } else {
            setAuthError("Error checking permissions. Please try again.")
          }
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    checkAccessAndLoadStats()

    return () => {
      mounted = false
    }
  }, [])

  const loadDashboardStats = async () => {
    try {
      console.log("Loading dashboard statistics")

      // Initialize with default values
      const newStats = {
        orders: {
          total: 0,
          pending: 0,
          processing: 0,
          completed: 0,
        },
        patterns: 0,
        materials: 0,
        edges: 0,
      }

      // Load orders data with error handling
      try {
        const orders = await getAllOrders()
        console.log("Orders loaded:", orders.length)
        newStats.orders = {
          total: orders.length,
          pending: orders.filter((o) => o.status === "pending").length,
          processing: orders.filter((o) => ["processing", "in_progress"].includes(o.status)).length,
          completed: orders.filter((o) => ["delivered", "shipped"].includes(o.status)).length,
        }
      } catch (error) {
        console.error("Error loading orders:", error)
      }

      // Load patterns with error handling
      try {
        const patterns = await getAllPatterns()
        console.log("Patterns loaded:", patterns.length)
        newStats.patterns = patterns.length
      } catch (error) {
        console.error("Error loading patterns:", error)
      }

      // Load materials with error handling
      try {
        const materials = await getAllWoodMaterials()
        console.log("Materials loaded:", materials.length)
        newStats.materials = materials.length
      } catch (error) {
        console.error("Error loading materials:", error)
      }

      // Load edge options with error handling
      try {
        const edges = await getAllEdgeOptions()
        console.log("Edge options loaded:", edges.length)
        newStats.edges = edges.length
      } catch (error) {
        console.error("Error loading edge options:", error)
      }

      setStats(newStats)
      console.log("Dashboard statistics loaded successfully")
    } catch (error) {
      console.error("Error loading dashboard statistics:", error)
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 sm:p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-500" />
          <p>Checking authentication status...</p>
        </div>
      </div>
    )
  }

  if (authError || !isAuthorized) {
    return (
      <div className="container mx-auto p-4 sm:p-6">
        <div className="bg-red-50 border-l-4 border-red-500 p-4 my-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <XCircle className="h-5 w-5 text-red-500" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{authError || "You do not have permission to access this page."}</p>
              <div className="mt-2">
                <Button variant="outline" size="sm" onClick={() => router.push("/")}>
                  Go Home
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 sm:p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">
          Welcome to the Furniture Builder admin dashboard. Manage your products, orders, and more.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center">
              <Package className="h-5 w-5 mr-2 text-blue-500" />
              Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-3xl font-bold">{stats.orders.total}</div>
                <p className="text-sm text-gray-500">Total orders</p>
              </div>
              <div className="flex space-x-2">
                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 hover:bg-yellow-50">
                  {stats.orders.pending} Pending
                </Badge>
                <Badge variant="outline" className="bg-blue-50 text-blue-700 hover:bg-blue-50">
                  {stats.orders.processing} Processing
                </Badge>
              </div>
            </div>
          </CardContent>
          <CardFooter className="pt-0">
            <Button variant="ghost" size="sm" className="w-full" asChild>
              <Link href="/admin/orders">
                Manage Orders
                <ChevronRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center">
              <Grid3X3 className="h-5 w-5 mr-2 text-purple-500" />
              Materials
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.materials}</div>
            <p className="text-sm text-gray-500">Wood materials in catalog</p>
          </CardContent>
          <CardFooter className="pt-0">
            <Button variant="ghost" size="sm" className="w-full" asChild>
              <Link href="/admin/materials">
                Manage Materials
                <ChevronRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center">
              <Scissors className="h-5 w-5 mr-2 text-green-500" />
              Edge Options
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.edges}</div>
            <p className="text-sm text-gray-500">Edge finishes available</p>
          </CardContent>
          <CardFooter className="pt-0">
            <Button variant="ghost" size="sm" className="w-full" asChild>
              <Link href="/admin/edges">
                Manage Edges
                <ChevronRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center">
              <SwatchBook className="h-5 w-5 mr-2 text-amber-500" />
              Patterns
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.patterns}</div>
            <p className="text-sm text-gray-500">Patterns and finishes</p>
          </CardContent>
          <CardFooter className="pt-0">
            <Button variant="ghost" size="sm" className="w-full" asChild>
              <Link href="/admin/patterns">
                Manage Patterns
                <ChevronRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and actions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/admin/orders?tab=pending">
                  <Package className="h-4 w-4 mr-2" />
                  View Pending Orders
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/admin/materials">
                  <Grid3X3 className="h-4 w-4 mr-2" />
                  Add New Material
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/admin/edges">
                  <Scissors className="h-4 w-4 mr-2" />
                  Manage Edge Options
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/admin/patterns">
                  <SwatchBook className="h-4 w-4 mr-2" />
                  Manage Patterns
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Information</CardTitle>
            <CardDescription>System stats and settings</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="text-sm font-medium">Application Version</span>
                <span className="text-sm">1.0.0</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="text-sm font-medium">Last Database Backup</span>
                <span className="text-sm">Never</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b">
                <span className="text-sm font-medium">Storage Usage</span>
                <span className="text-sm">Unknown</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">API Status</span>
                <Badge variant="outline" className="bg-green-50 text-green-700">
                  Operational
                </Badge>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="outline" className="w-full" asChild>
              <Link href="/admin/system">
                <Settings className="h-4 w-4 mr-2" />
                System Settings
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>

      <div className="mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
            <CardDescription>View the most recent orders</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.orders.total > 0 ? (
              <div className="text-center py-6">
                <Button asChild>
                  <Link href="/admin/orders">View All Orders</Link>
                </Button>
              </div>
            ) : (
              <div className="text-center py-6 text-gray-500">
                <Package className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                <p>No orders have been placed yet.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
