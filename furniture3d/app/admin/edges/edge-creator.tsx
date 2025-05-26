'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from '@/components/ui/use-toast'
import { 
  createEdgeOption, 
  EdgeOptionInput 
} from '@/utils/edge-options-service'
import { hasRole } from '@/utils/role-utils'

interface EdgeCreatorProps {
  onEdgeCreated: () => void;
}

export default function EdgeCreator({ onEdgeCreated }: EdgeCreatorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formState, setFormState] = useState<EdgeOptionInput>({
    name: '',
    description: '',
    price_per_meter: 0,
    compatible_materials: [],
    active: true,
    images: []
  })

  // Handle input changes for form
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    
    // Handle numeric values
    if (name === 'price_per_meter') {
      const numValue = parseFloat(value) || 0
      setFormState(prev => ({
        ...prev,
        [name]: numValue
      }))
    } else {
      setFormState(prev => ({
        ...prev,
        [name]: value
      }))
    }
  }
  
  // Handle switch toggle for active status
  const handleActiveToggle = (checked: boolean) => {
    setFormState(prev => ({
      ...prev,
      active: checked
    }))
  }
  
  // Handle compatible materials selection
  const handleCompatibleMaterialsChange = (materials: string[]) => {
    setFormState(prev => ({
      ...prev,
      compatible_materials: materials
    }))
  }

  // Reset form to default values
  const resetForm = () => {
    setFormState({
      name: '',
      description: '',
      price_per_meter: 0,
      compatible_materials: [],
      active: true,
      images: []
    })
  }

  // Create new edge option
  const createNewOption = async () => {
    try {
      console.log("EdgeCreator: createNewOption called with form state:", JSON.stringify(formState, null, 2))
      setIsSubmitting(true)
      
      // Validate form data
      if (!formState.name.trim()) {
        throw new Error("Edge option name is required")
      }
      
      if (formState.price_per_meter < 0) {
        throw new Error("Price per meter cannot be negative")
      }
      
      // Check if user is admin before attempting to create edge option
      const isAdmin = await hasRole('admin')
      console.log("EdgeCreator: Current user is admin:", isAdmin)
      
      if (!isAdmin) {
        throw new Error("User does not have admin privileges. Creation cannot proceed.")
      }
      
      console.log("EdgeCreator: About to call createEdgeOption with:", JSON.stringify(formState, null, 2))
      
      try {
        const result = await createEdgeOption(formState)
        console.log("EdgeCreator: Edge option creation result:", result)
        
        if (!result) {
          throw new Error("Edge option creation returned null - check server logs")
        }
        
        toast({
          title: "Edge option created",
          description: "The new edge option was created successfully.",
          variant: "default"
        })
        
        resetForm()
        setIsOpen(false)
        onEdgeCreated() // Notify parent to reload edge options
      } catch (innerError: any) {
        console.error('EdgeCreator: Inner error creating edge option:', innerError)
        
        // Try to extract more detailed error information
        const errorDetail = typeof innerError === 'object' ? 
          JSON.stringify(innerError, Object.getOwnPropertyNames(innerError)) : String(innerError)
        console.error('EdgeCreator: Detailed error:', errorDetail)
        
        // Try to extract Supabase error details if available
        const supabaseError = innerError.error || 
                             (innerError.message && innerError.message.includes('supabase') ? innerError.message : null)
        
        if (supabaseError) {
          console.error('EdgeCreator: Supabase error:', supabaseError)
          throw new Error(`Database error: ${supabaseError}`)
        }
        
        throw innerError
      }
    } catch (error: any) {
      console.error('EdgeCreator: Error creating edge option:', error)
      toast({
        title: "Creation failed",
        description: `Failed to create the edge option: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      })
    } finally {
      setIsSubmitting(false)
    }
  }
  
  // Form validation function
  const isFormValid = () => {
    return formState.name.trim() !== '' && formState.price_per_meter >= 0
  }

  return (
    <>
      <Button 
        className="bg-green-600 hover:bg-green-700"
        onClick={() => {
          console.log("EdgeCreator: Add Edge Option button clicked")
          resetForm() // Reset form before opening
          setIsOpen(true)
        }}
      >
        <Plus className="h-4 w-4 mr-2" />
        Add Edge Option
      </Button>

      <Dialog open={isOpen} onOpenChange={(open) => {
        if (!isSubmitting) {
          setIsOpen(open)
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Edge Option</DialogTitle>
            <DialogDescription>
              Create a new edge finishing option for furniture pieces.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Option Name <span className="text-red-500">*</span></Label>
              <Input 
                id="name"
                name="name"
                value={formState.name}
                onChange={handleInputChange}
                placeholder="e.g., Wood Veneer Edge"
                required
              />
              {formState.name.trim() === '' && (
                <p className="text-sm text-red-500">Name is required</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                name="description"
                value={formState.description}
                onChange={handleInputChange}
                placeholder="Describe the edge option..."
                className="min-h-[100px]"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="price_per_meter">Price Per Meter ($) <span className="text-red-500">*</span></Label>
              <Input
                id="price_per_meter"
                name="price_per_meter"
                type="number"
                min="0"
                step="0.01"
                value={formState.price_per_meter}
                onChange={handleInputChange}
                required
              />
              {formState.price_per_meter < 0 && (
                <p className="text-sm text-red-500">Price cannot be negative</p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="compatible_materials">Compatible Materials</Label>
              <Select 
                name="compatible_materials"
                onValueChange={(value) => handleCompatibleMaterialsChange([...formState.compatible_materials || [], value])}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select material type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="plywood">Plywood</SelectItem>
                  <SelectItem value="mdf">MDF</SelectItem>
                  <SelectItem value="particle_board">Particle Board</SelectItem>
                  <SelectItem value="solid_wood">Solid Wood</SelectItem>
                </SelectContent>
              </Select>
              <div className="mt-2 flex flex-wrap gap-2">
                {formState.compatible_materials?.map(material => (
                  <Badge key={material} className="capitalize" variant="outline">
                    {material.replace('_', ' ')}
                    <button 
                      className="ml-2 text-red-500"
                      onClick={() => {
                        setFormState(prev => ({
                          ...prev,
                          compatible_materials: prev.compatible_materials?.filter(m => m !== material)
                        }))
                      }}
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                id="active"
                checked={formState.active}
                onCheckedChange={handleActiveToggle}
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
              onClick={() => {
                console.log("EdgeCreator: Create Edge Option button in dialog clicked")
                createNewOption()
              }}
              disabled={!isFormValid() || isSubmitting}
            >
              {isSubmitting ? "Creating..." : "Create Edge Option"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
