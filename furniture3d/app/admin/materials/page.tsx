"use client"

import type React from "react"

import { useState, useEffect } from "react"
import {
  getAllWoodMaterials,
  updateWoodMaterial,
  toggleWoodMaterialStatus,
  uploadWoodMaterialImage,
  deleteWoodMaterial,
  type WoodMaterial,
  type WoodMaterialInput,
  type Dimension,
} from "@/utils/wood-materials-service"
import { hasRole } from "@/utils/role-utils"
import Image from "next/image"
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
  RefreshCw,
} from "lucide-react"
import MaterialCreator from "./material-creator"
import MaterialsConnectionTest from "@/components/materials-connection-test"

// Add this right after the imports, before the component
console.log("Materials page loaded")

// Material Types Options
const MATERIAL_TYPES = ["plywood", "mdf", "particleboard", "solid_wood", "melamine", "veneer", "laminate"]

export default function MaterialsManagement() {
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [filter, setFilter] = useState("")
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [activeType, setActiveType] = useState<string | null>(null)
  const [selectedMaterial, setSelectedMaterial] = useState<WoodMaterial | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [formState, setFormState] = useState<WoodMaterialInput>({
    name: "",
    description: "",
    material_type: "plywood",
    available_dimensions: [{ width: 0, height: 0, thickness: 0 }],
    base_price: 0,
    price_per_sqm: 0,
    images: [],
    wait_time_days: 5,
    active: true,
  })
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)

  // Add this right at the beginning of the component function, after the state declarations:
  useEffect(() => {
    console.log("=== Materials Management Component Mounted ===")
    console.log("Environment check:")
    console.log("- SUPABASE_URL:", process.env.NEXT_PUBLIC_SUPABASE_URL ? "Set" : "Not set")
    console.log("- SUPABASE_ANON_KEY:", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "Set" : "Not set")
  }, [])

  useEffect(() => {
    async function checkAccess() {
      try {
        console.log("=== Checking Access ===")
        const isAdmin = await hasRole("admin")
        console.log("User is admin:", isAdmin)
        setIsAuthorized(isAdmin)

        if (isAdmin) {
          await loadMaterials()
        }
      } catch (error) {
        console.error("Error checking access:", error)
        setLoadError(`Access check failed: ${error instanceof Error ? error.message : "Unknown error"}`)
      } finally {
        setLoading(false)
      }
    }

    checkAccess()
  }, [])

  // Update the loadMaterials function to add more debugging:
  async function loadMaterials() {
    try {
      console.log("=== Loading Materials ===")
      setLoadError(null)

      const woodMaterials = await getAllWoodMaterials(true)
      console.log("Loaded materials:", woodMaterials)
      console.log("Number of materials:", woodMaterials.length)

      setMaterials(woodMaterials)

      if (woodMaterials.length === 0) {
        setLoadError("No materials found in the patterns table. Try adding some materials first.")
      }
    } catch (error) {
      console.error("Error loading materials:", error)
      const errorMessage = error instanceof Error ? error.message : "Unknown error"
      setLoadError(`Failed to load materials: ${errorMessage}`)
      toast({
        title: "Error loading materials",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  // Handle input changes for form
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target

    // Handle numeric values
    if (name === "base_price" || name === "price_per_sqm" || name === "wait_time_days") {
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

  // Handle dimension changes in form
  const handleDimensionChange = (index: number, field: keyof Dimension, value: string) => {
    const numValue = Number.parseFloat(value) || 0

    setFormState((prev) => {
      const newDimensions = [...(prev.available_dimensions || [])]

      if (!newDimensions[index]) {
        newDimensions[index] = { width: 0, height: 0, thickness: 0 }
      }

      newDimensions[index] = {
        ...newDimensions[index],
        [field]: numValue,
      }

      return {
        ...prev,
        available_dimensions: newDimensions,
      }
    })
  }

  // Add a new dimension row
  const addDimension = () => {
    setFormState((prev) => ({
      ...prev,
      available_dimensions: [...(prev.available_dimensions || []), { width: 0, height: 0, thickness: 0 }],
    }))
  }

  // Remove a dimension row
  const removeDimension = (index: number) => {
    setFormState((prev) => {
      const newDimensions = [...(prev.available_dimensions || [])]
      newDimensions.splice(index, 1)

      return {
        ...prev,
        available_dimensions: newDimensions.length > 0 ? newDimensions : [{ width: 0, height: 0, thickness: 0 }], // Keep at least one
      }
    })
  }

  // Handle file selection for image upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setImageFile(e.target.files[0])
    }
  }

  // Upload image for wood material
  const uploadImage = async () => {
    if (!imageFile || !selectedMaterial) return

    try {
      setUploadingImage(true)

      const imageUrl = await uploadWoodMaterialImage(imageFile, selectedMaterial.id)

      if (imageUrl) {
        // Update material with new image URL
        const updatedImages = [...(selectedMaterial.images || []), { url: imageUrl, alt: selectedMaterial.name }]

        // Also set as thumbnail if it's the first image
        const updates: Partial<WoodMaterialInput> = {
          images: updatedImages,
        }

        if (!selectedMaterial.thumbnail_url) {
          updates.thumbnail_url = imageUrl
        }

        await updateWoodMaterial(selectedMaterial.id, updates)

        toast({
          title: "Image uploaded",
          description: "The image was uploaded successfully.",
          variant: "default",
        })

        // Reload materials to get updated data
        await loadMaterials()
      }
    } catch (error) {
      console.error("Error uploading image:", error)
      toast({
        title: "Upload failed",
        description: "Failed to upload the image. Please try again.",
        variant: "destructive",
      })
    } finally {
      setUploadingImage(false)
      setImageFile(null)
    }
  }

  // Reset form to default values
  const resetForm = () => {
    setFormState({
      name: "",
      description: "",
      material_type: "plywood",
      available_dimensions: [{ width: 0, height: 0, thickness: 0 }],
      base_price: 0,
      price_per_sqm: 0,
      images: [],
      wait_time_days: 5,
      active: true,
    })
  }

  // Prepare form for editing material
  const prepareEditForm = (material: WoodMaterial) => {
    setSelectedMaterial(material)
    setFormState({
      name: material.name,
      description: material.description || "",
      material_type: material.material_type,
      available_dimensions:
        material.available_dimensions.length > 0
          ? material.available_dimensions
          : [{ width: 0, height: 0, thickness: 0 }],
      base_price: material.base_price,
      price_per_sqm: material.price_per_sqm,
      images: material.images,
      thumbnail_url: material.thumbnail_url,
      wait_time_days: material.wait_time_days,
      active: material.active,
    })
    setIsEditDialogOpen(true)
  }

  // Toggle material active status
  const toggleMaterialStatus = async (id: string, currentStatus: boolean) => {
    try {
      await toggleWoodMaterialStatus(id, !currentStatus)
      toast({
        title: "Status updated",
        description: `Material ${!currentStatus ? "activated" : "deactivated"} successfully.`,
        variant: "default",
      })
      await loadMaterials()
    } catch (error) {
      console.error("Error toggling material status:", error)
      toast({
        title: "Status update failed",
        description: "Failed to update material status. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Delete material
  const deleteSelectedMaterial = async () => {
    if (!selectedMaterial) return

    try {
      await deleteWoodMaterial(selectedMaterial.id)
      toast({
        title: "Material deleted",
        description: "The material was deleted successfully.",
        variant: "default",
      })
      setIsDeleteDialogOpen(false)
      setSelectedMaterial(null)
      await loadMaterials()
    } catch (error) {
      console.error("Error deleting material:", error)
      toast({
        title: "Deletion failed",
        description: "Failed to delete the material. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Update existing material
  const updateExistingMaterial = async () => {
    if (!selectedMaterial) return

    try {
      await updateWoodMaterial(selectedMaterial.id, formState)
      toast({
        title: "Material updated",
        description: "The material was updated successfully.",
        variant: "default",
      })
      setIsEditDialogOpen(false)
      await loadMaterials()
    } catch (error) {
      console.error("Error updating material:", error)
      toast({
        title: "Update failed",
        description: "Failed to update the material. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Filter materials based on search text and type
  const filteredMaterials = materials.filter((material) => {
    // Filter by search text
    const matchesSearch =
      material.name.toLowerCase().includes(filter.toLowerCase()) ||
      (material.description || "").toLowerCase().includes(filter.toLowerCase())

    // Filter by material type
    const matchesType = !activeType || material.material_type === activeType

    return matchesSearch && matchesType
  })

  // Get unique material types for filtering
  const materialTypes = Array.from(new Set(materials.map((material) => material.material_type)))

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
        <h1 className="text-2xl font-semibold">Wood Materials Management</h1>

        <div className="flex gap-2">
          <Button variant="outline" onClick={loadMaterials} disabled={loading}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <MaterialCreator onMaterialCreated={loadMaterials} />
        </div>
      </div>

      {/* Error Display */}
      {loadError && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
          <div className="flex">
            <div className="flex-shrink-0">
              <AlertCircle className="h-5 w-5 text-red-500" />
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{loadError}</p>
            </div>
          </div>
        </div>
      )}

      {/* Connection Test - only show if no materials and there's an error */}
      {materials.length === 0 && loadError && (
        <div className="mb-8">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Connection Diagnostics</h2>
          <MaterialsConnectionTest />
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Total Materials</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{materials.length}</div>
            <p className="text-sm text-gray-500 mt-1">Materials in catalog</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Active Materials</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{materials.filter((m) => m.active).length}</div>
            <p className="text-sm text-gray-500 mt-1">Available for customers</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Material Types</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-indigo-600">{materialTypes.length}</div>
            <p className="text-sm text-gray-500 mt-1">Different material categories</p>
          </CardContent>
        </Card>
      </div>

      {/* Diagnostic Section - only show if no materials found */}
      {/* {materials.length === 0 && !loading && (
        <div className="mb-8">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Connection Diagnostics</h2>
          <SupabaseDiagnostic />
        </div>
      )} */}

      {/* Materials Table */}
      <div className="bg-white shadow rounded-lg">
        <div className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200">
          <div>
            <h2 className="text-lg font-medium text-gray-900">Wood Materials</h2>
            <p className="text-sm text-gray-500 mt-1">Manage wood materials and their pricing</p>
          </div>

          <div className="mt-4 sm:mt-0 flex flex-col sm:flex-row gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search materials..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10 max-w-xs"
              />
            </div>

            <Select
              value={activeType || "all"}
              onValueChange={(value) => setActiveType(value === "all" ? null : value)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {materialTypes.map((type) => (
                  <SelectItem key={type} value={type} className="capitalize">
                    {type.replace("_", " ").replace("-", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]"></TableHead>
                <TableHead className="w-[250px]">Material Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Finish Type</TableHead>
                <TableHead>Price Factor</TableHead>
                <TableHead>Base Price</TableHead>
                <TableHead>Price/m²</TableHead>
                {/* <TableHead className="text-center">Wait Time</TableHead>
                <TableHead className="text-center">Dimensions</TableHead> */}
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMaterials.map((material) => (
                <TableRow key={material.id}>
                  <TableCell>
                    {material.thumbnail_url ? (
                      <div className="relative h-10 w-10 rounded overflow-hidden">
                        <Image
                          src={material.thumbnail_url || "/placeholder.svg"}
                          alt={material.name}
                          width={40}
                          height={40}
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-10 w-10 bg-gray-200 rounded flex items-center justify-center text-gray-500 text-xs">
                        No img
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">{material.name}</TableCell>
                  <TableCell className="capitalize">{material.category.replace("-", " ")}</TableCell>
                  <TableCell className="capitalize">{material.finish_type}</TableCell>
                  <TableCell>{material.price_factor}x</TableCell>
                  <TableCell>${material.base_price.toFixed(2)}</TableCell>
                  <TableCell>${material.price_per_sqm.toFixed(2)}/m²</TableCell>
                  {/* <TableCell className="text-center">{material.wait_time_days} days</TableCell>
                  <TableCell className="text-center">{material.available_dimensions.length}</TableCell> */}
                  <TableCell className="text-center">
                    <Badge
                      className={
                        material.active
                          ? "bg-green-100 text-green-800 hover:bg-green-100"
                          : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                      }
                    >
                      {material.active ? "Active" : "Inactive"}
                    </Badge>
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
                        <DropdownMenuItem onClick={() => prepareEditForm(material)}>
                          <Edit className="mr-2 h-4 w-4" />
                          <span>Edit</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedMaterial(material)
                            setIsDeleteDialogOpen(true)
                          }}
                          className="text-red-600"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          <span>Delete</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => toggleMaterialStatus(material.id, material.active)}>
                          {material.active ? (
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
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedMaterial(material)
                            document.getElementById("image-upload")?.click()
                          }}
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          <span>Upload Image</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    {/* Hidden file input for image upload */}
                    <input
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </TableCell>
                </TableRow>
              ))}

              {filteredMaterials.length === 0 && materials.length === 0 && !loadError && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    <div className="space-y-2">
                      <p className="text-gray-500">No materials found in the database.</p>
                      <p className="text-sm text-gray-400">
                        Try adding a new material using the "Add Material" button.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}

              {filteredMaterials.length === 0 && materials.length > 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-gray-500">
                    No materials found matching your filter criteria.
                    <br />
                    <span className="text-sm">Total materials in database: {materials.length}</span>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Edit Material Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Material</DialogTitle>
            <DialogDescription>Update details for {selectedMaterial?.name}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Material Name</Label>
                <Input id="edit-name" name="name" value={formState.name} onChange={handleInputChange} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-material_type">Material Type</Label>
                <Select
                  name="material_type"
                  value={formState.material_type}
                  onValueChange={(value) => setFormState((prev) => ({ ...prev, material_type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select material type" />
                  </SelectTrigger>
                  <SelectContent>
                    {MATERIAL_TYPES.map((type) => (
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
                <Label htmlFor="edit-base_price">Base Price ($)</Label>
                <Input
                  id="edit-base_price"
                  name="base_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.base_price}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-price_per_sqm">Price per m² ($)</Label>
                <Input
                  id="edit-price_per_sqm"
                  name="price_per_sqm"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.price_per_sqm}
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
                <Label>Available Dimensions</Label>
                <Button type="button" size="sm" variant="outline" onClick={addDimension}>
                  <Plus className="h-3 w-3 mr-2" />
                  Add Size
                </Button>
              </div>

              {formState.available_dimensions.map((dimension, index) => (
                <div key={index} className="grid grid-cols-4 gap-2 items-end p-2 border rounded-md bg-gray-50">
                  <div className="space-y-1">
                    <Label htmlFor={`edit-width-${index}`} className="text-xs">
                      Width (mm)
                    </Label>
                    <Input
                      id={`edit-width-${index}`}
                      type="number"
                      min="0"
                      value={dimension.width}
                      onChange={(e) => handleDimensionChange(index, "width", e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`edit-height-${index}`} className="text-xs">
                      Height (mm)
                    </Label>
                    <Input
                      id={`edit-height-${index}`}
                      type="number"
                      min="0"
                      value={dimension.height}
                      onChange={(e) => handleDimensionChange(index, "height", e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`edit-thickness-${index}`} className="text-xs">
                      Thickness (mm)
                    </Label>
                    <Input
                      id={`edit-thickness-${index}`}
                      type="number"
                      min="0"
                      value={dimension.thickness}
                      onChange={(e) => handleDimensionChange(index, "thickness", e.target.value)}
                    />
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-red-500 hover:text-red-700"
                    onClick={() => removeDimension(index)}
                    disabled={formState.available_dimensions.length <= 1}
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
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={updateExistingMaterial}>Update Material</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this material? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="font-medium">{selectedMaterial?.name}</p>
            <p className="text-sm text-gray-500 mt-1 capitalize">{selectedMaterial?.category?.replace("-", " ")}</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={deleteSelectedMaterial}>
              Delete Material
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Upload Dialog */}
      {imageFile && selectedMaterial && (
        <Dialog open={!!imageFile} onOpenChange={() => setImageFile(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Image</DialogTitle>
              <DialogDescription>Upload an image for {selectedMaterial.name}</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="mb-2">Selected file: {imageFile.name}</p>
              {imageFile.type.startsWith("image/") && (
                <div className="mt-4">
                  <img
                    src={URL.createObjectURL(imageFile) || "/placeholder.svg"}
                    alt="Preview"
                    className="max-h-[200px] mx-auto object-contain"
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setImageFile(null)} disabled={uploadingImage}>
                Cancel
              </Button>
              <Button onClick={uploadImage} disabled={uploadingImage}>
                {uploadingImage ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                    Uploading...
                  </>
                ) : (
                  "Upload Image"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
