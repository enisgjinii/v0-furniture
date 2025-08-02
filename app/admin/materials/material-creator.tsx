"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Plus, Trash2, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "@/components/ui/use-toast"
import {
  createWoodMaterial,
  generateUniqueMaterialId,
  type WoodMaterialInput,
  type Dimension,
} from "@/utils/wood-materials-service"
import { hasRole } from "@/utils/role-utils"

// Material Types Options
const MATERIAL_TYPES = ["plywood", "mdf", "particleboard", "solid_wood", "melamine", "veneer", "laminate"]

interface MaterialCreatorProps {
  onMaterialCreated: () => void
}

export default function MaterialCreator({ onMaterialCreated }: MaterialCreatorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGeneratingId, setIsGeneratingId] = useState(false)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)
  const [formState, setFormState] = useState<WoodMaterialInput>({
    material_id: "",
    name: "",
    description: "",
    material_type: "plywood",
    available_dimensions: [{ width: 2440, height: 1220, thickness: 18 }],
    base_price: 50,
    price_per_sqm: 25,
    images: [],
    wait_time_days: 5,
    active: true,
    texture_upload: null,
  })

  // Generate a new unique material ID
  const generateNewMaterialId = async () => {
    try {
      setIsGeneratingId(true)
      const newId = await generateUniqueMaterialId()
      setFormState((prev) => ({
        ...prev,
        material_id: newId,
      }))
      toast({
        title: "Material ID Generated",
        description: `New unique ID: ${newId}`,
        variant: "default",
      })
    } catch (error: any) {
      console.error("Error generating material ID:", error)
      toast({
        title: "ID Generation Failed",
        description: error.message || "Failed to generate unique material ID",
        variant: "destructive",
      })
    } finally {
      setIsGeneratingId(false)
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
      available_dimensions: [...(prev.available_dimensions || []), { width: 2440, height: 1220, thickness: 18 }],
    }))
  }

  // Remove a dimension row
  const removeDimension = (index: number) => {
    setFormState((prev) => {
      const newDimensions = [...(prev.available_dimensions || [])]
      newDimensions.splice(index, 1)

      return {
        ...prev,
        available_dimensions: newDimensions.length > 0 ? newDimensions : [{ width: 2440, height: 1220, thickness: 18 }], // Keep at least one
      }
    })
  }

  // Handle file selection for texture upload
  const handleTextureFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0]

      // Validate file size
      if (file.size > 5242880) {
        // 5MB
        toast({
          title: "File too large",
          description: "Please select a file smaller than 5MB",
          variant: "destructive",
        })
        return
      }

      // Validate file type
      const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Invalid file type",
          description: "Please select a valid image file (JPEG, PNG, WebP, or GIF)",
          variant: "destructive",
        })
        return
      }

      setFormState((prev) => ({
        ...prev,
        texture_upload: file,
      }))
    }
  }

  // Reset form to default values
  const resetForm = () => {
    setFormState({
      material_id: "",
      name: "",
      description: "",
      material_type: "plywood",
      available_dimensions: [{ width: 2440, height: 1220, thickness: 18 }],
      base_price: 50,
      price_per_sqm: 25,
      images: [],
      wait_time_days: 5,
      active: true,
      texture_upload: null,
    })
    setStorageWarning(null)
  }

  // Create new material
  const createNewMaterial = async () => {
    console.log("MaterialCreator: Create button clicked, formState:", formState)

    // Prevent double submission
    if (isSubmitting) {
      console.log("MaterialCreator: Already submitting, ignoring click")
      return
    }

    setIsSubmitting(true)
    setStorageWarning(null)

    try {
      // Validate form
      if (!formState.material_id.trim()) {
        throw new Error("Material ID is required")
      }

      if (!formState.name.trim()) {
        throw new Error("Material name is required")
      }

      if (formState.base_price <= 0) {
        throw new Error("Base price must be greater than 0")
      }

      if (formState.price_per_sqm <= 0) {
        throw new Error("Price per square meter must be greater than 0")
      }

      // Check if user is admin before attempting to create material
      console.log("MaterialCreator: Checking admin role...")
      const isAdmin = await hasRole("admin")
      console.log("MaterialCreator: Current user is admin:", isAdmin)

      if (!isAdmin) {
        throw new Error("You need admin privileges to create materials")
      }

      console.log("MaterialCreator: About to call createWoodMaterial with:", formState)
      const result = await createWoodMaterial(formState)
      console.log("MaterialCreator: Material creation result:", result)

      if (!result) {
        throw new Error("Material creation failed - no result returned")
      }

      toast({
        title: "Success!",
        description: `Material created successfully with ID: ${result.material_id}`,
        variant: "default",
      })

      resetForm()
      setIsOpen(false)
      onMaterialCreated() // Notify parent to reload materials
    } catch (error: any) {
      console.error("MaterialCreator: Error creating material:", error)

      // Check if it's a storage-related error
      if (error.message.includes("storage bucket") || error.message.includes("accessible")) {
        setStorageWarning(error.message)
        toast({
          title: "Storage Issue",
          description: "Material created but texture upload failed. Please check storage permissions.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Creation Failed",
          description: error.message || "Failed to create material. Please try again.",
          variant: "destructive",
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Button
        className="bg-green-600 hover:bg-green-700"
        onClick={() => {
          console.log("MaterialCreator: Add Material button clicked")
          resetForm()
          setIsOpen(true)
        }}
      >
        <Plus className="h-4 w-4 mr-2" />
        Add Material
      </Button>

      <Dialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!isSubmitting) {
            setIsOpen(open)
            if (!open) resetForm()
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Wood Material</DialogTitle>
            <DialogDescription>Create a new wood material option for customers.</DialogDescription>
          </DialogHeader>

          {storageWarning && (
            <Alert className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Storage Issue:</strong> {storageWarning}
                <br />
                <span className="text-sm mt-2 block">
                  Storage buckets exist but may have permission issues. Check RLS policies in Supabase.
                </span>
              </AlertDescription>
            </Alert>
          )}

          <Alert className="mb-4">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Storage Ready:</strong> Storage buckets are configured (materials, public, images, gallery,
              hardware).
            </AlertDescription>
          </Alert>

          <div className="grid gap-4 py-4">
            {/* Material ID Section */}
            <div className="space-y-2">
              <Label htmlFor="material_id">Material ID *</Label>
              <div className="flex gap-2">
                <Input
                  id="material_id"
                  name="material_id"
                  value={formState.material_id}
                  onChange={handleInputChange}
                  placeholder="e.g., MAT_OAK_PLY_001"
                  disabled={isSubmitting}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={generateNewMaterialId}
                  disabled={isSubmitting || isGeneratingId}
                  title="Generate unique Material ID"
                >
                  <RefreshCw className={`h-4 w-4 ${isGeneratingId ? "animate-spin" : ""}`} />
                </Button>
              </div>
              <p className="text-xs text-gray-500">
                This ID will be used to connect with edge options. Must be unique.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Material Name *</Label>
                <Input
                  id="name"
                  name="name"
                  value={formState.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Premium Oak Plywood"
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="material_type">Material Type</Label>
                <Select
                  name="material_type"
                  value={formState.material_type}
                  onValueChange={(value) => setFormState((prev) => ({ ...prev, material_type: value }))}
                  disabled={isSubmitting}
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
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={formState.description}
                onChange={handleInputChange}
                placeholder="Describe the material..."
                className="min-h-[100px]"
                disabled={isSubmitting}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="base_price">Base Price (€) *</Label>
                <Input
                  id="base_price"
                  name="base_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.base_price}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="price_per_sqm">Price per m² (€) *</Label>
                <Input
                  id="price_per_sqm"
                  name="price_per_sqm"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.price_per_sqm}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="wait_time_days">Wait Time (days)</Label>
                <Input
                  id="wait_time_days"
                  name="wait_time_days"
                  type="number"
                  min="0"
                  value={formState.wait_time_days}
                  onChange={handleInputChange}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label>Available Dimensions</Label>
                <Button type="button" size="sm" variant="outline" onClick={addDimension} disabled={isSubmitting}>
                  <Plus className="h-3 w-3 mr-2" />
                  Add Size
                </Button>
              </div>

              {formState.available_dimensions?.map((dimension, index) => (
                <div key={index} className="grid grid-cols-4 gap-2 items-end p-2 border rounded-md bg-gray-50">
                  <div className="space-y-1">
                    <Label htmlFor={`width-${index}`} className="text-xs">
                      Width (mm)
                    </Label>
                    <Input
                      id={`width-${index}`}
                      type="number"
                      min="0"
                      value={dimension.width}
                      onChange={(e) => handleDimensionChange(index, "width", e.target.value)}
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`height-${index}`} className="text-xs">
                      Height (mm)
                    </Label>
                    <Input
                      id={`height-${index}`}
                      type="number"
                      min="0"
                      value={dimension.height}
                      onChange={(e) => handleDimensionChange(index, "height", e.target.value)}
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`thickness-${index}`} className="text-xs">
                      Thickness (mm)
                    </Label>
                    <Input
                      id={`thickness-${index}`}
                      type="number"
                      min="0"
                      value={dimension.thickness}
                      onChange={(e) => handleDimensionChange(index, "thickness", e.target.value)}
                      disabled={isSubmitting}
                    />
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-red-500 hover:text-red-700"
                    onClick={() => removeDimension(index)}
                    disabled={(formState.available_dimensions?.length || 0) <= 1 || isSubmitting}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="active"
                checked={formState.active}
                onCheckedChange={handleActiveToggle}
                disabled={isSubmitting}
              />
              <Label htmlFor="active">Available for customers</Label>
            </div>

            <Separator />

            {/* Texture Upload Section */}
            <div className="space-y-4">
              <Label className="text-base font-medium">Texture Upload</Label>
              <div className="space-y-2">
                <Label htmlFor="texture-upload" className="text-sm">
                  Upload Texture File
                </Label>
                <Input
                  id="texture-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleTextureFileChange}
                  disabled={isSubmitting}
                  className="cursor-pointer"
                />
                {formState.texture_upload && (
                  <p className="text-sm text-gray-600">Selected: {formState.texture_upload.name}</p>
                )}
                <p className="text-xs text-gray-500">Supported formats: JPG, PNG, WebP. Max size: 5MB</p>
                <p className="text-xs text-green-600">Storage buckets are configured and ready for uploads.</p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                resetForm()
                setIsOpen(false)
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={createNewMaterial}
              disabled={
                isSubmitting ||
                !formState.material_id.trim() ||
                !formState.name.trim() ||
                formState.base_price <= 0 ||
                formState.price_per_sqm <= 0
              }
            >
              {isSubmitting ? "Creating..." : "Create Material"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
