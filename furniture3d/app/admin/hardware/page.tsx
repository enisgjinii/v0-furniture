"use client"

import type React from "react"

import { useState, useEffect } from "react"
import {
  getAllHardwareComponents,
  updateHardwareComponent,
  toggleHardwareComponentStatus,
  uploadHardwareComponentImage,
  uploadHardwareComponentModel,
  deleteHardwareComponent,
  type HardwareComponent,
  type HardwareComponentInput,
} from "@/utils/hardware-components-service"
import { hasRole } from "@/utils/role-utils"
import Image from "next/image"
import ComponentCreator from "./component-creator"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { toast } from "@/components/ui/use-toast"
import {
  AlertCircle,
  MoreVertical,
  Search,
  Plus,
  Edit,
  Trash2,
  Upload,
  CheckCircle,
  XCircle,
  CodeIcon,
  ImageIcon,
} from "lucide-react"

// Hardware Component Types
const COMPONENT_TYPES = ["handle", "hinge", "slider", "leg", "drawer", "hanging_rod", "knob", "shelf_support", "other"]

export default function HardwareManagement() {
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [components, setComponents] = useState<HardwareComponent[]>([])
  const [filter, setFilter] = useState("")
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)
  const [activeTab, setActiveTab] = useState("all")
  const [selectedComponent, setSelectedComponent] = useState<HardwareComponent | null>(null)
  const [uploadType, setUploadType] = useState<"image" | "model">("image")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [formState, setFormState] = useState<HardwareComponentInput>({
    name: "",
    description: "",
    type: "handle",
    specifications: {},
    price: 0,
    inventory_count: 0,
    wait_time_days: 5,
    active: true,
    images: [],
  })

  useEffect(() => {
    async function checkAccess() {
      const isAdmin = await hasRole("admin")
      setIsAuthorized(isAdmin)

      if (isAdmin) {
        await loadComponents()
      }

      setLoading(false)
    }

    checkAccess()
  }, [])

  async function loadComponents() {
    try {
      // Load all hardware components, including inactive ones
      const hardwareComponents = await getAllHardwareComponents(true)
      setComponents(hardwareComponents)
    } catch (error) {
      console.error("Error loading hardware components:", error)
      toast({
        title: "Error loading components",
        description: "Failed to load hardware components. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Handle input changes for form - used for edit dialog
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target

    // Handle numeric values
    if (name === "price" || name === "inventory_count" || name === "wait_time_days") {
      const numValue = Number.parseFloat(value) || 0
      setFormState((prev) => ({
        ...prev,
        [name]: numValue,
      }))
    } else {
      setFormState((prev) => ({
        ...prev,
        [name]: value,
      }))
    }
  }

  // Handle switch toggle for active status
  const handleActiveToggle = (checked: boolean) => {
    setFormState((prev) => ({
      ...prev,
      active: checked,
    }))
  }

  // Handle specification changes
  const handleSpecChange = (key: string, value: string) => {
    setFormState((prev) => ({
      ...prev,
      specifications: {
        ...prev.specifications,
        [key]: value,
      },
    }))
  }

  // Add a new specification field
  const addSpecification = () => {
    const newKey = `spec_${Object.keys(formState.specifications || {}).length + 1}`

    setFormState((prev) => ({
      ...prev,
      specifications: {
        ...prev.specifications,
        [newKey]: "",
      },
    }))
  }

  // Remove a specification field
  const removeSpecification = (key: string) => {
    setFormState((prev) => {
      const newSpecs = { ...prev.specifications }
      delete newSpecs[key]

      return {
        ...prev,
        specifications: newSpecs,
      }
    })
  }

  // Handle file selection for uploads
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      console.log("File selected:", file.name, file.type, file.size)
      setSelectedFile(file)
      setIsUploadDialogOpen(true)
    }
  }

  // Open upload dialog for specific component and type
  const openUploadDialog = (component: HardwareComponent, type: "image" | "model") => {
    console.log("Opening upload dialog for:", component.name, type)
    setSelectedComponent(component)
    setUploadType(type)
    setSelectedFile(null)

    // Create a temporary file input and trigger it
    const input = document.createElement("input")
    input.type = "file"

    if (type === "image") {
      input.accept = "image/*"
    } else {
      input.accept = ".glb,.gltf,.obj,.stl,.fbx"
    }

    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        console.log("File selected via dialog:", file.name, file.type)
        setSelectedFile(file)
        setIsUploadDialogOpen(true)
      }
    }

    input.click()
  }

  // Upload file for hardware component
  const uploadFileForComponent = async () => {
    if (!selectedComponent || !selectedFile) {
      toast({
        title: "Upload failed",
        description: "No file selected or component not specified.",
        variant: "destructive",
      })
      return
    }

    try {
      setUploading(true)
      console.log("Starting upload:", {
        component: selectedComponent.name,
        file: selectedFile.name,
        type: uploadType,
        size: selectedFile.size,
      })

      let uploadResult: string | null = null

      if (uploadType === "image") {
        // Validate image file
        if (!selectedFile.type.startsWith("image/")) {
          throw new Error("Please select a valid image file")
        }

        uploadResult = await uploadHardwareComponentImage(selectedFile, selectedComponent.id)

        if (uploadResult) {
          // Update component with new image URL
          const updatedImages = [
            ...(selectedComponent.images || []),
            { url: uploadResult, alt: selectedComponent.name },
          ]

          // Also set as thumbnail if it's the first image
          const updates: Partial<HardwareComponentInput> = {
            images: updatedImages,
          }

          if (!selectedComponent.thumbnail_url) {
            updates.thumbnail_url = uploadResult
          }

          await updateHardwareComponent(selectedComponent.id, updates)

          toast({
            title: "Image uploaded successfully",
            description: `Image uploaded for ${selectedComponent.name}`,
            variant: "default",
          })
        }
      } else {
        // Validate 3D model file
        const validExtensions = [".glb", ".gltf", ".obj", ".stl", ".fbx"]
        const fileExtension = "." + selectedFile.name.split(".").pop()?.toLowerCase()

        if (!validExtensions.includes(fileExtension)) {
          throw new Error("Please select a valid 3D model file (.glb, .gltf, .obj, .stl, .fbx)")
        }

        uploadResult = await uploadHardwareComponentModel(selectedFile, selectedComponent.id)

        if (uploadResult) {
          // Update component with new model URL
          await updateHardwareComponent(selectedComponent.id, {
            model_url: uploadResult,
          })

          toast({
            title: "3D Model uploaded successfully",
            description: `3D model uploaded for ${selectedComponent.name}`,
            variant: "default",
          })
        }
      }

      if (!uploadResult) {
        throw new Error("Upload failed - no URL returned")
      }

      // Reload components to get updated data
      await loadComponents()

      // Close dialog and reset state
      setIsUploadDialogOpen(false)
      setSelectedFile(null)
      setSelectedComponent(null)
    } catch (error) {
      console.error("Error uploading file:", error)
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : `Failed to upload the ${uploadType}. Please try again.`,
        variant: "destructive",
      })
    } finally {
      setUploading(false)
    }
  }

  // Reset form to default values
  const resetForm = () => {
    setFormState({
      name: "",
      description: "",
      type: "handle",
      specifications: {},
      price: 0,
      inventory_count: 0,
      wait_time_days: 5,
      active: true,
      images: [],
    })
  }

  // Prepare form for editing component
  const prepareEditForm = (component: HardwareComponent) => {
    setSelectedComponent(component)
    setFormState({
      name: component.name,
      description: component.description || "",
      type: component.type,
      specifications: component.specifications || {},
      price: component.price,
      inventory_count: component.inventory_count,
      wait_time_days: component.wait_time_days,
      active: component.active,
      images: component.images || [],
      thumbnail_url: component.thumbnail_url,
      model_url: component.model_url,
    })
    setIsEditDialogOpen(true)
  }

  // Toggle component active status
  const toggleComponentStatus = async (id: string, currentStatus: boolean) => {
    try {
      await toggleHardwareComponentStatus(id, !currentStatus)
      toast({
        title: "Status updated",
        description: `Component ${!currentStatus ? "activated" : "deactivated"} successfully.`,
        variant: "default",
      })
      await loadComponents()
    } catch (error) {
      console.error("Error toggling component status:", error)
      toast({
        title: "Status update failed",
        description: "Failed to update component status. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Update existing component
  const updateExistingComponent = async () => {
    if (!selectedComponent) return

    try {
      await updateHardwareComponent(selectedComponent.id, formState)
      toast({
        title: "Component updated",
        description: "The component was updated successfully.",
        variant: "default",
      })
      setIsEditDialogOpen(false)
      await loadComponents()
    } catch (error) {
      console.error("Error updating component:", error)
      toast({
        title: "Update failed",
        description: "Failed to update the component. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Delete component
  const deleteSelectedComponent = async () => {
    if (!selectedComponent) return

    try {
      await deleteHardwareComponent(selectedComponent.id)
      toast({
        title: "Component deleted",
        description: "The component was deleted successfully.",
        variant: "default",
      })
      setIsDeleteDialogOpen(false)
      setSelectedComponent(null)
      await loadComponents()
    } catch (error) {
      console.error("Error deleting component:", error)
      toast({
        title: "Deletion failed",
        description: "Failed to delete the component. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Filter components based on search text and active tab
  const filteredComponents = components.filter((component) => {
    // Filter by search text
    const matchesSearch =
      component.name.toLowerCase().includes(filter.toLowerCase()) ||
      (component.description || "").toLowerCase().includes(filter.toLowerCase())

    // Filter by component type
    const matchesType = activeTab === "all" || component.type === activeTab

    return matchesSearch && matchesType
  })

  // Get unique component types for filtering
  const componentTypes = Array.from(new Set(components.map((component) => component.type)))

  // Format specs to display in the table
  const formatSpecifications = (specs: Record<string, any>) => {
    return Object.entries(specs)
      .map(([key, value]) => `${key.replace("_", " ")}: ${value}`)
      .join(", ")
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="bg-red-50 border-l-4 border-red-500 p-4 my-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <AlertCircle className="h-5 w-5 text-red-500" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">You do not have permission to access this page.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Hardware Components Management</h1>

        <ComponentCreator onComponentCreated={loadComponents} />
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Total Components</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{components.length}</div>
            <p className="text-sm text-gray-500 mt-1">Components in catalog</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Active Components</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{components.filter((c) => c.active).length}</div>
            <p className="text-sm text-gray-500 mt-1">Available for customers</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Component Types</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-indigo-600">{componentTypes.length}</div>
            <p className="text-sm text-gray-500 mt-1">Different component categories</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>With 3D Models</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">{components.filter((c) => c.model_url).length}</div>
            <p className="text-sm text-gray-500 mt-1">Components with 3D models</p>
          </CardContent>
        </Card>
      </div>

      {/* Components Table */}
      <div className="bg-white shadow rounded-lg">
        <div className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200">
          <div>
            <h2 className="text-lg font-medium text-gray-900">Hardware Components</h2>
            <p className="text-sm text-gray-500 mt-1">Manage hardware components and their pricing</p>
          </div>

          <div className="mt-4 sm:mt-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search components..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10 max-w-xs"
              />
            </div>
          </div>
        </div>

        <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="border-b px-6">
            <TabsList className="bg-transparent h-12">
              <TabsTrigger
                value="all"
                className="data-[state=active]:bg-background data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:text-indigo-600 rounded-none px-4 h-12"
              >
                All Types
              </TabsTrigger>

              {componentTypes.map((type) => (
                <TabsTrigger
                  key={type}
                  value={type}
                  className="data-[state=active]:bg-background data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:text-indigo-600 rounded-none px-4 h-12 capitalize"
                >
                  {type.replace("_", " ")}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <TabsContent value={activeTab} className="mt-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px]"></TableHead>
                    <TableHead className="w-[250px]">Component Name</TableHead>
                    {activeTab === "all" && <TableHead>Type</TableHead>}
                    <TableHead>Price</TableHead>
                    <TableHead>Specifications</TableHead>
                    <TableHead className="text-center">Inventory</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-center">3D Model</TableHead>
                    <TableHead className="w-[100px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredComponents.map((component) => (
                    <TableRow key={component.id}>
                      <TableCell>
                        {component.thumbnail_url ? (
                          <div className="relative h-10 w-10 rounded overflow-hidden">
                            <Image
                              src={component.thumbnail_url || "/placeholder.svg"}
                              alt={component.name}
                              width={40}
                              height={40}
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="h-10 w-10 bg-gray-200 rounded flex items-center justify-center text-gray-500">
                            No img
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium">{component.name}</TableCell>
                      {activeTab === "all" && (
                        <TableCell className="capitalize">{component.type.replace("_", " ")}</TableCell>
                      )}
                      <TableCell>${component.price.toFixed(2)}</TableCell>
                      <TableCell>
                        <span className="text-xs text-gray-600 truncate block max-w-[200px]">
                          {formatSpecifications(component.specifications)}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={`font-medium ${
                            component.inventory_count === 0
                              ? "text-red-600"
                              : component.inventory_count < 5
                                ? "text-yellow-600"
                                : "text-green-600"
                          }`}
                        >
                          {component.inventory_count}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          className={
                            component.active
                              ? "bg-green-100 text-green-800 hover:bg-green-100"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                          }
                        >
                          {component.active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {component.model_url ? (
                          <CheckCircle className="h-5 w-5 text-green-500 mx-auto" />
                        ) : (
                          <XCircle className="h-5 w-5 text-gray-300 mx-auto" />
                        )}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                              <span className="sr-only">Open menu</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => prepareEditForm(component)}>
                              <Edit className="mr-2 h-4 w-4" />
                              <span>Edit</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedComponent(component)
                                setIsDeleteDialogOpen(true)
                              }}
                              className="text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              <span>Delete</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => toggleComponentStatus(component.id, component.active)}>
                              {component.active ? (
                                <>
                                  <XCircle className="mr-2 h-4 w-4 text-amber-500" />
                                  <span>Deactivate</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                                  <span>Activate</span>
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => openUploadDialog(component, "image")}>
                              <ImageIcon className="mr-2 h-4 w-4" />
                              <span>Upload Image</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openUploadDialog(component, "model")}>
                              <CodeIcon className="mr-2 h-4 w-4" />
                              <span>Upload 3D Model</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}

                  {filteredComponents.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={activeTab === "all" ? 9 : 8} className="text-center py-8 text-gray-500">
                        No components found matching your filter criteria.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Component Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Component</DialogTitle>
            <DialogDescription>Update details for {selectedComponent?.name}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Component Name</Label>
                <Input id="edit-name" name="name" value={formState.name} onChange={handleInputChange} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-type">Component Type</Label>
                <Select
                  name="type"
                  value={formState.type}
                  onValueChange={(value) => setFormState((prev) => ({ ...prev, type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select component type" />
                  </SelectTrigger>
                  <SelectContent>
                    {COMPONENT_TYPES.map((type) => (
                      <SelectItem key={type} value={type} className="capitalize">
                        {type.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                name="description"
                value={formState.description}
                onChange={handleInputChange}
                className="min-h-[100px]"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-price">Price ($)</Label>
                <Input
                  id="edit-price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.price}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-inventory_count">Inventory</Label>
                <Input
                  id="edit-inventory_count"
                  name="inventory_count"
                  type="number"
                  min="0"
                  value={formState.inventory_count}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-wait_time_days">Wait Time (days)</Label>
                <Input
                  id="edit-wait_time_days"
                  name="wait_time_days"
                  type="number"
                  min="0"
                  value={formState.wait_time_days}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label>Specifications</Label>
                <Button type="button" size="sm" variant="outline" onClick={addSpecification}>
                  <Plus className="h-3 w-3 mr-2" />
                  Add Specification
                </Button>
              </div>

              {Object.entries(formState.specifications || {}).map(([key, value]) => (
                <div key={key} className="grid grid-cols-3 gap-2 items-end p-2 border rounded-md bg-gray-50">
                  <div className="space-y-1">
                    <Label htmlFor={`edit-spec-key-${key}`} className="text-xs">
                      Specification
                    </Label>
                    <Input
                      id={`edit-spec-key-${key}`}
                      value={key}
                      onChange={(e) => {
                        const newValue = formState.specifications[key]
                        removeSpecification(key)
                        handleSpecChange(e.target.value, newValue)
                      }}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`edit-spec-value-${key}`} className="text-xs">
                      Value
                    </Label>
                    <Input
                      id={`edit-spec-value-${key}`}
                      value={value}
                      onChange={(e) => handleSpecChange(key, e.target.value)}
                    />
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-red-500 hover:text-red-700"
                    onClick={() => removeSpecification(key)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="flex items-center space-x-2">
              <Switch id="edit-active" checked={formState.active} onCheckedChange={handleActiveToggle} />
              <Label htmlFor="edit-active">Available for customers</Label>
            </div>

            {formState.model_url && (
              <div className="mt-2">
                <Label className="block mb-2">Current 3D Model</Label>
                <div className="flex items-center">
                  <span className="text-sm text-green-600 font-medium">3D model available</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-4"
                    onClick={() => window.open(formState.model_url, "_blank")}
                  >
                    View Model URL
                  </Button>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={updateExistingComponent}>Update Component</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this component? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="font-medium">{selectedComponent?.name}</p>
            <p className="text-sm text-gray-500 mt-1 capitalize">{selectedComponent?.type.replace("_", " ")}</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={deleteSelectedComponent}>
              Delete Component
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Dialog */}
      <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload {uploadType === "image" ? "Image" : "3D Model"}</DialogTitle>
            <DialogDescription>
              Upload {uploadType === "image" ? "an image" : "a 3D model"} for {selectedComponent?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedFile ? (
              <div className="space-y-4">
                <div className="p-4 border rounded-lg bg-gray-50">
                  <p className="font-medium">Selected file:</p>
                  <p className="text-sm text-gray-600">{selectedFile.name}</p>
                  <p className="text-xs text-gray-500">Size: {(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                  <p className="text-xs text-gray-500">Type: {selectedFile.type || "Unknown"}</p>
                </div>

                {uploadType === "image" && selectedFile.type.startsWith("image/") && (
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2">Preview:</p>
                    <img
                      src={URL.createObjectURL(selectedFile) || "/placeholder.svg"}
                      alt="Preview"
                      className="max-h-[200px] mx-auto object-contain border rounded"
                    />
                  </div>
                )}

                {uploadType === "model" && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
                    <p className="text-sm text-blue-800">
                      <strong>3D Model Upload:</strong> Make sure your file is in a supported format (.glb, .gltf, .obj,
                      .stl, .fbx)
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No file selected</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsUploadDialogOpen(false)
                setSelectedFile(null)
              }}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button onClick={uploadFileForComponent} disabled={uploading || !selectedFile}>
              {uploading ? (
                <>
                  <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload {uploadType === "image" ? "Image" : "3D Model"}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
