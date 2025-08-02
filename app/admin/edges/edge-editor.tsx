"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/use-toast"
import { Upload, X, ImageIcon, Save } from "lucide-react"
import {
  updateEdgeOption,
  uploadEdgeImage,
  deleteEdgeImage,
  type EdgeOption,
  type UpdateEdgeOptionData,
} from "@/utils/edge-options-service"
import type { WoodMaterial } from "@/utils/wood-materials-service"

interface EdgeEditorProps {
  edge: EdgeOption
  materials: WoodMaterial[]
  onClose: () => void
  onEdgeUpdated: () => void
}

export default function EdgeEditor({ edge, materials, onClose, onEdgeUpdated }: EdgeEditorProps) {
  const [loading, setLoading] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(edge.image_url || null)
  const [imageChanged, setImageChanged] = useState(false)
  const [formData, setFormData] = useState<UpdateEdgeOptionData>({
    id: edge.id,
    name: edge.name,
    material: edge.material || "",
    thickness: edge.thickness || 0,
    price_per_meter: edge.price_per_meter,
    description: edge.description || "",
    material_id: edge.material_id || "",
    active: edge.active,
  })

  const handleInputChange = (field: keyof UpdateEdgeOptionData, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Invalid File Type",
          description: "Please select an image file (JPG, PNG, etc.)",
          variant: "destructive",
        })
        return
      }

      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please select an image smaller than 5MB",
          variant: "destructive",
        })
        return
      }

      setImageFile(file)
      setImageChanged(true)

      // Create preview
      const reader = new FileReader()
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleImageDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const file = event.dataTransfer.files[0]
    if (file && file.type.startsWith("image/")) {
      const fakeEvent = {
        target: { files: [file] },
      } as React.ChangeEvent<HTMLInputElement>
      handleImageSelect(fakeEvent)
    }
  }

  const removeImage = () => {
    setImageFile(null)
    setImagePreview(null)
    setImageChanged(true)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!formData.name || !formData.price_per_meter) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    try {
      setLoading(true)

      let imageUrl = edge.image_url

      // Handle image changes
      if (imageChanged) {
        // Delete old image if it exists
        if (edge.image_url) {
          try {
            await deleteEdgeImage(edge.image_url)
          } catch (error) {
            console.warn("EdgeEditor: Failed to delete old image:", error)
          }
        }

        // Upload new image if selected
        if (imageFile) {
          console.log("EdgeEditor: Uploading new image...")
          imageUrl = await uploadEdgeImage(imageFile, edge.id)
          console.log("EdgeEditor: New image uploaded:", imageUrl)
        } else {
          imageUrl = undefined // Remove image
        }
      }

      // Update edge option
      const updateData: UpdateEdgeOptionData = {
        ...formData,
        image_url: imageUrl,
        thickness: formData.thickness || undefined,
        material_id: formData.material_id || undefined,
      }

      console.log("EdgeEditor: Updating edge option:", updateData)

      await updateEdgeOption(updateData)

      toast({
        title: "Edge Option Updated",
        description: `"${formData.name}" has been updated successfully`,
        variant: "default",
      })

      onClose()
      onEdgeUpdated()
    } catch (error: any) {
      console.error("EdgeEditor: Error updating edge option:", error)
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update edge option",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Edge Option</DialogTitle>
          <DialogDescription>Update the edge banding option details</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Status Toggle */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <Label htmlFor="active">Active Status</Label>
              <p className="text-sm text-gray-600">Enable or disable this edge option</p>
            </div>
            <Switch
              id="active"
              checked={formData.active}
              onCheckedChange={(checked) => handleInputChange("active", checked)}
            />
          </div>

          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">
                Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                placeholder="e.g., White Melamine Edge"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="material">Material Type</Label>
              <Input
                id="material"
                value={formData.material}
                onChange={(e) => handleInputChange("material", e.target.value)}
                placeholder="e.g., Melamine, PVC, ABS"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="thickness">Thickness (mm)</Label>
              <Input
                id="thickness"
                type="number"
                step="0.1"
                min="0"
                value={formData.thickness || ""}
                onChange={(e) => handleInputChange("thickness", Number.parseFloat(e.target.value) || 0)}
                placeholder="e.g., 0.4, 1.0, 2.0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="price">
                Price per Meter (€) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                value={formData.price_per_meter || ""}
                onChange={(e) => handleInputChange("price_per_meter", Number.parseFloat(e.target.value) || 0)}
                placeholder="e.g., 2.50"
                required
              />
            </div>
          </div>

          {/* Material Connection */}
          <div className="space-y-2">
            <Label htmlFor="material-connection">Connect to Material (Optional)</Label>
            <Select value={formData.material_id} onValueChange={(value) => handleInputChange("material_id", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select a material to connect this edge option" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No material connection</SelectItem>
                {materials.map((material) => (
                  <SelectItem key={material.material_id} value={material.material_id}>
                    {material.name} - {material.finish_type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formData.material_id && formData.material_id !== "none" && (
              <div className="text-sm text-gray-600">
                Connected to: {materials.find((m) => m.material_id === formData.material_id)?.name}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Describe the edge option, its properties, and usage..."
              rows={3}
            />
          </div>

          {/* Image Upload */}
          <div className="space-y-2">
            <Label>Edge Image</Label>
            {!imagePreview ? (
              <div
                className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors cursor-pointer"
                onDrop={handleImageDrop}
                onDragOver={(e) => e.preventDefault()}
                onClick={() => document.getElementById("image-upload")?.click()}
              >
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 mb-1">Click to upload or drag and drop</p>
                <p className="text-xs text-gray-500">PNG, JPG up to 5MB</p>
                <input id="image-upload" type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
              </div>
            ) : (
              <Card>
                <CardContent className="p-4">
                  <div className="relative">
                    <img
                      src={imagePreview || "/placeholder.svg"}
                      alt="Edge preview"
                      className="w-full h-48 object-cover rounded-md"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={removeImage}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-gray-500" />
                    <span className="text-sm text-gray-600">
                      {imageFile?.name || "Current image"}
                      {imageChanged && !imageFile && " (will be removed)"}
                    </span>
                    {imageFile && (
                      <Badge variant="secondary" className="text-xs">
                        {(imageFile.size / 1024 / 1024).toFixed(1)} MB
                      </Badge>
                    )}
                    {imageChanged && (
                      <Badge variant="outline" className="text-xs">
                        Changed
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              <Save className="h-4 w-4 mr-2" />
              {loading ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
