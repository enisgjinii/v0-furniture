"use client"

import type React from "react"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Upload } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/use-toast"
import { addPattern } from "@/utils/pattern-service"
import { hasRole } from "@/utils/role-utils"

interface PatternCreatorProps {
  onPatternCreated: () => void
}

export default function PatternCreator({ onPatternCreated }: PatternCreatorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formState, setFormState] = useState({
    name: "",
    description: "",
    category: "solid",
    color_hex: "#FFFFFF",
    is_premium: false,
    price_factor: 1.0,
    thumbnail_url: null,
  })

  const resetForm = () => {
    setFormState({
      name: "",
      description: "",
      category: "solid",
      color_hex: "#FFFFFF",
      is_premium: false,
      price_factor: 1.0,
      thumbnail_url: null,
    })
  }

  const handleAddPattern = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log("PatternCreator: Create button clicked, formState:", formState)

    // Prevent double submission
    if (isSubmitting) {
      console.log("PatternCreator: Already submitting, ignoring click")
      return
    }

    setIsSubmitting(true)

    try {
      // Validate form data
      if (!formState.name.trim()) {
        throw new Error("Pattern name is required")
      }

      if (!formState.color_hex) {
        throw new Error("Color is required")
      }

      // Check if user is admin before attempting to create pattern
      console.log("PatternCreator: Checking admin role...")
      const isAdmin = await hasRole("admin")
      console.log("PatternCreator: Current user is admin:", isAdmin)

      if (!isAdmin) {
        throw new Error("You need admin privileges to create patterns")
      }

      console.log("PatternCreator: About to call addPattern with:", formState)

      const result = await addPattern({
        ...formState,
      })
      console.log("PatternCreator: Pattern creation result:", result)

      if (!result) {
        throw new Error("Pattern creation failed - no result returned")
      }

      toast({
        title: "Success!",
        description: "Pattern created successfully.",
        variant: "default",
      })

      resetForm()
      setIsOpen(false)
      onPatternCreated()
    } catch (error: any) {
      console.error("PatternCreator: Error creating pattern:", error)
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create pattern. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Form validation
  const isFormValid = () => {
    return formState.name.trim() !== ""
  }

  return (
    <>
      <Button
        className="bg-green-600 hover:bg-green-700"
        onClick={() => {
          console.log("PatternCreator: Add Pattern button clicked")
          resetForm()
          setIsOpen(true)
        }}
      >
        <Plus className="h-4 w-4 mr-2" />
        Add Pattern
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
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Pattern</DialogTitle>
            <DialogDescription>Create a new pattern for furniture finishes.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddPattern} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pattern-name">
                  Pattern Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="pattern-name"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="e.g., Oak Wood"
                  required
                  disabled={isSubmitting}
                />
                {formState.name.trim() === "" && <p className="text-sm text-red-500">Name is required</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="pattern-description">Description</Label>
                <Textarea
                  id="pattern-description"
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pattern-category">Category</Label>
                <Select
                  value={formState.category}
                  onValueChange={(value) => setFormState({ ...formState, category: value })}
                  disabled={isSubmitting}
                >
                  <SelectTrigger id="pattern-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="solid">Solid Colors</SelectItem>
                    <SelectItem value="wood">Wood Patterns</SelectItem>
                    <SelectItem value="marble">Marble Patterns</SelectItem>
                    <SelectItem value="fabric">Fabric Textures</SelectItem>
                    <SelectItem value="metal">Metal Finishes</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="color-hex">
                  Color (HEX) <span className="text-red-500">*</span>
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="color-hex"
                    value={formState.color_hex}
                    onChange={(e) => setFormState({ ...formState, color_hex: e.target.value })}
                    placeholder="#FFFFFF"
                    required
                    disabled={isSubmitting}
                  />
                  <input
                    type="color"
                    value={formState.color_hex}
                    onChange={(e) => setFormState({ ...formState, color_hex: e.target.value })}
                    className="w-10 h-10 p-1 rounded border"
                    disabled={isSubmitting}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price-factor">Price Factor</Label>
                <Input
                  id="price-factor"
                  type="number"
                  min="1.0"
                  max="3.0"
                  step="0.1"
                  value={formState.price_factor}
                  onChange={(e) => setFormState({ ...formState, price_factor: Number.parseFloat(e.target.value) })}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Switch
                  id="is-premium"
                  checked={formState.is_premium}
                  onCheckedChange={(checked) => setFormState({ ...formState, is_premium: checked })}
                  disabled={isSubmitting}
                />
                <Label htmlFor="is-premium">Premium Pattern</Label>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Texture Image (Optional)</Label>
              <div className="border-2 border-dashed rounded-md p-6 flex flex-col items-center justify-center">
                <Upload className="h-8 w-8 text-gray-400 mb-2" />
                <p className="text-sm text-gray-500">Drag and drop or click to upload</p>
                <p className="text-xs text-gray-400 mt-1">PNG, JPG or SVG (max. 2MB)</p>
                <Button variant="outline" size="sm" className="mt-4 bg-transparent" disabled={isSubmitting}>
                  Upload Texture
                </Button>
              </div>
            </div>

            <Separator />

            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resetForm()
                  setIsOpen(false)
                }}
                disabled={isSubmitting}
                className="mr-2"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!isFormValid() || isSubmitting}>
                {isSubmitting ? "Creating..." : "Create Pattern"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
