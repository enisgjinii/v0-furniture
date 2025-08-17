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
  DialogTrigger,
} from "@/components/ui/dialog"
import { Edit, Trash2, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "@/components/ui/use-toast"
import {
  updateWoodMaterial,
  generateUniqueMaterialId,
  type WoodMaterial,
  type WoodMaterialInput,
  type Dimension,
} from "@/utils/wood-materials-service"

// Material Types Options
const MATERIAL_TYPES = ["plywood", "mdf", "particleboard", "solid_wood", "melamine", "veneer", "laminate"]

interface MaterialEditorProps {
  material: WoodMaterial
  onMaterialUpdated: () => void
}

export default function MaterialEditor({ material, onMaterialUpdated }: MaterialEditorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGeneratingId, setIsGeneratingId] = useState(false)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)

  const initializeDimensions = (dimensions: Dimension[] | undefined): Dimension[] => {
    if (!dimensions || dimensions.length === 0) {
      return [{ width: 2440, height: 1220, thickness: 18, base_price: 50, price_per_sqm: 25, wait_time_days: 5 }]
    }

    return dimensions.map((dim) => ({
      width: dim.width || 2440,
      height: dim.height || 1220,
      thickness: dim.thickness || 18,
      base_price: dim.base_price || 50, // Default to 50 instead of 0
      price_per_sqm: dim.price_per_sqm || 25, // Default to 25 instead of 0
      wait_time_days: dim.wait_time_days || 5, // Default to 5 instead of 0
    }))
  }

  const [formState, setFormState] = useState<WoodMaterialInput>({
    material_id: material.material_id || "",
    name: material.name || "",
    description: material.description || "",
    material_type: material.material_type || "plywood",
    texture_url: material.texture_url || "",
    thumbnail_url: material.thumbnail_url || "",
    images: material.images || [],
    available_dimensions: initializeDimensions(material.available_dimensions),
    active: material.active !== false,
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

  const handleDimensionChange = (index: number, field: keyof Dimension, value: string) => {
    const numValue = Number.parseFloat(value) || 0

    setFormState((prev) => {
      const newDimensions = [...(prev.available_dimensions || [])]

      if (!newDimensions[index]) {
        newDimensions[index] = {
          width: 2440,
          height: 1220,
          thickness: 18,
          base_price: 50,
          price_per_sqm: 25,
          wait_time_days: 5,
        }
      }

      newDimensions[index] = {
        ...newDimensions[index],
        [field]: numValue,
      }

      console.log(`[v0] Dimension ${index} ${field} changed to:`, numValue)
      console.log(`[v0] Updated dimensions:`, newDimensions)

      return {
        ...prev,
        available_dimensions: newDimensions,
      }
    })
  }

  const addDimension = () => {
    console.log("[v0] Adding new dimension")
    setFormState((prev) => {
      const newDimensions = [
        ...(prev.available_dimensions || []),
        { width: 2440, height: 1220, thickness: 18, base_price: 50, price_per_sqm: 25, wait_time_days: 5 },
      ]
      console.log("[v0] New dimensions array:", newDimensions)
      return {
        ...prev,
        available_dimensions: newDimensions,
      }
    })
  }

  // Remove a dimension row
  const removeDimension = (index: number) => {
    setFormState((prev) => {
      const newDimensions = [...(prev.available_dimensions || [])]
      newDimensions.splice(index, 1)

      return {
        ...prev,
        available_dimensions:
          newDimensions.length > 0
            ? newDimensions
            : [{ width: 2440, height: 1220, thickness: 18, base_price: 50, price_per_sqm: 25, wait_time_days: 5 }],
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

  // Reset form to material values
  const resetForm = () => {
    setFormState({
      material_id: material.material_id || "",
      name: material.name || "",
      description: material.description || "",
      material_type: material.material_type || "plywood",
      texture_url: material.texture_url || "",
      thumbnail_url: material.thumbnail_url || "",
      images: material.images || [],
      available_dimensions: initializeDimensions(material.available_dimensions),
      active: material.active !== false,
      texture_upload: null,
    })
    setStorageWarning(null)
  }

  // Update material
  const updateMaterial = async () => {
    console.log("MaterialEditor: Update button clicked, formState:", formState)

    if (isSubmitting) {
      console.log("MaterialEditor: Already submitting, ignoring click")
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

      // Validate each dimension has valid pricing
      if (!formState.available_dimensions || formState.available_dimensions.length === 0) {
        throw new Error("At least one dimension is required")
      }

      for (let i = 0; i < formState.available_dimensions.length; i++) {
        const dim = formState.available_dimensions[i]
        if (dim.base_price <= 0) {
          throw new Error(`Base price must be greater than 0 for dimension ${i + 1}`)
        }
        if (dim.price_per_sqm <= 0) {
          throw new Error(`Price per square meter must be greater than 0 for dimension ${i + 1}`)
        }
        if (dim.wait_time_days < 0) {
          throw new Error(`Wait time cannot be negative for dimension ${i + 1}`)
        }
      }

      console.log("MaterialEditor: About to call updateWoodMaterial with:", formState)
      const result = await updateWoodMaterial(material.id, formState)
      console.log("MaterialEditor: Material update result:", result)

      if (!result) {
        throw new Error("Material update failed - no result returned")
      }

      toast({
        title: "Success!",
        description: `Material updated successfully: ${result.name}`,
        variant: "default",
      })

      setIsOpen(false)
      onMaterialUpdated() // Notify parent to reload materials
    } catch (error: any) {
      console.error("MaterialEditor: Error updating material:", error)

      // Check if it's a storage-related error
      if (error.message.includes("storage bucket") || error.message.includes("accessible")) {
        setStorageWarning(error.message)
        toast({
          title: "Storage Issue",
          description: "Material updated but texture upload failed. Please check storage permissions.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Update Failed",
          description: error.message || "Failed to update material. Please try again.",
          variant: "destructive",
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const isFormValid = () => {
    // Check required fields
    if (!formState.material_id.trim() || !formState.name.trim()) {
      return false
    }

    // Check dimensions
    if (!formState.available_dimensions || formState.available_dimensions.length === 0) {
      return false
    }

    // Check each dimension for valid values
    return formState.available_dimensions.every((dim) => {
      return (
        dim.width > 0 &&
        dim.height > 0 &&
        dim.thickness > 0 &&
        dim.base_price > 0 &&
        dim.price_per_sqm > 0 &&
        dim.wait_time_days >= 0
      )
    })
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!isSubmitting) {
          setIsOpen(open)
          if (open) resetForm()
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="flex-1 bg-transparent">
          <Edit className="h-3 w-3 mr-1" />
          Edit
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Material: {material.name}</DialogTitle>
          <DialogDescription>Update material properties and settings.</DialogDescription>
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
            <p className="text-xs text-gray-500">This ID will be used to connect with edge options. Must be unique.</p>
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

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <Label>Available Dimensions</Label>
              <Button type="button" size="sm" variant="outline" onClick={addDimension} disabled={isSubmitting}>
                <Edit className="h-3 w-3 mr-2" />
                Add Size
              </Button>
            </div>

            {formState.available_dimensions?.map((dimension, index) => (
              <div key={index} className="grid grid-cols-2 gap-4 p-4 border rounded-md bg-gray-50">
                {/* Dimension fields */}
                <div className="grid grid-cols-3 gap-2">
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
                </div>

                {/* Pricing fields */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor={`base_price-${index}`} className="text-xs">
                      Base Price (€)
                    </Label>
                    <Input
                      id={`base_price-${index}`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={dimension.base_price}
                      onChange={(e) => handleDimensionChange(index, "base_price", e.target.value)}
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`price_per_sqm-${index}`} className="text-xs">
                      Price per m² (€)
                    </Label>
                    <Input
                      id={`price_per_sqm-${index}`}
                      type="number"
                      min="0"
                      step="0.01"
                      value={dimension.price_per_sqm}
                      onChange={(e) => handleDimensionChange(index, "price_per_sqm", e.target.value)}
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`wait_time_days-${index}`} className="text-xs">
                      Wait Time (days)
                    </Label>
                    <Input
                      id={`wait_time_days-${index}`}
                      type="number"
                      min="0"
                      value={dimension.wait_time_days}
                      onChange={(e) => handleDimensionChange(index, "wait_time_days", e.target.value)}
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                {/* Remove button */}
                <div className="col-span-2 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700"
                    onClick={() => removeDimension(index)}
                    disabled={(formState.available_dimensions?.length || 0) <= 1 || isSubmitting}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Remove Size
                  </Button>
                </div>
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

          {/* Current Texture Display */}
          {material.texture_url && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">Current Texture</Label>
              <div className="w-full h-32 bg-gray-100 rounded-md overflow-hidden">
                <img
                  src={material.texture_url || "/placeholder.svg"}
                  alt={`${material.name} current texture`}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}

          {/* Texture Upload Section */}
          <div className="space-y-4">
            <Label className="text-base font-medium">Update Texture</Label>
            <div className="space-y-2">
              <Label htmlFor="texture-upload" className="text-sm">
                Upload New Texture File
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
          <Button onClick={updateMaterial} disabled={isSubmitting || !isFormValid()}>
            {isSubmitting ? "Updating..." : "Update Material"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
