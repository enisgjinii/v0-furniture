"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { X, Plus, Link } from "lucide-react"
import { createEdgeOption, getAvailableMaterials, type CreateEdgeOptionData } from "../../utils/edge-options-service"
import { toast } from "@/hooks/use-toast"

interface EdgeCreatorProps {
  onSuccess: () => void
  onCancel: () => void
}

const MATERIAL_TYPES = ["PVC", "ABS", "Wood Veneer", "Melamine", "Aluminum", "Steel", "Plastic", "Composite"]

const FINISH_TYPES = ["Matte", "Gloss", "Satin", "Textured", "Brushed", "Smooth", "Embossed"]

const COMPATIBLE_MATERIALS = [
  "MDF",
  "Particleboard",
  "Plywood",
  "Solid Wood",
  "Melamine",
  "Glass",
  "Metal",
  "Composite",
  "Laminate",
]

export default function EdgeCreator({ onSuccess, onCancel }: EdgeCreatorProps) {
  const [formData, setFormData] = useState<CreateEdgeOptionData>({
    name: "",
    description: "",
    material_id: "",
    thickness: 0.4,
    material_type: "", // Correct field name
    color: "", // Required field
    finish: "",
    price_per_meter: 0,
    active: true,
    compatible_materials: [],
  })

  const [availableMaterials, setAvailableMaterials] = useState<
    Array<{ id: string; name: string; material_id: string; category: string }>
  >([])
  const [newCompatibleMaterial, setNewCompatibleMaterial] = useState("")
  const [loading, setLoading] = useState(false)
  const [loadingMaterials, setLoadingMaterials] = useState(true)

  // Load available materials from patterns table
  useEffect(() => {
    const loadMaterials = async () => {
      try {
        setLoadingMaterials(true)
        const materials = await getAvailableMaterials()
        setAvailableMaterials(materials)
        console.log("✅ Loaded materials:", materials)
      } catch (error) {
        console.error("❌ Error loading materials:", error)
        toast({
          title: "Warning",
          description: "Could not load materials from patterns table",
          variant: "destructive",
        })
      } finally {
        setLoadingMaterials(false)
      }
    }

    loadMaterials()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      console.log("🚀 EdgeCreator: Create button clicked, formState:", JSON.stringify(formData, null, 2))

      // Validate required fields
      if (!formData.name?.trim()) {
        throw new Error("Name is required")
      }
      if (!formData.material_type?.trim()) {
        throw new Error("Material type is required")
      }
      if (!formData.color?.trim()) {
        throw new Error("Color is required")
      }
      if (formData.thickness <= 0) {
        throw new Error("Thickness must be greater than 0")
      }
      if (formData.price_per_meter < 0) {
        throw new Error("Price per meter cannot be negative")
      }

      console.log("🚀 EdgeCreator: About to call createEdgeOption with:", JSON.stringify(formData, null, 2))

      const result = await createEdgeOption(formData)

      console.log("✅ EdgeCreator: Edge option creation result:", result)

      if (!result) {
        throw new Error("Edge option creation failed - no result returned")
      }

      toast({
        title: "Success",
        description: "Edge option created successfully",
      })

      onSuccess()
    } catch (error) {
      console.error("❌ EdgeCreator: Error creating edge option:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create edge option",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const addCompatibleMaterial = (material: string) => {
    if (material && !formData.compatible_materials?.includes(material)) {
      setFormData((prev) => ({
        ...prev,
        compatible_materials: [...(prev.compatible_materials || []), material],
      }))
    }
  }

  const removeCompatibleMaterial = (material: string) => {
    setFormData((prev) => ({
      ...prev,
      compatible_materials: prev.compatible_materials?.filter((m) => m !== material) || [],
    }))
  }

  const addCustomCompatibleMaterial = () => {
    if (newCompatibleMaterial.trim()) {
      addCompatibleMaterial(newCompatibleMaterial.trim())
      setNewCompatibleMaterial("")
    }
  }

  const handleMaterialSelect = (materialId: string) => {
    if (materialId === "none") {
      setFormData((prev) => ({ ...prev, material_id: "" }))
      return
    }

    const selectedMaterial = availableMaterials.find((m) => m.material_id === materialId)
    if (selectedMaterial) {
      setFormData((prev) => ({
        ...prev,
        material_id: materialId,
        // Auto-fill some fields based on selected material
        name: prev.name || `${selectedMaterial.name} Edge`,
        color: prev.color || selectedMaterial.name.split(" ")[0], // Extract first word as color
      }))
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Create New Edge Option</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Material Link Section */}
          <div className="space-y-4 p-4 border rounded-lg bg-blue-50">
            <div className="flex items-center gap-2">
              <Link className="h-4 w-4 text-blue-600" />
              <Label className="text-sm font-medium text-blue-800">Link to Material (Optional)</Label>
            </div>

            <div className="space-y-2">
              <Label htmlFor="material_id">Select Material from Patterns</Label>
              {loadingMaterials ? (
                <div className="text-sm text-gray-500">Loading materials...</div>
              ) : (
                <Select value={formData.material_id || "none"} onValueChange={handleMaterialSelect}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a material to link (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No material link</SelectItem>
                    {availableMaterials.map((material) => (
                      <SelectItem key={material.material_id} value={material.material_id}>
                        <div className="flex items-center gap-2">
                          <span>{material.name}</span>
                          <Badge variant="outline" className="text-xs">
                            {material.category}
                          </Badge>
                          <span className="text-xs text-gray-500">({material.material_id})</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <p className="text-xs text-blue-600">
                Linking to a material helps sync pricing and availability with your material catalog.
              </p>
            </div>
          </div>

          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., PVC White Edge"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="color">Color *</Label>
              <Input
                id="color"
                value={formData.color}
                onChange={(e) => setFormData((prev) => ({ ...prev, color: e.target.value }))}
                placeholder="e.g., White, Natural Oak, Black"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Describe the edge option..."
              rows={3}
            />
          </div>

          {/* Material and Finish */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="material_type">Material Type *</Label>
              <Select
                value={formData.material_type || "none"}
                onValueChange={(value) => {
                  const materialType = value === "none" ? "" : value
                  setFormData((prev) => ({ ...prev, material_type: materialType }))
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select material type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select material type</SelectItem>
                  {MATERIAL_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="finish">Finish</Label>
              <Select
                value={formData.finish || "none"}
                onValueChange={(value) => {
                  const finish = value === "none" ? "" : value
                  setFormData((prev) => ({ ...prev, finish }))
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select finish type (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No finish</SelectItem>
                  {FINISH_TYPES.map((finish) => (
                    <SelectItem key={finish} value={finish}>
                      {finish}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Specifications */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="thickness">Thickness (mm) *</Label>
              <Input
                id="thickness"
                type="number"
                step="0.1"
                min="0.1"
                value={formData.thickness}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, thickness: Number.parseFloat(e.target.value) || 0 }))
                }
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="price_per_meter">Price per Meter ($) *</Label>
              <Input
                id="price_per_meter"
                type="number"
                step="0.01"
                min="0"
                value={formData.price_per_meter}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, price_per_meter: Number.parseFloat(e.target.value) || 0 }))
                }
                required
              />
            </div>
          </div>

          {/* Compatible Materials */}
          <div className="space-y-4">
            <Label>Compatible Materials</Label>

            {/* Quick Add Buttons */}
            <div className="flex flex-wrap gap-2">
              {COMPATIBLE_MATERIALS.map((material) => (
                <Button
                  key={material}
                  type="button"
                  variant={formData.compatible_materials?.includes(material) ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    if (formData.compatible_materials?.includes(material)) {
                      removeCompatibleMaterial(material)
                    } else {
                      addCompatibleMaterial(material)
                    }
                  }}
                >
                  {material}
                </Button>
              ))}
            </div>

            {/* Custom Material Input */}
            <div className="flex gap-2">
              <Input
                value={newCompatibleMaterial}
                onChange={(e) => setNewCompatibleMaterial(e.target.value)}
                placeholder="Add custom material..."
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    addCustomCompatibleMaterial()
                  }
                }}
              />
              <Button type="button" variant="outline" size="icon" onClick={addCustomCompatibleMaterial}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {/* Selected Materials */}
            {formData.compatible_materials && formData.compatible_materials.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {formData.compatible_materials.map((material) => (
                  <Badge key={material} variant="secondary" className="flex items-center gap-1">
                    {material}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-auto p-0 hover:bg-transparent"
                      onClick={() => removeCompatibleMaterial(material)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Active Status */}
          <div className="flex items-center space-x-2">
            <Switch
              id="active"
              checked={formData.active}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, active: checked }))}
            />
            <Label htmlFor="active">Active (available for selection)</Label>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Edge Option"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
