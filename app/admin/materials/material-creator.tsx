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
import { Plus, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "@/components/ui/use-toast"
import { createWoodMaterial, generateUniqueMaterialId, type WoodMaterialInput } from "@/utils/wood-materials-service"
import { hasRole } from "@/utils/role-utils"
import type { Category } from "@/utils/categories-service"

// Material Types Options - will be replaced with dynamic categories
const MATERIAL_TYPES = ["plywood", "mdf", "particleboard", "solid_wood", "melamine", "veneer", "laminate"]

const FINISH_TYPES = ["raw", "prefinished", "laminated", "veneered", "painted", "stained", "sealed"]

interface MaterialCreatorProps {
  onMaterialCreated: () => void
}

export default function MaterialCreator({ onMaterialCreated }: MaterialCreatorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGeneratingId, setIsGeneratingId] = useState(false)
  const [storageWarning, setStorageWarning] = useState<string | null>(null)
  const [activeCategories, setActiveCategories] = useState<Category[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(false)
  const [formState, setFormState] = useState<WoodMaterialInput>({
    material_id: "",
    name: "",
    description: "",
    category: "plywood",
    width: 2440,
    length: 1220,
    thickness: 18,
    base_price: 50,
    price_factor: 1.0,
    wait_time_days: 5,
    active: true,
    texture_upload: null,
    company: "",
    grain_direction: "0",
    finish_type: "raw",
  })

  const loadActiveCategories = async () => {
    try {
      setCategoriesLoading(true)
      const response = await fetch("/api/categories/active")

      if (!response.ok) {
        throw new Error(`Failed to fetch categories: ${response.statusText}`)
      }

      const categories = await response.json()
      setActiveCategories(categories)

      // If current category is not in active categories, reset to first available
      if (categories.length > 0 && !categories.some((cat: Category) => cat.abbreviation === formState.category)) {
        setFormState((prev) => ({
          ...prev,
          category: categories[0].abbreviation,
        }))
      }
    } catch (error: any) {
      console.error("Error loading active categories:", error)
      toast({
        title: "Categories Loading Failed",
        description: "Could not load categories. Using default options.",
        variant: "destructive",
      })
      // Fallback to hardcoded types if categories fail to load
      setActiveCategories([])
    } finally {
      setCategoriesLoading(false)
    }
  }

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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target

    // Handle numeric values
    if (
      name === "base_price" ||
      name === "wait_time_days" ||
      name === "price_factor" ||
      name === "width" ||
      name === "length" ||
      name === "thickness"
    ) {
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

  const handleActiveToggle = (checked: boolean) => {
    setFormState((prev) => ({
      ...prev,
      active: checked,
    }))
  }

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

  const resetForm = () => {
    setFormState({
      material_id: "",
      name: "",
      description: "",
      category: activeCategories.length > 0 ? activeCategories[0].abbreviation : "plywood",
      width: 2440,
      length: 1220,
      thickness: 18,
      base_price: 50,
      price_factor: 1.0,
      wait_time_days: 5,
      active: true,
      texture_upload: null,
      company: "",
      grain_direction: "0",
      finish_type: "raw",
    })
    setStorageWarning(null)
  }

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
          loadActiveCategories()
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
                <Label htmlFor="category">Category</Label>
                <Select
                  name="category"
                  value={formState.category}
                  onValueChange={(value) => setFormState((prev) => ({ ...prev, category: value }))}
                  disabled={isSubmitting || categoriesLoading}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={categoriesLoading ? "Loading categories..." : "Select category"} />
                  </SelectTrigger>
                  <SelectContent>
                    {activeCategories.length > 0
                      ? activeCategories.map((category) => (
                          <SelectItem key={category.id} value={category.abbreviation}>
                            {category.name}
                          </SelectItem>
                        ))
                      : // Fallback to hardcoded types if no active categories
                        MATERIAL_TYPES.map((type) => (
                          <SelectItem key={type} value={type} className="capitalize">
                            {type.replace("_", " ")}
                          </SelectItem>
                        ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">
                  {activeCategories.length > 0
                    ? `${activeCategories.length} active categories available`
                    : "No active categories found. Using default options."}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="company">Material Producer/Company</Label>
              <Input
                id="company"
                name="company"
                value={formState.company}
                onChange={handleInputChange}
                placeholder="e.g., IKEA, West Fraser, Kronospan"
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="grain_direction">Grain Direction</Label>
              <Select
                name="grain_direction"
                value={formState.grain_direction}
                onValueChange={(value) => setFormState((prev) => ({ ...prev, grain_direction: value }))}
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select grain direction" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Directional (0)</SelectItem>
                  <SelectItem value="1">One Colored (1)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">
                Directional: grain pattern along the length. One Colored: uniform color without directional grain.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="finish_type">Finish Type</Label>
              <Select
                name="finish_type"
                value={formState.finish_type}
                onValueChange={(value) => setFormState((prev) => ({ ...prev, finish_type: value }))}
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select finish type" />
                </SelectTrigger>
                <SelectContent>
                  {FINISH_TYPES.map((type) => (
                    <SelectItem key={type} value={type} className="capitalize">
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500">The type of finish applied to the material surface.</p>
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

            {/* Material Dimensions Section */}
            <div className="space-y-4">
              <Label className="text-base font-medium">Material Dimensions</Label>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="width">Length (mm) *</Label>
                  <Input
                    id="width"
                    name="width"
                    type="number"
                    min="0"
                    value={formState.width}
                    onChange={handleInputChange}
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="length">Width (mm) *</Label>
                  <Input
                    id="length"
                    name="length"
                    type="number"
                    min="0"
                    value={formState.length}
                    onChange={handleInputChange}
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="thickness">Thickness (mm) *</Label>
                  <Input
                    id="thickness"
                    name="thickness"
                    type="number"
                    min="0"
                    value={formState.thickness}
                    onChange={handleInputChange}
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            </div>

            {/* Pricing Section */}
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
                <Label htmlFor="price_factor">Price Factor</Label>
                <Input
                  id="price_factor"
                  name="price_factor"
                  type="number"
                  min="0"
                  step="0.1"
                  value={formState.price_factor}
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
                isSubmitting || !formState.material_id.trim() || !formState.name.trim() || formState.base_price <= 0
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
