'use client'

import { useState } from 'react'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Upload } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { toast } from '@/components/ui/use-toast'
import { addPattern } from '@/utils/pattern-service'
import { hasRole } from '@/utils/role-utils'

interface PatternCreatorProps {
  onPatternCreated: () => void;
}

export default function PatternCreator({ onPatternCreated }: PatternCreatorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formState, setFormState] = useState({
    name: "",
    category: "solid",
    color_hex: "#FFFFFF",
    is_premium: false,
    price_factor: 1.0,
    thumbnail_url: null,
  })

  const resetForm = () => {
    setFormState({
      name: "",
      category: "solid",
      color_hex: "#FFFFFF",
      is_premium: false,
      price_factor: 1.0,
      thumbnail_url: null,
    })
  }

  const handleAddPattern = async () => {
    try {
      console.log("PatternCreator: Creating pattern with form state:", JSON.stringify(formState, null, 2))
      setIsSubmitting(true)
      
      // Validate form data
      if (!formState.name.trim()) {
        throw new Error("Pattern name is required")
      }
      
      if (!formState.color_hex) {
        throw new Error("Color is required")
      }
      
      // Check if user is admin before attempting to create pattern
      const isAdmin = await hasRole('admin')
      console.log("PatternCreator: Current user is admin:", isAdmin)
      
      if (!isAdmin) {
        throw new Error("User does not have admin privileges. Creation cannot proceed.")
      }
      
      console.log("PatternCreator: About to call addPattern with:", JSON.stringify(formState, null, 2))
      
      try {
        const result = await addPattern({
          ...formState,
          color: formState.color_hex, // Map color_hex to color for API compatibility
        })
        console.log("PatternCreator: Pattern creation result:", result)
        
        if (!result) {
          throw new Error("Pattern creation returned null - check server logs")
        }
        
        toast({
          title: "Pattern created",
          description: "The new pattern was created successfully.",
          variant: "default"
        })
        
        resetForm()
        setIsOpen(false)
        onPatternCreated() // Notify parent to reload patterns
      } catch (innerError: any) {
        console.error('PatternCreator: Inner error creating pattern:', innerError)
        
        // Try to extract more detailed error information
        const errorDetail = typeof innerError === 'object' ? 
          JSON.stringify(innerError, Object.getOwnPropertyNames(innerError)) : String(innerError)
        console.error('PatternCreator: Detailed error:', errorDetail)
        
        // Try to extract Supabase error details if available
        const supabaseError = innerError.error || 
                             (innerError.message && innerError.message.includes('supabase') ? innerError.message : null)
        
        if (supabaseError) {
          console.error('PatternCreator: Supabase error:', supabaseError)
          throw new Error(`Database error: ${supabaseError}`)
        }
        
        throw innerError
      }
    } catch (error: any) {
      console.error('PatternCreator: Error creating pattern:', error)
      toast({
        title: "Creation failed",
        description: `Failed to create pattern: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      })
    } finally {
      setIsSubmitting(false)
    }
  }
  
  // Form validation
  const isFormValid = () => {
    return formState.name.trim() !== ''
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

      <Dialog open={isOpen} onOpenChange={(open) => {
        if (!isSubmitting) {
          setIsOpen(open)
        }
      }}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Pattern</DialogTitle>
            <DialogDescription>
              Create a new pattern for furniture finishes.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pattern-name">Pattern Name <span className="text-red-500">*</span></Label>
                <Input
                  id="pattern-name"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="e.g., Oak Wood"
                  required
                />
                {formState.name.trim() === '' && (
                  <p className="text-sm text-red-500">Name is required</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="pattern-category">Category</Label>
                <Select
                  value={formState.category}
                  onValueChange={(value) => setFormState({ ...formState, category: value })}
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
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="color-hex">Color (HEX) <span className="text-red-500">*</span></Label>
                <div className="flex gap-2">
                  <Input
                    id="color-hex"
                    value={formState.color_hex}
                    onChange={(e) => setFormState({ ...formState, color_hex: e.target.value })}
                    placeholder="#FFFFFF"
                    required
                  />
                  <input
                    type="color"
                    value={formState.color_hex}
                    onChange={(e) => setFormState({ ...formState, color_hex: e.target.value })}
                    className="w-10 h-10 p-1 rounded border"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="price-factor">Price Factor</Label>
                <Input
                  id="price-factor"
                  type="number"
                  min="1.0"
                  max="3.0"
                  step="0.1"
                  value={formState.price_factor}
                  onChange={(e) =>
                    setFormState({ ...formState, price_factor: Number.parseFloat(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is-premium"
                checked={formState.is_premium}
                onCheckedChange={(checked) => setFormState({ ...formState, is_premium: checked })}
              />
              <Label htmlFor="is-premium">Premium Pattern</Label>
            </div>

            <div className="space-y-2">
              <Label>Texture Image (Optional)</Label>
              <div className="border-2 border-dashed rounded-md p-6 flex flex-col items-center justify-center">
                <Upload className="h-8 w-8 text-gray-400 mb-2" />
                <p className="text-sm text-gray-500">Drag and drop or click to upload</p>
                <p className="text-xs text-gray-400 mt-1">PNG, JPG or SVG (max. 2MB)</p>
                <Button variant="outline" size="sm" className="mt-4" disabled={isSubmitting}>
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
              <Button 
                onClick={handleAddPattern}
                disabled={!isFormValid() || isSubmitting}
              >
                {isSubmitting ? "Creating..." : "Create Pattern"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
