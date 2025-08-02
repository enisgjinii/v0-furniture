"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Loader2, Plus, Edit, Trash2, AlertTriangle, CheckCircle, XCircle } from "lucide-react"
import { HardwareModelUpload } from "@/components/admin/hardware-model-upload"

// Types for hardware components
interface HardwareComponent {
  id: string
  name: string
  description: string
  category: string
  manufacturer: string
  model_number: string
  price: number
  stock_quantity: number
  min_stock_level: number
  dimensions: {
    width?: number
    height?: number
    depth?: number
    diameter?: number
  }
  weight?: number
  material: string
  finish: string
  color: string
  installation_notes?: string
  compatibility_notes?: string
  image_url?: string
  model_3d_url?: string
  datasheet_url?: string
  active: boolean
  created_at: string
  updated_at: string
}

interface HardwareFormData {
  name: string
  description: string
  category: string
  manufacturer: string
  model_number: string
  price: number
  stock_quantity: number
  min_stock_level: number
  dimensions: {
    width?: number
    height?: number
    depth?: number
    diameter?: number
  }
  weight?: number
  material: string
  finish: string
  color: string
  installation_notes?: string
  compatibility_notes?: string
  image_url?: string
  model_3d_url?: string
  datasheet_url?: string
  active: boolean
}

const HARDWARE_CATEGORIES = [
  "hinges",
  "handles",
  "knobs",
  "slides",
  "locks",
  "brackets",
  "screws",
  "fasteners",
  "other",
]

const HARDWARE_MATERIALS = ["steel", "stainless_steel", "brass", "aluminum", "zinc", "plastic", "wood", "other"]

const HARDWARE_FINISHES = [
  "chrome",
  "brushed_chrome",
  "nickel",
  "brushed_nickel",
  "brass",
  "antique_brass",
  "black",
  "white",
  "natural",
  "painted",
  "other",
]

export default function HardwarePage() {
  const [components, setComponents] = useState<HardwareComponent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingComponent, setEditingComponent] = useState<HardwareComponent | null>(null)
  const [formData, setFormData] = useState<HardwareFormData>({
    name: "",
    description: "",
    category: "",
    manufacturer: "",
    model_number: "",
    price: 0,
    stock_quantity: 0,
    min_stock_level: 5,
    dimensions: {},
    weight: undefined,
    material: "",
    finish: "",
    color: "",
    installation_notes: "",
    compatibility_notes: "",
    image_url: "",
    model_3d_url: "",
    datasheet_url: "",
    active: true,
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadHardwareComponents()
  }, [])

  const loadHardwareComponents = async () => {
    try {
      setLoading(true)
      setError(null)

      // Mock data for now since we don't have the hardware service implemented yet
      const mockComponents: HardwareComponent[] = [
        {
          id: "1",
          name: "Blum Soft-Close Hinge",
          description: "Premium soft-close cabinet hinge with 110° opening angle",
          category: "hinges",
          manufacturer: "Blum",
          model_number: "71T3550",
          price: 12.5,
          stock_quantity: 150,
          min_stock_level: 20,
          dimensions: {
            width: 35,
            height: 26,
            depth: 14,
          },
          weight: 0.08,
          material: "steel",
          finish: "nickel",
          color: "silver",
          installation_notes: "Requires 35mm hole. Use with Blum mounting plates.",
          compatibility_notes: "Compatible with 16-20mm thick doors",
          image_url: "/placeholder.svg?height=200&width=200",
          model_3d_url: "/placeholder.svg?height=200&width=200",
          active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: "2",
          name: "Modern Bar Handle",
          description: "Sleek stainless steel bar handle for contemporary furniture",
          category: "handles",
          manufacturer: "Generic",
          model_number: "MBH-128",
          price: 8.75,
          stock_quantity: 200,
          min_stock_level: 30,
          dimensions: {
            width: 128,
            height: 12,
            depth: 25,
          },
          weight: 0.15,
          material: "stainless_steel",
          finish: "brushed",
          color: "silver",
          installation_notes: "Center-to-center distance: 128mm",
          compatibility_notes: "Suitable for doors and drawers",
          image_url: "/placeholder.svg?height=200&width=200",
          model_3d_url: null,
          active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: "3",
          name: "Soft-Close Drawer Slide",
          description: "Full extension soft-close drawer slide, 45kg capacity",
          category: "slides",
          manufacturer: "Hettich",
          model_number: "QD-45-500",
          price: 25.0,
          stock_quantity: 80,
          min_stock_level: 15,
          dimensions: {
            width: 500,
            height: 45,
            depth: 12,
          },
          weight: 1.2,
          material: "steel",
          finish: "zinc",
          color: "silver",
          installation_notes: "Requires 12.7mm clearance on each side",
          compatibility_notes: "Maximum drawer weight: 45kg",
          image_url: "/placeholder.svg?height=200&width=200",
          model_3d_url: null,
          active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ]

      setComponents(mockComponents)
    } catch (err) {
      console.error("Error loading hardware components:", err)
      setError(err instanceof Error ? err.message : "Failed to load hardware components")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateComponent = async () => {
    try {
      setSubmitting(true)
      setError(null)

      // Validate required fields
      if (!formData.name || !formData.category || !formData.manufacturer) {
        throw new Error("Please fill in all required fields")
      }

      // Mock creation - in real implementation, this would call the hardware service
      const newComponent: HardwareComponent = {
        id: Date.now().toString(),
        ...formData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }

      setComponents((prev) => [...prev, newComponent])
      setIsCreateDialogOpen(false)
      resetForm()
    } catch (err) {
      console.error("Error creating component:", err)
      setError(err instanceof Error ? err.message : "Failed to create component")
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateComponent = async () => {
    if (!editingComponent) return

    try {
      setSubmitting(true)
      setError(null)

      // Mock update - in real implementation, this would call the hardware service
      const updatedComponent: HardwareComponent = {
        ...editingComponent,
        ...formData,
        updated_at: new Date().toISOString(),
      }

      setComponents((prev) => prev.map((comp) => (comp.id === editingComponent.id ? updatedComponent : comp)))
      setEditingComponent(null)
      resetForm()
    } catch (err) {
      console.error("Error updating component:", err)
      setError(err instanceof Error ? err.message : "Failed to update component")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteComponent = async (id: string) => {
    if (!confirm("Are you sure you want to delete this component?")) return

    try {
      // Mock deletion - in real implementation, this would call the hardware service
      setComponents((prev) => prev.filter((comp) => comp.id !== id))
    } catch (err) {
      console.error("Error deleting component:", err)
      setError(err instanceof Error ? err.message : "Failed to delete component")
    }
  }

  const handleToggleActive = async (id: string, active: boolean) => {
    try {
      // Mock toggle - in real implementation, this would call the hardware service
      setComponents((prev) =>
        prev.map((comp) => (comp.id === id ? { ...comp, active, updated_at: new Date().toISOString() } : comp)),
      )
    } catch (err) {
      console.error("Error toggling component status:", err)
      setError(err instanceof Error ? err.message : "Failed to toggle component status")
    }
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      category: "",
      manufacturer: "",
      model_number: "",
      price: 0,
      stock_quantity: 0,
      min_stock_level: 5,
      dimensions: {},
      weight: undefined,
      material: "",
      finish: "",
      color: "",
      installation_notes: "",
      compatibility_notes: "",
      image_url: "",
      model_3d_url: "",
      datasheet_url: "",
      active: true,
    })
  }

  const startEdit = (component: HardwareComponent) => {
    setEditingComponent(component)
    setFormData({
      name: component.name || "",
      description: component.description || "",
      category: component.category || "",
      manufacturer: component.manufacturer || "",
      model_number: component.model_number || "",
      price: component.price || 0,
      stock_quantity: component.stock_quantity || 0,
      min_stock_level: component.min_stock_level || 5,
      dimensions: component.dimensions || {},
      weight: component.weight,
      material: component.material || "",
      finish: component.finish || "",
      color: component.color || "",
      installation_notes: component.installation_notes || "",
      compatibility_notes: component.compatibility_notes || "",
      image_url: component.image_url || "",
      model_3d_url: component.model_3d_url || "",
      datasheet_url: component.datasheet_url || "",
      active: component.active !== false,
    })
  }

  const getStockStatus = (component: HardwareComponent) => {
    if (component.stock_quantity <= 0) {
      return { status: "out", color: "destructive", icon: XCircle }
    } else if (component.stock_quantity <= component.min_stock_level) {
      return { status: "low", color: "warning", icon: AlertTriangle }
    } else {
      return { status: "good", color: "success", icon: CheckCircle }
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading hardware components...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Hardware Components</h1>
          <p className="text-gray-500 mt-1">Manage furniture hardware inventory and specifications</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="h-4 w-4 mr-2" />
              Add Component
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Hardware Component</DialogTitle>
              <DialogDescription>Create a new hardware component for your furniture inventory</DialogDescription>
            </DialogHeader>
            <HardwareForm
              formData={formData}
              setFormData={setFormData}
              onSubmit={handleCreateComponent}
              submitting={submitting}
              error={error}
            />
          </DialogContent>
        </Dialog>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="list" className="space-y-6">
        <TabsList>
          <TabsTrigger value="list">Component List</TabsTrigger>
          <TabsTrigger value="inventory">Inventory Status</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="list">
          <Card>
            <CardHeader>
              <CardTitle>Hardware Components</CardTitle>
              <CardDescription>Manage your furniture hardware components and their specifications</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Manufacturer</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>3D Model</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {components.map((component) => {
                    const stockStatus = getStockStatus(component)
                    const StockIcon = stockStatus.icon

                    return (
                      <TableRow key={component.id}>
                        <TableCell className="font-medium">{component.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{component.category?.replace("_", " ") || "N/A"}</Badge>
                        </TableCell>
                        <TableCell>{component.manufacturer || "N/A"}</TableCell>
                        <TableCell>{component.model_number || "N/A"}</TableCell>
                        <TableCell>
                          {component.model_3d_url ? (
                            <Badge variant="default">Available</Badge>
                          ) : (
                            <Badge variant="secondary">None</Badge>
                          )}
                        </TableCell>
                        <TableCell>${component.price?.toFixed(2) || "0.00"}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <StockIcon
                              className={`h-4 w-4 ${
                                stockStatus.status === "good"
                                  ? "text-green-500"
                                  : stockStatus.status === "low"
                                    ? "text-yellow-500"
                                    : "text-red-500"
                              }`}
                            />
                            <span>{component.stock_quantity || 0}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={component.active ? "default" : "secondary"}>
                            {component.active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button variant="outline" size="sm" onClick={() => startEdit(component)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleActive(component.id, !component.active)}
                            >
                              {component.active ? <XCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => handleDeleteComponent(component.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inventory">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2 text-green-500" />
                  In Stock
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {components.filter((c) => c.stock_quantity > c.min_stock_level).length}
                </div>
                <p className="text-sm text-gray-500">Components with adequate stock</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <AlertTriangle className="h-5 w-5 mr-2 text-yellow-500" />
                  Low Stock
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {components.filter((c) => c.stock_quantity > 0 && c.stock_quantity <= c.min_stock_level).length}
                </div>
                <p className="text-sm text-gray-500">Components running low</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <XCircle className="h-5 w-5 mr-2 text-red-500" />
                  Out of Stock
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{components.filter((c) => c.stock_quantity <= 0).length}</div>
                <p className="text-sm text-gray-500">Components out of stock</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="categories">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {HARDWARE_CATEGORIES.map((category) => {
              const categoryCount = components.filter((c) => c.category === category).length
              return (
                <Card key={category}>
                  <CardHeader>
                    <CardTitle className="capitalize">{category.replace("_", " ")}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{categoryCount}</div>
                    <p className="text-sm text-gray-500">Components</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={!!editingComponent} onOpenChange={() => setEditingComponent(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Hardware Component</DialogTitle>
            <DialogDescription>Update the hardware component details</DialogDescription>
          </DialogHeader>
          <HardwareForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleUpdateComponent}
            submitting={submitting}
            error={error}
            isEditing={true}
            editingComponent={editingComponent}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Hardware Form Component
interface HardwareFormProps {
  formData: HardwareFormData
  setFormData: (data: HardwareFormData) => void
  onSubmit: () => void
  submitting: boolean
  error: string | null
  isEditing?: boolean
  editingComponent?: HardwareComponent | null
}

function HardwareForm({
  formData,
  setFormData,
  onSubmit,
  submitting,
  error,
  isEditing = false,
  editingComponent,
}: HardwareFormProps) {
  const updateFormData = (field: keyof HardwareFormData, value: any) => {
    setFormData({ ...formData, [field]: value })
  }

  const updateDimensions = (field: keyof HardwareFormData["dimensions"], value: number | undefined) => {
    setFormData({
      ...formData,
      dimensions: { ...formData.dimensions, [field]: value },
    })
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Name *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => updateFormData("name", e.target.value)}
            placeholder="Component name"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category">Category *</Label>
          <Select value={formData.category} onValueChange={(value) => updateFormData("category", value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {HARDWARE_CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>
                  {category.replace("_", " ").charAt(0).toUpperCase() + category.replace("_", " ").slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="manufacturer">Manufacturer *</Label>
          <Input
            id="manufacturer"
            value={formData.manufacturer}
            onChange={(e) => updateFormData("manufacturer", e.target.value)}
            placeholder="Manufacturer name"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="model_number">Model Number</Label>
          <Input
            id="model_number"
            value={formData.model_number}
            onChange={(e) => updateFormData("model_number", e.target.value)}
            placeholder="Model number"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="price">Price ($)</Label>
          <Input
            id="price"
            type="number"
            step="0.01"
            min="0"
            value={formData.price}
            onChange={(e) => updateFormData("price", Number.parseFloat(e.target.value) || 0)}
            placeholder="0.00"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="stock_quantity">Stock Quantity</Label>
          <Input
            id="stock_quantity"
            type="number"
            min="0"
            value={formData.stock_quantity}
            onChange={(e) => updateFormData("stock_quantity", Number.parseInt(e.target.value) || 0)}
            placeholder="0"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="min_stock_level">Minimum Stock Level</Label>
          <Input
            id="min_stock_level"
            type="number"
            min="0"
            value={formData.min_stock_level}
            onChange={(e) => updateFormData("min_stock_level", Number.parseInt(e.target.value) || 0)}
            placeholder="5"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="material">Material</Label>
          <Select value={formData.material} onValueChange={(value) => updateFormData("material", value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select material" />
            </SelectTrigger>
            <SelectContent>
              {HARDWARE_MATERIALS.map((material) => (
                <SelectItem key={material} value={material}>
                  {material.replace("_", " ").charAt(0).toUpperCase() + material.replace("_", " ").slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="finish">Finish</Label>
          <Select value={formData.finish} onValueChange={(value) => updateFormData("finish", value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select finish" />
            </SelectTrigger>
            <SelectContent>
              {HARDWARE_FINISHES.map((finish) => (
                <SelectItem key={finish} value={finish}>
                  {finish.replace("_", " ").charAt(0).toUpperCase() + finish.replace("_", " ").slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="color">Color</Label>
          <Input
            id="color"
            value={formData.color}
            onChange={(e) => updateFormData("color", e.target.value)}
            placeholder="Color description"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="weight">Weight (kg)</Label>
          <Input
            id="weight"
            type="number"
            step="0.01"
            min="0"
            value={formData.weight || ""}
            onChange={(e) => updateFormData("weight", e.target.value ? Number.parseFloat(e.target.value) : undefined)}
            placeholder="0.00"
          />
        </div>
      </div>

      <div className="space-y-4">
        <Label>Dimensions (mm)</Label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label htmlFor="width">Width</Label>
            <Input
              id="width"
              type="number"
              min="0"
              value={formData.dimensions.width || ""}
              onChange={(e) =>
                updateDimensions("width", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="height">Height</Label>
            <Input
              id="height"
              type="number"
              min="0"
              value={formData.dimensions.height || ""}
              onChange={(e) =>
                updateDimensions("height", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="depth">Depth</Label>
            <Input
              id="depth"
              type="number"
              min="0"
              value={formData.dimensions.depth || ""}
              onChange={(e) =>
                updateDimensions("depth", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="diameter">Diameter</Label>
            <Input
              id="diameter"
              type="number"
              min="0"
              value={formData.dimensions.diameter || ""}
              onChange={(e) =>
                updateDimensions("diameter", e.target.value ? Number.parseFloat(e.target.value) : undefined)
              }
              placeholder="0"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => updateFormData("description", e.target.value)}
          placeholder="Component description"
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="installation_notes">Installation Notes</Label>
        <Textarea
          id="installation_notes"
          value={formData.installation_notes}
          onChange={(e) => updateFormData("installation_notes", e.target.value)}
          placeholder="Installation instructions and notes"
          rows={2}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="compatibility_notes">Compatibility Notes</Label>
        <Textarea
          id="compatibility_notes"
          value={formData.compatibility_notes}
          onChange={(e) => updateFormData("compatibility_notes", e.target.value)}
          placeholder="Compatibility information"
          rows={2}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="image_url">Image URL</Label>
          <Input
            id="image_url"
            value={formData.image_url}
            onChange={(e) => updateFormData("image_url", e.target.value)}
            placeholder="https://..."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="model_3d_url">3D Model URL</Label>
          <Input
            id="model_3d_url"
            value={formData.model_3d_url}
            onChange={(e) => updateFormData("model_3d_url", e.target.value)}
            placeholder="https://..."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="datasheet_url">Datasheet URL</Label>
          <Input
            id="datasheet_url"
            value={formData.datasheet_url}
            onChange={(e) => updateFormData("datasheet_url", e.target.value)}
            placeholder="https://..."
          />
        </div>
      </div>

      {/* File Upload Section - only show for existing components */}
      {isEditing && editingComponent && (
        <div className="space-y-4">
          <Label>File Uploads</Label>
          <HardwareModelUpload
            hardware={editingComponent}
            onUploadComplete={(url, type) => {
              if (type === "image") {
                updateFormData("image_url", url)
              } else if (type === "model") {
                updateFormData("model_3d_url", url)
              }
            }}
            onUploadError={(err) => {
              console.error("Upload error:", err)
            }}
          />
        </div>
      )}

      <div className="flex items-center space-x-2">
        <input
          type="checkbox"
          id="active"
          checked={formData.active}
          onChange={(e) => updateFormData("active", e.target.checked)}
          className="rounded"
        />
        <Label htmlFor="active">Active</Label>
      </div>

      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={() => window.location.reload()}>
          Cancel
        </Button>
        <Button type="button" onClick={onSubmit} disabled={submitting}>
          {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {isEditing ? "Update" : "Create"} Component
        </Button>
      </div>
    </div>
  )
}
