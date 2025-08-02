"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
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
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/use-toast"
import { Plus, Upload, X, ImageIcon } from "lucide-react"
import { createEdgeOption, uploadEdgeImage, type CreateEdgeOptionData } from "@/utils/edge-options-service"
import type { WoodMaterial } from "@/utils/wood-materials-service"

interface EdgeCreatorProps {
  materials: WoodMaterial[]
  onEdgeCreated: () => void
}

export default function EdgeCreator({ materials, onEdgeCreated }: EdgeCreatorProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [formData, setFormData] = useState<CreateEdgeOptionData>({
    name: "",
    material: "",
    thickness: 0,
    price_per_meter: 0,
    description: "",
    material_id: "",
    active: true,
  })

  const handleInputChange = (field: keyof CreateEdgeOptionData, value: any) => {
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
  }

  const resetForm = () => {
    setFormData({
      name: "",
      material: "",
      thickness: 0,
      price_per_meter: 0,
      description: "",
      material_id: "",
      active: true,
    })
    setImageFile(null)
    setImagePreview(null)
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

      let imageUrl = ""

      // Upload image if selected
      if (imageFile) {
        console.log("EdgeCreator: Uploading image...")
        imageUrl = await uploadEdgeImage(imageFile)
        console.log("EdgeCreator: Image uploaded:", imageUrl)
      }

      // Create edge option
      const edgeData: CreateEdgeOptionData = {
        ...formData,
        image_url: imageUrl || undefined,
        thickness: formData.thickness || undefined,
        material_id: formData.material_id || undefined,
      }

      console.log("EdgeCreator: Creating edge option:", edgeData)

      await createEdgeOption(edgeData)

      toast({
        title: "Edge Option Created",
        description: `"${formData.name}" has been created successfully`,
        variant: "default",
      })

      resetForm()
      setOpen(false)
      onEdgeCreated()
    } catch (error: any) {
      console.error("EdgeCreator: Error creating edge option:", error)
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create edge option",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Edge Option
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Edge Option</DialogTitle>
          <DialogDescription>Add a new edge banding option for materials</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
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
                    <span className="text-sm text-gray-600">{imageFile?.name}</span>
                    <Badge variant="secondary" className="text-xs">
                      {imageFile && (imageFile.size / 1024 / 1024).toFixed(1)} MB
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Edge Option"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
