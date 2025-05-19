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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from '@/components/ui/use-toast'
import { createHardwareComponent, HardwareComponentInput } from '@/utils/hardware-components-service'
import { hasRole } from '@/utils/role-utils'

// Hardware Component Types
const COMPONENT_TYPES = [
  'handle',
  'hinge',
  'slider',
  'leg',
  'drawer',
  'hanging_rod',
  'knob',
  'shelf_support',
  'other'
]

interface ComponentCreatorProps {
  onComponentCreated: () => void;
}

export default function ComponentCreator({ onComponentCreated }: ComponentCreatorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [formState, setFormState] = useState<HardwareComponentInput>({
    name: '',
    description: '',
    type: 'handle',
    specifications: {},
    price: 0,
    inventory_count: 0,
    wait_time_days: 5,
    active: true,
    images: []
  })

  // Handle input changes for form
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    
    // Handle numeric values
    if (name === 'price' || name === 'inventory_count' || name === 'wait_time_days') {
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
  
  // Handle specification changes
  const handleSpecChange = (key: string, value: string) => {
    setFormState(prev => ({
      ...prev,
      specifications: {
        ...prev.specifications,
        [key]: value
      }
    }))
  }
  
  // Add a new specification field
  const addSpecification = () => {
    const newKey = `spec_${Object.keys(formState.specifications || {}).length + 1}`
    
    setFormState(prev => ({
      ...prev,
      specifications: {
        ...prev.specifications,
        [newKey]: ''
      }
    }))
  }
  
  // Remove a specification field
  const removeSpecification = (key: string) => {
    setFormState(prev => {
      const newSpecs = { ...prev.specifications }
      delete newSpecs[key]
      
      return {
        ...prev,
        specifications: newSpecs
      }
    })
  }

  // Reset form to default values
  const resetForm = () => {
    setFormState({
      name: '',
      description: '',
      type: 'handle',
      specifications: {},
      price: 0,
      inventory_count: 0,
      wait_time_days: 5,
      active: true,
      images: []
    })
  }

  // Create new hardware component
  const createNewComponent = async () => {
    console.log("createNewComponent called with formState:", formState)
    try {
      // Check if user is admin before attempting to create component
      const isAdmin = await hasRole('admin');
      console.log("Current user is admin:", isAdmin);
      
      if (!isAdmin) {
        throw new Error("User does not have admin privileges. Creation cannot proceed.");
      }
      
      console.log("About to call createHardwareComponent with:", formState);
      const result = await createHardwareComponent(formState)
      console.log("Component creation result:", result)
      
      if (!result) {
        throw new Error("Component creation returned null - check server logs");
      }
      
      toast({
        title: "Component created",
        description: "The new component was created successfully.",
        variant: "default"
      })
      
      resetForm()
      setIsOpen(false)
      onComponentCreated() // Notify parent to reload components
    } catch (error) {
      console.error('Error creating component:', error)
      toast({
        title: "Creation failed",
        description: `Failed to create the component: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      })
    }
  }

  return (
    <>
      <Button 
        className="bg-green-600 hover:bg-green-700"
        onClick={() => {
          console.log("Add Component button clicked")
          resetForm() // Reset form before opening
          setIsOpen(true)
        }}
      >
        <Plus className="h-4 w-4 mr-2" />
        Add Component
      </Button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Hardware Component</DialogTitle>
            <DialogDescription>
              Create a new hardware component option for customers.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Component Name</Label>
                <Input 
                  id="name"
                  name="name"
                  value={formState.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Modern Cabinet Handle"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="type">Component Type</Label>
                <Select 
                  name="type"
                  value={formState.type} 
                  onValueChange={(value) => setFormState(prev => ({ ...prev, type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select component type" />
                  </SelectTrigger>
                  <SelectContent>
                    {COMPONENT_TYPES.map(type => (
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
                placeholder="Describe the component..."
                className="min-h-[100px]"
              />
            </div>
            
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Price ($)</Label>
                <Input
                  id="price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.price}
                  onChange={handleInputChange}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="inventory_count">Initial Inventory</Label>
                <Input
                  id="inventory_count"
                  name="inventory_count"
                  type="number"
                  min="0"
                  value={formState.inventory_count}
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
                console.log("Create Component button in dialog clicked")
                createNewComponent()
              }}
            >
              Create Component
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
} 