"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, Loader2, Trash2, Edit, Crown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  getUserConfigurations,
  deleteConfiguration,
  getSupabaseClient,
  type SavedConfiguration,
} from "@/utils/supabase-client"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { toast } from "@/components/ui/use-toast"
import { AdminDesignControls } from "@/components/admin-design-controls"

// Extend the SavedConfiguration type to include admin fields
interface ProjectConfiguration extends Omit<SavedConfiguration, 'furniture_type'> {
  furniture_type?: string
  active?: boolean
  category?: string
  preview_url?: string
}

export default function MyProjectsPage() {
  const [configurations, setConfigurations] = useState<ProjectConfiguration[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [configToDelete, setConfigToDelete] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const supabase = getSupabaseClient()
        const { data } = await supabase.auth.getSession()

        if (!data.session) {
          router.push("/")
          return
        }

        setUser(data.session.user)

        // Check if user is admin
        const { data: roleData } = await supabase
          .from("role_assignments")
          .select(`
            user_roles (
              name
            )
          `)
          .eq("user_id", data.session.user.id)

        const adminRole = roleData?.find((role: any) => role.user_roles?.name === "admin")
        setIsAdmin(!!adminRole)

        await loadConfigurations(!!adminRole)
      } catch (error) {
        console.error("Error checking authentication:", error)
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [router])

  const loadConfigurations = async (userIsAdmin = false) => {
    try {
      setIsLoading(true)

      let configs: SavedConfiguration[]

      if (userIsAdmin) {
        const response = await fetch("/api/admin/designs")
        const result = await response.json()
        configs = result.designs || []
      } else {
        // Regular users see only their own designs
        configs = await getUserConfigurations()
      }

      // Process configurations to add furniture_type if missing
      const processedConfigs = configs.map((config) => {
        const furnitureType =
          config.furniture_type || config.model_config?.type || config.name?.toLowerCase().includes("table")
            ? "table"
            : config.name?.toLowerCase().includes("chair")
              ? "chair"
              : "furniture"

        return {
          ...config,
          furniture_type: furnitureType,
          active: config.active || false,
          category: config.category || "living room",
        } as ProjectConfiguration
      })

      setConfigurations(processedConfigs)
    } catch (error) {
      console.error("Error loading configurations:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteConfig = async () => {
    if (!configToDelete) return

    try {
      setIsDeleting(true)
      await deleteConfiguration(configToDelete)

      setConfigurations((prev) => prev.filter((config) => config.id !== configToDelete))

      toast({
        title: "Design deleted",
        description: "Your design has been deleted successfully.",
      })
    } catch (error) {
      console.error("Error deleting design:", error)
      toast({
        title: "Delete failed",
        description: "There was a problem deleting your design.",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
      setConfigToDelete(null)
    }
  }

  const confirmDelete = (id: string) => {
    setConfigToDelete(id)
  }

  const handleAdminUpdate = (designId: string, active: boolean, category: string) => {
    setConfigurations((prev) =>
      prev.map((config) => (config.id === designId ? { ...config, active, category } : config)),
    )
  }

  const renderProjectCard = (config: ProjectConfiguration) => {
    const furnitureType = config.furniture_type || "furniture"
    const firstLetter = (furnitureType.charAt(0) || "F").toUpperCase()
    const displayName = furnitureType.charAt(0).toUpperCase() + furnitureType.slice(1)

    return (
      <Card key={config.id} className="overflow-hidden hover:shadow-md transition-shadow">
        <div className="aspect-square relative bg-gray-100 flex items-center justify-center">
          {config.preview_url ? (
            <img
              src={config.preview_url || "/placeholder.svg"}
              alt={config.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: "#F0F0F0" }}>
              <div className="text-4xl font-bold text-gray-400 opacity-50">{firstLetter}</div>
            </div>
          )}

          {isAdmin && (
            <div className="absolute top-2 left-2">
              <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-700">
                <Crown className="h-3 w-3 mr-1" />
                Admin View
              </Badge>
            </div>
          )}

          {isAdmin && (
            <div className="absolute top-2 right-2">
              <Badge variant={config.active ? "default" : "secondary"} className="text-xs">
                {config.active ? "In Gallery" : "Hidden"}
              </Badge>
            </div>
          )}
        </div>

        <CardContent className="p-4">
          <h3 className="font-semibold text-lg">{config.name}</h3>
          <div className="flex justify-between items-center mt-2">
            <div className="text-sm text-gray-600">{displayName}</div>
            <div className="text-sm text-gray-500">
              {config.created_at ? new Date(config.created_at).toLocaleDateString() : "Recently"}
            </div>
          </div>

          {isAdmin && (
            <div className="mt-2">
              <Badge variant="outline" className="text-xs">
                {config.category}
              </Badge>
            </div>
          )}

          {isAdmin && config.id && (
            <div className="mt-4">
              <AdminDesignControls
                designId={config.id}
                currentActive={config.active || false}
                currentCategory={config.category || "living room"}
                onUpdate={handleAdminUpdate}
              />
            </div>
          )}

          <div className="mt-4 flex justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => confirmDelete(config.id || "")}
              className="text-red-500 hover:text-red-700 hover:bg-red-50"
              disabled={!config.id}
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Delete
            </Button>

            <Button asChild size="sm">
              <Link href={`/builder?config=${config.id}`}>
                <Edit className="h-4 w-4 mr-1" />
                Edit Design
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (isLoading) {
    return (
      <div className="container py-12 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="container py-8 md:py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">{isAdmin ? "All Designs (Admin)" : "My Projects"}</h1>
          <p className="text-gray-600">
            {isAdmin
              ? "Manage all furniture designs and control gallery visibility"
              : "View and manage your saved furniture designs"}
          </p>
        </div>
        <Button asChild className="bg-black text-white hover:bg-black/90">
          <Link href="/builder">
            Create New Design
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>

      {configurations.length === 0 ? (
        <div className="text-center py-16 bg-gray-50 rounded-lg">
          <h2 className="text-xl font-semibold mb-2">{isAdmin ? "No designs found" : "No saved designs yet"}</h2>
          <p className="text-gray-500 mb-6">
            {isAdmin
              ? "No furniture designs have been created yet."
              : "Start creating your custom furniture to see your designs here."}
          </p>
          <Button asChild>
            <Link href="/builder">Start Designing</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {configurations.map((config) => renderProjectCard(config))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!configToDelete} onOpenChange={(open) => !open && setConfigToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete your saved design. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfig}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isDeleting ? "Deleting..." : "Delete Design"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
