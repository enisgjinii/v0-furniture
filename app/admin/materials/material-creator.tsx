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
import { Plus, Trash2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from '@/components/ui/use-toast'
import { 
  createWoodMaterial, 
  WoodMaterialInput, 
  Dimension 
} from '@/utils/wood-materials-service'
import { hasRole } from '@/utils/role-utils'

// Material Types Options
const MATERIAL_TYPES = [
  'plywood',
  'mdf',
  'particleboard',
  'solid_wood',
  'melamine',
  'veneer',
  'laminate'
]

interface MaterialCreatorProps {
  onMaterialCreated: () => void;
}

export default function MaterialCreator({ onMaterialCreated }: MaterialCreatorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [formState, setFormState] = useState<WoodMaterialInput>({
    name: '',
    description: '',
    material_type: 'plywood',
    available_dimensions: [{ width: 0, height: 0, thickness: 0 }],
    base_price: 0,
    price_per_sqm: 0,
    images: [],
    wait_time_days: 5,
    active: true
  })

  // Handle input changes for form
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    
    // Handle numeric values
    if (name === 'base_price' || name === 'price_per_sqm' || name === 'wait_time_days') {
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
  
  // Handle dimension changes in form
  const handleDimensionChange = (
    index: number,
    field: keyof Dimension,
    value: string
  ) => {
    const numValue = parseFloat(value) || 0
    
    setFormState(prev => {
      const newDimensions = [...prev.available_dimensions || []]
      
      if (!newDimensions[index]) {
        newDimensions[index] = { width: 0, height: 0, thickness: 0 }
      }
      
      newDimensions[index] = { 
        ...newDimensions[index],
        [field]: numValue
      }
      
      return {
        ...prev,
        available_dimensions: newDimensions
      }
    })
  }
  
  // Add a new dimension row
  const addDimension = () => {
    setFormState(prev => ({
      ...prev,
      available_dimensions: [
        ...(prev.available_dimensions || []),
        { width: 0, height: 0, thickness: 0 }
      ]
    }))
  }
  
  // Remove a dimension row
  const removeDimension = (index: number) => {
    setFormState(prev => {
      const newDimensions = [...(prev.available_dimensions || [])]
      newDimensions.splice(index, 1)
      
      return {
        ...prev,
        available_dimensions: newDimensions.length > 0 
          ? newDimensions 
          : [{ width: 0, height: 0, thickness: 0 }] // Keep at least one
      }
    })
  }

  // Reset form to default values
  const resetForm = () => {
    setFormState({
      name: '',
      description: '',
      material_type: 'plywood',
      available_dimensions: [{ width: 0, height: 0, thickness: 0 }],
      base_price: 0,
      price_per_sqm: 0,
      images: [],
      wait_time_days: 5,
      active: true
    })
  }

  // Create new material
  const createNewMaterial = async () => {
    console.log("createNewMaterial called with formState:", formState)
    try {
      // Check if user is admin before attempting to create material
      const isAdmin = await hasRole('admin');
      console.log("Current user is admin:", isAdmin);
      
      if (!isAdmin) {
        throw new Error("User does not have admin privileges. Creation cannot proceed.");
      }
      
      console.log("About to call createWoodMaterial with:", formState);
      try {
        const result = await createWoodMaterial(formState)
        console.log("Material creation result:", result)
        
        if (!result) {
          throw new Error("Material creation returned null - check server logs");
        }
        
        toast({
          title: "Material created",
          description: "The new material was created successfully.",
          variant: "default"
        })
        
        resetForm()
        setIsOpen(false)
        onMaterialCreated() // Notify parent to reload materials
      } catch (innerError) {
        console.error('Inner error creating material:', innerError);
        // Stringify the error to get more details
        const errorDetail = typeof innerError === 'object' ? 
          JSON.stringify(innerError, Object.getOwnPropertyNames(innerError)) : String(innerError);
        console.error('Detailed error:', errorDetail);
        throw innerError;
      }
    } catch (error) {
      console.error('Error creating material:', error)
      toast({
        title: "Creation failed",
        description: `Failed to create the material: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      })
    }
  }

  return (
    <>
      <Button 
        className="bg-green-600 hover:bg-green-700"
        onClick={() => {
          console.log("Add Material button clicked")
          resetForm() // Reset form before opening
          setIsOpen(true)
        }}
      >
        <Plus className="h-4 w-4 mr-2" />
        Add Material
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Wood Material</DialogTitle>
            <DialogDescription>
              Create a new wood material option for customers.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Material Name</Label>
                <Input 
                  id="name"
                  name="name"
                  value={formState.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Premium Oak Plywood"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="material_type">Material Type</Label>
                <Select 
                  name="material_type"
                  value={formState.material_type} 
                  onValueChange={(value) => setFormState(prev => ({ ...prev, material_type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select material type" />
                  </SelectTrigger>
                  <SelectContent>
                    {MATERIAL_TYPES.map(type => (
                      <SelectItem key={type} value={type} className="capitalize">
                        {type.replace('_', ' ')}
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
              />
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="base_price">Base Price ($)</Label>
                <Input
                  id="base_price"
                  name="base_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.base_price}
                  onChange={handleInputChange}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="price_per_sqm">Price per m² ($)</Label>
                <Input
                  id="price_per_sqm"
                  name="price_per_sqm"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.price_per_sqm}
                  onChange={handleInputChange}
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
                />
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <Label>Available Dimensions</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={addDimension}
                >
                  <Plus className="h-3 w-3 mr-2" />
                  Add Size
                </Button>
              </div>
              
              {formState.available_dimensions.map((dimension, index) => (
                <div key={index} className="grid grid-cols-4 gap-2 items-end p-2 border rounded-md bg-gray-50">
                  <div className="space-y-1">
                    <Label htmlFor={`width-${index}`} className="text-xs">Width (mm)</Label>
                    <Input
                      id={`width-${index}`}
                      type="number"
                      min="0"
                      value={dimension.width}
                      onChange={(e) => handleDimensionChange(index, 'width', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <Label htmlFor={`height-${index}`} className="text-xs">Height (mm)</Label>
                    <Input
                      id={`height-${index}`}
                      type="number"
                      min="0"
                      value={dimension.height}
                      onChange={(e) => handleDimensionChange(index, 'height', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <Label htmlFor={`thickness-${index}`} className="text-xs">Thickness (mm)</Label>
                    <Input
                      id={`thickness-${index}`}
                      type="number"
                      min="0"
                      value={dimension.thickness}
                      onChange={(e) => handleDimensionChange(index, 'thickness', e.target.value)}
                    />
                  </div>
                  
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-red-500 hover:text-red-700"
                    onClick={() => removeDimension(index)}
                    disabled={formState.available_dimensions.length <= 1}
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
            >
              Cancel
            </Button>
            <Button 
              onClick={() => {
                console.log("Create Material button in dialog clicked")
                createNewMaterial()
              }}
            >
              Create Material
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
