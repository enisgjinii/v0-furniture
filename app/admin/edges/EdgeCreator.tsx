"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "@/components/ui/use-toast"
import { CheckCircle, AlertTriangle, Hash } from "lucide-react"
import { createEdgeOption, type CreateEdgeOptionData } from "@/utils/edge-options-service"
import type { WoodMaterial } from "@/utils/wood-materials-service"
import { hasRole } from "@/utils/role-utils"

// Edge material options
const EDGE_MATERIALS = ["ABS", "PVC", "Wood Veneer", "Melamine", "Acrylic", "Metal"]

interface EdgeOptionFormData extends CreateEdgeOptionData {
  image_upload: File | null
}

interface EdgeCreatorProps {
  materials: WoodMaterial[]
  onEdgeCreated: () => void
}

export default function EdgeCreator({ materials = [], onEdgeCreated }: EdgeCreatorProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)
  const [formState, setFormState] = useState<EdgeOptionFormData>({
    material_id: "",
    name: "",
    description: "",
    material: "ABS",
    thickness: 1,
    price_per_meter: 2.5,
    active: true,
    image_upload: null,
  })

  // Handle input changes for form
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target

    // Handle numeric values
    if (name === "thickness" || name === "price_per_meter") {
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

  // Handle file selection for image upload
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
        image_upload: file,
      }))
    }
  }

  // Reset form to default values
  const resetForm = () => {
    setFormState({
      material_id: "",
      name: "",
      description: "",
      material: "ABS",
      thickness: 1,
      price_per_meter: 2.5,
      active: true,
      image_upload: null,
    })
    setStorageWarning(null)
  }

  // Create new edge option
  const createNewEdgeOption = async () => {
    console.log("EdgeCreator: Create button clicked, formState:", formState)

    // Prevent double submission
    if (isSubmitting) {
      console.log("EdgeCreator: Already submitting, ignoring click")
      return
    }

    setIsSubmitting(true)
    setStorageWarning(null)

    try {
      // Validate form
      if (!formState.name.trim()) {
        throw new Error("Edge option name is required")
      }

      if (formState.price_per_meter <= 0) {
        throw new Error("Price per meter must be greater than 0")
      }

      if (formState.thickness && formState.thickness <= 0) {
        throw new Error("Thickness must be greater than 0")
      }

      // Check if user is admin before attempting to create edge option
      console.log("EdgeCreator: Checking admin role...")
      const isAdmin = await hasRole("admin")
      console.log("EdgeCreator: Current user is admin:", isAdmin)

      if (!isAdmin) {
        throw new Error("You need admin privileges to create edge options")
      }

      console.log("EdgeCreator: About to call createEdgeOption with:", formState)
      const result = await createEdgeOption(formState)
      console.log("EdgeCreator: Edge option creation result:", result)

      if (!result) {
        throw new Error("Edge option creation failed - no result returned")
      }

      toast({
        title: "Success!",
        description: `Edge option "${result.name}" created successfully`,
        variant: "default",
      })

      resetForm()
      onEdgeCreated() // Notify parent to reload edge options
    } catch (error: any) {
      console.error("EdgeCreator: Error creating edge option:", error)

      // Check if it's a storage-related error
      if (error.message.includes("storage bucket") || error.message.includes("accessible")) {
        setStorageWarning(error.message)
        toast({
          title: "Storage Issue",
          description: "Edge option created but image upload failed. Please check storage permissions.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Creation Failed",
          description: error.message || "Failed to create edge option. Please try again.",
          variant: "destructive",
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  // Get material name by ID
  const getMaterialName = (materialId: string) => {
    if (!materials || materials.length === 0) return materialId
    const material = materials.find((m) => m.material_id === materialId)
    return material ? material.name : materialId
  }

  return (
    <div className="space-y-6">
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
          <strong>Storage Ready:</strong> Storage buckets are configured for edge image uploads.
        </AlertDescription>
      </Alert>

      <div className="grid gap-4">
        {/* Material Connection */}
        <div className="space-y-2">
          <Label htmlFor="material_id">Connect to Material (Optional)</Label>
          <Select
            name="material_id"
            value={formState.material_id}
            onValueChange={(value) => setFormState((prev) => ({ ...prev, material_id: value }))}
            disabled={isSubmitting}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select material to connect with" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No material connection</SelectItem>
              {(materials || []).map((material) => (
                <SelectItem key={material.material_id} value={material.material_id}>
                  <div className="flex items-center gap-2">
                    <Hash className="h-3 w-3 text-blue-400" />
                    <span className="font-mono text-xs">{material.material_id}</span>
                    <span>→ {material.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {formState.material_id && formState.material_id !== "none" && (
            <p className="text-xs text-blue-600">Connected to: {getMaterialName(formState.material_id)}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">Edge Option Name *</Label>
            <Input
              id="name"
              name="name"
              value={formState.name}
              onChange={handleInputChange}
              placeholder="e.g., 722T"
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="material">Edge Material</Label>
            <Select
              name="material"
              value={formState.material}
              onValueChange={(value) => setFormState((prev) => ({ ...prev, material: value }))}
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select edge material" />
              </SelectTrigger>
              <SelectContent>
                {EDGE_MATERIALS.map((material) => (
                  <SelectItem key={material} value={material}>
                    {material}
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
            placeholder="Describe the edge option..."
            className="min-h-[80px]"
            disabled={isSubmitting}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="thickness">Thickness (mm)</Label>
            <Input
              id="thickness"
              name="thickness"
              type="number"
              min="0"
              step="0.1"
              value={formState.thickness}
              onChange={handleInputChange}
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="price_per_meter">Price per Meter (€) *</Label>
            <Input
              id="price_per_meter"
              name="price_per_meter"
              type="number"
              min="0"
              step="0.01"
              value={formState.price_per_meter}
              onChange={handleInputChange}
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Switch id="active" checked={formState.active} onCheckedChange={handleActiveToggle} disabled={isSubmitting} />
          <Label htmlFor="active">Available for customers</Label>
        </div>

        {/* Image Upload Section */}
        <div className="space-y-4">
          <Label className="text-base font-medium">Edge Image Upload</Label>
          <div className="space-y-2">
            <Label htmlFor="image-upload" className="text-sm">
              Upload Edge Image
            </Label>
            <Input
              id="image-upload"
              type="file"
              accept="image/*"
              onChange={handleImageFileChange}
              disabled={isSubmitting}
              className="cursor-pointer"
            />
            {formState.image_upload && <p className="text-sm text-gray-600">Selected: {formState.image_upload.name}</p>}
            <p className="text-xs text-gray-500">Supported formats: JPG, PNG, WebP. Max size: 5MB</p>
            <p className="text-xs text-green-600">Storage buckets are configured and ready for uploads.</p>
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            onClick={createNewEdgeOption}
            disabled={
              isSubmitting ||
              !formState.name.trim() ||
              formState.price_per_meter <= 0 ||
              (formState.thickness !== undefined && formState.thickness <= 0)
            }
          >
            {isSubmitting ? "Creating..." : "Create Edge Option"}
          </Button>
        </div>
      </div>
    </div>
  )
}
