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
import { Plus } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/components/ui/use-toast"
import { createWoodMaterial, type WoodMaterialInput } from "@/utils/wood-materials-service"
import { hasRole } from "@/utils/role-utils"

// Material Categories (matching your patterns table)
const MATERIAL_CATEGORIES = ["solid-wood", "plywood", "mdf", "particleboard", "melamine", "veneer", "laminate"]

// Finish Types
const FINISH_TYPES = ["solid", "textured", "glossy", "matte", "satin"]

interface MaterialCreatorProps {
  onMaterialCreated: () => void
}

export default function MaterialCreator({ onMaterialCreated }: MaterialCreatorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [formState, setFormState] = useState<WoodMaterialInput>({
    name: "",
    description: "",
    category: "solid-wood",
    finish_type: "solid",
    price_factor: 1.0,
  })

  // Handle input changes for form
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target

    // Handle numeric values
    if (name === "price_factor") {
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

  // Reset form to default values
  const resetForm = () => {
    setFormState({
      name: "",
      description: "",
      category: "solid-wood",
      finish_type: "solid",
      price_factor: 1.0,
    })
  }

  // Create new material
  const createNewMaterial = async () => {
    console.log("Creating new material with data:", formState)

    if (!formState.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Material name is required.",
        variant: "destructive",
      })
      return
    }

    try {
      setIsCreating(true)

      // Check if user is admin before attempting to create material
      const isAdmin = await hasRole("admin")
      console.log("Current user is admin:", isAdmin)

      if (!isAdmin) {
        throw new Error("User does not have admin privileges. Creation cannot proceed.")
      }

      console.log("About to call createWoodMaterial with:", formState)
      const result = await createWoodMaterial(formState)
      console.log("Material creation result:", result)

      if (!result) {
        throw new Error("Material creation returned null - check server logs")
      }

      toast({
        title: "Material created",
        description: `${formState.name} was created successfully.`,
        variant: "default",
      })

      resetForm()
      setIsOpen(false)
      onMaterialCreated() // Notify parent to reload materials
    } catch (error) {
      console.error("Error creating material:", error)
      toast({
        title: "Creation failed",
        description: `Failed to create the material: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <>
      <Button
        className="bg-green-600 hover:bg-green-700"
        onClick={() => {
          console.log("Add Material button clicked")
          resetForm()
          setIsOpen(true)
        }}
      >
        <Plus className="h-4 w-4 mr-2" />
        Add Material
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Wood Material</DialogTitle>
            <DialogDescription>Create a new wood material option for customers.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Material Name *</Label>
              <Input
                id="name"
                name="name"
                value={formState.name}
                onChange={handleInputChange}
                placeholder="e.g., Premium Oak Wood"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  name="category"
                  value={formState.category}
                  onValueChange={(value) => setFormState((prev) => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {MATERIAL_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category} className="capitalize">
                        {category.replace("-", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="finish_type">Finish Type</Label>
                <Select
                  name="finish_type"
                  value={formState.finish_type}
                  onValueChange={(value) => setFormState((prev) => ({ ...prev, finish_type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select finish" />
                  </SelectTrigger>
                  <SelectContent>
                    {FINISH_TYPES.map((finish) => (
                      <SelectItem key={finish} value={finish} className="capitalize">
                        {finish}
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
                className="min-h-[80px]"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="price_factor">Price Factor</Label>
              <Input
                id="price_factor"
                name="price_factor"
                type="number"
                min="0.1"
                max="10"
                step="0.1"
                value={formState.price_factor}
                onChange={handleInputChange}
                placeholder="1.0"
              />
              <p className="text-xs text-gray-500">Multiplier for base pricing (1.0 = standard)</p>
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
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button onClick={createNewMaterial} disabled={isCreating || !formState.name.trim()}>
              {isCreating ? (
                <>
                  <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                  Creating...
                </>
              ) : (
                "Create Material"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
