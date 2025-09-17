"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Trash2, Eye, EyeOff, Palette, AlertTriangle, Plus, Edit, ImageIcon } from "lucide-react"
import { toast } from "@/components/ui/use-toast"
import Link from "next/link"
import { createBrowserClient } from "@supabase/ssr"
import type { FinishType } from "@/utils/finish-types-service"

export default function FinishTypesPage() {
  const [finishTypes, setFinishTypes] = useState<FinishType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  // Load finish types from database
  const loadFinishTypes = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data, error } = await supabase.from("finish_types").select("*").order("name")

      if (error) throw error

      setFinishTypes(data || [])
    } catch (err: any) {
      console.error("Error loading finish types:", err)
      setError(err.message || "Failed to load finish types")
      toast({
        title: "Loading Failed",
        description: err.message || "Failed to load finish types",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Toggle finish type active status
  const handleToggleStatus = async (finishTypeId: string, currentStatus: boolean) => {
    try {
      setActionLoading(finishTypeId)

      const { error } = await supabase
        .from("finish_types")
        .update({
          active: !currentStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", finishTypeId)

      if (error) throw error

      toast({
        title: "Status Updated",
        description: `Finish type ${!currentStatus ? "activated" : "deactivated"} successfully`,
        variant: "default",
      })

      await loadFinishTypes()
    } catch (err: any) {
      console.error("Error toggling status:", err)
      toast({
        title: "Update Failed",
        description: err.message || "Failed to update finish type status",
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  // Delete finish type
  const handleDelete = async (finishTypeId: string, finishTypeName: string) => {
    if (!confirm(`Are you sure you want to delete "${finishTypeName}"? This action cannot be undone.`)) {
      return
    }

    try {
      setActionLoading(finishTypeId)

      const { error } = await supabase.from("finish_types").delete().eq("id", finishTypeId)

      if (error) throw error

      toast({
        title: "Finish Type Deleted",
        description: `"${finishTypeName}" has been deleted successfully`,
        variant: "default",
      })

      await loadFinishTypes()
    } catch (err: any) {
      console.error("Error deleting finish type:", err)
      toast({
        title: "Deletion Failed",
        description: err.message || "Failed to delete finish type",
        variant: "destructive",
      })
    } finally {
      setActionLoading(null)
    }
  }

  // Format date for display
  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "N/A"
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(dateString))
  }

  // Load finish types on component mount
  useEffect(() => {
    loadFinishTypes()
  }, [])

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Finish Types Management</h1>
          <p className="text-gray-600 mt-2">Manage finish types for wood materials in the furniture builder</p>
        </div>
        <Link href="/admin/finish-types/create">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Add Finish Type
          </Button>
        </Link>
      </div>

      <Separator />

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Finish Types</CardTitle>
            <Palette className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{finishTypes.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Finish Types</CardTitle>
            <Eye className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{finishTypes.filter((ft) => ft.active).length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">With Images</CardTitle>
            <ImageIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{finishTypes.filter((ft) => ft.image_url).length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Error State */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Error:</strong> {error}
            <Button variant="outline" size="sm" className="ml-4 bg-transparent" onClick={loadFinishTypes}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full mb-4" />
                <div className="space-y-2">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Finish Types Grid */}
      {!loading && !error && (
        <>
          {finishTypes.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Palette className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">No Finish Types Found</h3>
                <p className="text-gray-500 text-center mb-4">
                  Get started by creating your first finish type for the furniture builder.
                </p>
                <Link href="/admin/finish-types/create">
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Finish Type
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {finishTypes.map((finishType) => (
                <Card key={finishType.id} className={`relative ${!finishType.active ? "opacity-60" : ""}`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <CardTitle className="text-lg flex items-center gap-2">
                          {finishType.name}
                          <Badge variant="secondary">{finishType.abbreviation}</Badge>
                        </CardTitle>
                        <CardDescription className="mt-1">{finishType.description || "No description"}</CardDescription>
                      </div>
                      <Badge variant={finishType.active ? "default" : "secondary"}>
                        {finishType.active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Image Preview */}
                    {finishType.image_url ? (
                      <div className="w-full h-32 bg-gray-100 rounded-md overflow-hidden">
                        <img
                          src={finishType.image_url || "/placeholder.svg"}
                          alt={`${finishType.name} finish`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.style.display = "none"
                            target.nextElementSibling?.classList.remove("hidden")
                          }}
                        />
                        <div className="hidden w-full h-full flex items-center justify-center text-gray-400">
                          <ImageIcon className="h-8 w-8" />
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-32 bg-gray-100 rounded-md flex items-center justify-center">
                        <ImageIcon className="h-8 w-8 text-gray-400" />
                      </div>
                    )}

                    {/* Metadata */}
                    <div className="border-t pt-3 space-y-2">
                      <div className="text-xs text-gray-500">
                        <div className="mb-1">Created: {formatDate(finishType.created_at)}</div>
                        <div>Updated: {formatDate(finishType.updated_at)}</div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      <Link href={`/admin/finish-types/edit/${finishType.id}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full bg-transparent">
                          <Edit className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                      </Link>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleStatus(finishType.id, finishType.active)}
                        disabled={actionLoading === finishType.id}
                        className="flex-1"
                      >
                        {actionLoading === finishType.id ? (
                          "Updating..."
                        ) : finishType.active ? (
                          <>
                            <EyeOff className="h-3 w-3 mr-1" />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3 mr-1" />
                            Activate
                          </>
                        )}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(finishType.id, finishType.name)}
                        disabled={actionLoading === finishType.id}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
