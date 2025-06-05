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
import { Plus, Trash2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/components/ui/use-toast"
import { createWoodMaterial, type WoodMaterialInput, type Dimension } from "@/utils/wood-materials-service"
import { hasRole } from "@/utils/role-utils"

// Material Types Options
const MATERIAL_TYPES = ["plywood", "mdf", "particleboard", "solid_wood", "melamine", "veneer", "laminate"]

interface MaterialCreatorProps {
  onMaterialCreated: () => void
}

export default function MaterialCreator({ onMaterialCreated }: MaterialCreatorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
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

  // Create new material
  const createNewMaterial = async () => {
    console.log("MaterialCreator: Create button clicked, formState:", formState)

    // Prevent double submission
    if (isSubmitting) {
      console.log("MaterialCreator: Already submitting, ignoring click")
      return
    }

    setIsSubmitting(true)

    try {
      // Validate form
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
        description: "Material created successfully.",
        variant: "default",
      })

      resetForm()
      setIsOpen(false)
      onMaterialCreated() // Notify parent to reload materials
    } catch (error: any) {
      console.error("MaterialCreator: Error creating material:", error)
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create material. Please try again.",
        variant: "destructive",
      })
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

          <div className="grid gap-4 py-4">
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
                <Label htmlFor="base_price">Base Price ($) *</Label>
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
                <Label htmlFor="price_per_sqm">Price per m² ($) *</Label>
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

              {formState.available_dimensions.map((dimension, index) => (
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
                    disabled={formState.available_dimensions.length <= 1 || isSubmitting}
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
                isSubmitting || !formState.name.trim() || formState.base_price <= 0 || formState.price_per_sqm <= 0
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
