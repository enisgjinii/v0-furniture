"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "@/hooks/use-toast"
import { Search, MoreVertical, Package, Wrench, Zap, Edit, Trash2, Plus } from "lucide-react"
import { getHardwareComponents, updateInventory, deleteHardwareComponent } from "@/utils/hardware-components-service"

interface HardwareComponent {
  id: string
  name: string
  type: "hinge" | "handle" | "drawer_slide" | "other"
  description: string | null
  price: number | null
  inventory_count: number | null
  image_url: string | null
  created_at: string
  updated_at: string
}

export default function OperatorComponentsPage() {
  const [components, setComponents] = useState<HardwareComponent[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedType, setSelectedType] = useState<string>("all")

  useEffect(() => {
    loadComponents()
  }, [])

  const loadComponents = async () => {
    try {
      setLoading(true)
      const data = await getHardwareComponents()
      setComponents(data as HardwareComponent[])
    } catch (error) {
      console.error("Error loading components:", error)
      toast({
        title: "Error",
        description: "Failed to load hardware components",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateInventory = async (componentId: string, newCount: number) => {
    try {
      const success = await updateInventory(componentId, newCount)
      if (success) {
        setComponents((prev) =>
          prev.map((comp) => (comp.id === componentId ? { ...comp, inventory_count: newCount } : comp)),
        )
        toast({
          title: "Success",
          description: "Inventory updated successfully",
        })
      } else {
        throw new Error("Update failed")
      }
    } catch (error) {
      console.error("Error updating inventory:", error)
      toast({
        title: "Error",
        description: "Failed to update inventory",
        variant: "destructive",
      })
    }
  }

  const handleDeleteComponent = async (componentId: string) => {
    try {
      const success = await deleteHardwareComponent(componentId)
      if (success) {
        setComponents((prev) => prev.filter((comp) => comp.id !== componentId))
        toast({
          title: "Success",
          description: "Component deleted successfully",
        })
      } else {
        throw new Error("Delete failed")
      }
    } catch (error) {
      console.error("Error deleting component:", error)
      toast({
        title: "Error",
        description: "Failed to delete component",
        variant: "destructive",
      })
    }
  }

  const handleDeleteAllComponents = async () => {
    try {
      setLoading(true)

      // Delete all components one by one
      const deletePromises = components.map((component) => deleteHardwareComponent(component.id))
      const results = await Promise.allSettled(deletePromises)

      // Count successful deletions
      const successCount = results.filter((result) => result.status === "fulfilled" && result.value === true).length
      const failCount = results.length - successCount

      // Clear the components list
      setComponents([])

      toast({
        title: "Bulk Delete Complete",
        description: `Successfully deleted ${successCount} components${failCount > 0 ? `, ${failCount} failed` : ""}`,
        variant: successCount === results.length ? "default" : "destructive",
      })
    } catch (error) {
      console.error("Error deleting all components:", error)
      toast({
        title: "Error",
        description: "Failed to delete all components",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    const target = e.target as HTMLImageElement
    target.src = "/placeholder.svg?height=100&width=100&text=No+Image"
  }

  const filteredComponents = components.filter((component) => {
    const matchesSearch =
      component.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (component.description || "").toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = selectedType === "all" || (component.type || "other") === selectedType
    return matchesSearch && matchesType
  })

  const getTypeIcon = (type: string) => {
    if (!type) return <Package className="h-4 w-4" />
    switch (type) {
      case "hinge":
        return <Wrench className="h-4 w-4" />
      case "handle":
        return <Package className="h-4 w-4" />
      case "drawer_slide":
        return <Zap className="h-4 w-4" />
      default:
        return <Package className="h-4 w-4" />
    }
  }

  const getTypeColor = (type: string) => {
    if (!type) return "bg-gray-100 text-gray-800"
    switch (type) {
      case "hinge":
        return "bg-blue-100 text-blue-800"
      case "handle":
        return "bg-green-100 text-green-800"
      case "drawer_slide":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getInventoryStatus = (count: number | null) => {
    const inventory = count || 0
    if (inventory === 0) return { color: "bg-red-100 text-red-800", text: "Out of Stock" }
    if (inventory < 10) return { color: "bg-yellow-100 text-yellow-800", text: "Low Stock" }
    return { color: "bg-green-100 text-green-800", text: "In Stock" }
  }

  const componentsByType = {
    all: filteredComponents,
    hinge: filteredComponents.filter((c) => (c.type || "other") === "hinge"),
    handle: filteredComponents.filter((c) => (c.type || "other") === "handle"),
    drawer_slide: filteredComponents.filter((c) => (c.type || "other") === "drawer_slide"),
    other: filteredComponents.filter((c) => (c.type || "other") === "other"),
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading components...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Hardware Components</h1>
          <p className="text-gray-600">Manage hardware component inventory</p>
        </div>
        <div className="flex gap-2">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete All
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete All Components</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete ALL {components.length} hardware components? This action cannot be
                  undone and will permanently remove all component data from the database.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeleteAllComponents} className="bg-red-600 hover:bg-red-700">
                  Delete All Components
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Component
          </Button>
        </div>
      </div>

      <div className="flex gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search components..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <Tabs value={selectedType} onValueChange={setSelectedType} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all">All ({componentsByType.all.length})</TabsTrigger>
          <TabsTrigger value="hinge">Hinges ({componentsByType.hinge.length})</TabsTrigger>
          <TabsTrigger value="handle">Handles ({componentsByType.handle.length})</TabsTrigger>
          <TabsTrigger value="drawer_slide">Slides ({componentsByType.drawer_slide.length})</TabsTrigger>
          <TabsTrigger value="other">Other ({componentsByType.other.length})</TabsTrigger>
        </TabsList>

        {Object.entries(componentsByType).map(([type, typeComponents]) => (
          <TabsContent key={type} value={type} className="mt-6">
            {typeComponents.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Package className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No components found</h3>
                  <p className="text-gray-600 text-center">
                    {searchTerm ? "No components match your search criteria." : "No hardware components available."}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {typeComponents.map((component) => {
                  const inventoryStatus = getInventoryStatus(component.inventory_count)
                  return (
                    <Card key={component.id} className="overflow-hidden">
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-2">
                            {getTypeIcon(component.type)}
                            <CardTitle className="text-lg">{component.name}</CardTitle>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Component</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete "{component.name}"? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteComponent(component.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <div className="flex gap-2">
                          <Badge className={getTypeColor(component.type)}>
                            {(component.type || "unknown").replace("_", " ")}
                          </Badge>
                          <Badge className={inventoryStatus.color}>{inventoryStatus.text}</Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {component.image_url && (
                            <div className="aspect-square w-full bg-gray-100 rounded-lg overflow-hidden">
                              <img
                                src={component.image_url || "/placeholder.svg"}
                                alt={component.name}
                                className="w-full h-full object-cover"
                                onError={handleImageError}
                              />
                            </div>
                          )}

                          {component.description && (
                            <CardDescription className="text-sm">{component.description}</CardDescription>
                          )}

                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm text-gray-600">Price</p>
                              <p className="font-semibold">${(component.price || 0).toFixed(2)}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Inventory</p>
                              <p className="font-semibold">{component.inventory_count || 0} units</p>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <Input
                              type="number"
                              placeholder="New count"
                              className="flex-1"
                              onKeyPress={(e) => {
                                if (e.key === "Enter") {
                                  const target = e.target as HTMLInputElement
                                  const newCount = Number.parseInt(target.value)
                                  if (!isNaN(newCount) && newCount >= 0) {
                                    handleUpdateInventory(component.id, newCount)
                                    target.value = ""
                                  }
                                }
                              }}
                            />
                            <Button
                              size="sm"
                              onClick={(e) => {
                                const input = e.currentTarget.parentElement?.querySelector("input") as HTMLInputElement
                                if (input) {
                                  const newCount = Number.parseInt(input.value)
                                  if (!isNaN(newCount) && newCount >= 0) {
                                    handleUpdateInventory(component.id, newCount)
                                    input.value = ""
                                  }
                                }
                              }}
                            >
                              Update
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
