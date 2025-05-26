'use client'

import { useState, useEffect } from 'react'
import { 
  getAllEdgeOptions, 
  getEdgeOptionById, 
  createEdgeOption, 
  updateEdgeOption, 
  toggleEdgeOptionStatus,
  uploadEdgeOptionImage,
  deleteEdgeOption,
  EdgeOption,
  EdgeOptionInput
} from '@/utils/edge-options-service'
import { hasRole } from '@/utils/role-utils'
import Link from 'next/link'
import Image from 'next/image'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { 
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { toast } from '@/components/ui/use-toast'
import { 
  AlertCircle, 
  MoreVertical, 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  Upload,
  CheckCircle,
  XCircle,
  ImageIcon,
  Scissors,
  DollarSign
} from 'lucide-react'
import EdgeCreator from './edge-creator'

export default function EdgeOptionsManagement() {
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [edgeOptions, setEdgeOptions] = useState<EdgeOption[]>([])
  const [filter, setFilter] = useState('')
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedOption, setSelectedOption] = useState<EdgeOption | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [formState, setFormState] = useState<EdgeOptionInput>({
    name: '',
    description: '',
    price_per_meter: 0,
    compatible_materials: [],
    active: true,
    images: []
  })
  
  useEffect(() => {
    async function checkAccess() {
      const isAdmin = await hasRole('admin')
      setIsAuthorized(isAdmin)
      
      if (isAdmin) {
        await loadEdgeOptions()
      }
      
      setLoading(false)
    }
    
    checkAccess()
  }, [])
  
  async function loadEdgeOptions() {
    try {
      // Load all edge options, including inactive ones
      const options = await getAllEdgeOptions(true)
      setEdgeOptions(options)
    } catch (error) {
      console.error('Error loading edge options:', error)
      toast({
        title: "Error loading options",
        description: "Failed to load edge options. Please try again.",
        variant: "destructive"
      })
    }
  }
  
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
  
  // Handle file selection for uploads
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setImageFile(e.target.files[0])
    }
  }
  
  // Upload image for edge option
  const uploadImageForOption = async () => {
    if (!selectedOption || !imageFile) return
    
    try {
      setUploading(true)
      
      const imageUrl = await uploadEdgeOptionImage(imageFile, selectedOption.id)
      
      if (imageUrl) {
        // Update option with new image URL
        const updatedImages = [
          ...(selectedOption.images || []),
          { url: imageUrl, alt: selectedOption.name }
        ]
        
        // Also set as thumbnail if it's the first image
        const updates: Partial<EdgeOptionInput> = {
          images: updatedImages
        }
        
        if (!selectedOption.thumbnail_url) {
          updates.thumbnail_url = imageUrl
        }
        
        await updateEdgeOption(selectedOption.id, updates)
        
        toast({
          title: "Image uploaded",
          description: "The image was uploaded successfully.",
          variant: "default"
        })
      }
      
      // Reload options to get updated data
      await loadEdgeOptions()
    } catch (error) {
      console.error('Error uploading file:', error)
      toast({
        title: "Upload failed",
        description: "Failed to upload the image. Please try again.",
        variant: "destructive"
      })
    } finally {
      setUploading(false)
      setImageFile(null)
    }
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
  
  // Prepare form for editing option
  const prepareEditForm = (option: EdgeOption) => {
    setSelectedOption(option)
    setFormState({
      name: option.name,
      description: option.description || '',
      price_per_meter: option.price_per_meter,
      compatible_materials: option.compatible_materials || [],
      active: option.active,
      images: option.images || [],
      thumbnail_url: option.thumbnail_url
    })
    setIsEditDialogOpen(true)
  }
  
  // Toggle option active status
  const toggleOptionStatus = async (id: string, currentStatus: boolean) => {
    try {
      await toggleEdgeOptionStatus(id, !currentStatus)
      toast({
        title: "Status updated",
        description: `Edge option ${!currentStatus ? 'activated' : 'deactivated'} successfully.`,
        variant: "default"
      })
      await loadEdgeOptions()
    } catch (error) {
      console.error('Error toggling edge option status:', error)
      toast({
        title: "Status update failed",
        description: "Failed to update edge option status. Please try again.",
        variant: "destructive"
      })
    }
  }
  
  // Create new edge option
  const createNewOption = async () => {
    try {
      await createEdgeOption(formState)
      toast({
        title: "Edge option created",
        description: "The new edge option was created successfully.",
        variant: "default"
      })
      resetForm()
      setIsCreateDialogOpen(false)
      await loadEdgeOptions()
    } catch (error) {
      console.error('Error creating edge option:', error)
      toast({
        title: "Creation failed",
        description: "Failed to create the edge option. Please try again.",
        variant: "destructive"
      })
    }
  }
  
  // Update existing option
  const updateExistingOption = async () => {
    if (!selectedOption) return
    
    try {
      await updateEdgeOption(selectedOption.id, formState)
      toast({
        title: "Edge option updated",
        description: "The edge option was updated successfully.",
        variant: "default"
      })
      setIsEditDialogOpen(false)
      await loadEdgeOptions()
    } catch (error) {
      console.error('Error updating edge option:', error)
      toast({
        title: "Update failed",
        description: "Failed to update the edge option. Please try again.",
        variant: "destructive"
      })
    }
  }
  
  // Delete option
  const deleteSelectedOption = async () => {
    if (!selectedOption) return
    
    try {
      await deleteEdgeOption(selectedOption.id)
      toast({
        title: "Edge option deleted",
        description: "The edge option was deleted successfully.",
        variant: "default"
      })
      setIsDeleteDialogOpen(false)
      setSelectedOption(null)
      await loadEdgeOptions()
    } catch (error) {
      console.error('Error deleting edge option:', error)
      toast({
        title: "Deletion failed",
        description: "Failed to delete the edge option. Please try again.",
        variant: "destructive"
      })
    }
  }
  
  // Filter edge options based on search text
  const filteredOptions = edgeOptions.filter(option => {
    // Filter by search text
    return option.name.toLowerCase().includes(filter.toLowerCase()) ||
      (option.description || '').toLowerCase().includes(filter.toLowerCase())
  })
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    )
  }
  
  if (!isAuthorized) {
    return (
      <div className="bg-red-50 border-l-4 border-red-500 p-4 my-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <AlertCircle className="h-5 w-5 text-red-500" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">
              You do not have permission to access this page.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">Edge Options Management</h1>
        
        <EdgeCreator onEdgeCreated={loadEdgeOptions} />
      </div>
      
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Total Edge Options</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{edgeOptions.length}</div>
            <p className="text-sm text-gray-500 mt-1">Options in catalog</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Active Edge Options</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {edgeOptions.filter(o => o.active).length}
            </div>
            <p className="text-sm text-gray-500 mt-1">Available for customers</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Average Price</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-600">
              ${(edgeOptions.reduce((sum, opt) => sum + opt.price_per_meter, 0) / (edgeOptions.length || 1)).toFixed(2)}
            </div>
            <p className="text-sm text-gray-500 mt-1">Per meter</p>
          </CardContent>
        </Card>
      </div>
      
      {/* Edge Options Table */}
      <div className="bg-white shadow rounded-lg">
        <div className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200">
          <div>
            <h2 className="text-lg font-medium text-gray-900">Edge Options</h2>
            <p className="text-sm text-gray-500 mt-1">Manage edge finishing options and pricing</p>
          </div>
          
          <div className="mt-4 sm:mt-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search edge options..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10 max-w-xs"
              />
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]"></TableHead>
                <TableHead className="w-[250px]">Edge Option Name</TableHead>
                <TableHead>Price Per Meter</TableHead>
                <TableHead>Compatible Materials</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOptions.map(option => (
                <TableRow key={option.id}>
                  <TableCell>
                    {option.thumbnail_url ? (
                      <div className="relative h-10 w-10 rounded overflow-hidden">
                        <Image 
                          src={option.thumbnail_url} 
                          alt={option.name}
                          width={40}
                          height={40}
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-10 w-10 bg-gray-200 rounded flex items-center justify-center text-gray-500">
                        <Scissors className="h-5 w-5" />
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">{option.name}</TableCell>
                  <TableCell>${option.price_per_meter.toFixed(2)}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {option.compatible_materials?.map(material => (
                        <Badge key={material} variant="outline" className="capitalize">
                          {material.replace('_', ' ')}
                        </Badge>
                      ))}
                      {(!option.compatible_materials || option.compatible_materials.length === 0) && (
                        <span className="text-gray-400 text-sm">None specified</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge className={option.active ? 'bg-green-100 text-green-800 hover:bg-green-100' : 'bg-gray-100 text-gray-800 hover:bg-gray-100'}>
                      {option.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="h-4 w-4" />
                          <span className="sr-only">Open menu</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => prepareEditForm(option)}>
                          <Edit className="mr-2 h-4 w-4" />
                          <span>Edit</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedOption(option)
                            setIsDeleteDialogOpen(true)
                          }}
                          className="text-red-600"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          <span>Delete</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => toggleOptionStatus(option.id, option.active)}
                        >
                          {option.active ? (
                            <>
                              <XCircle className="mr-2 h-4 w-4 text-amber-500" />
                              <span>Deactivate</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle className="mr-2 h-4 w-4 text-green-500" />
                              <span>Activate</span>
                            </>
                          )}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedOption(option)
                            document.getElementById('image-upload')?.click()
                          }}
                        >
                          <ImageIcon className="mr-2 h-4 w-4" />
                          <span>Upload Image</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    
                    {/* Hidden file input for uploads */}
                    <input 
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </TableCell>
                </TableRow>
              ))}
              
              {filteredOptions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    No edge options found matching your filter criteria.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      
      {/* Edit Option Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Edge Option</DialogTitle>
            <DialogDescription>
              Update details for {selectedOption?.name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Option Name</Label>
              <Input 
                id="edit-name"
                name="name"
                value={formState.name}
                onChange={handleInputChange}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                name="description"
                value={formState.description}
                onChange={handleInputChange}
                className="min-h-[100px]"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-price_per_meter">Price Per Meter ($)</Label>
              <Input
                id="edit-price_per_meter"
                name="price_per_meter"
                type="number"
                min="0"
                step="0.01"
                value={formState.price_per_meter}
                onChange={handleInputChange}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="edit-compatible_materials">Compatible Materials</Label>
              <Select 
                name="compatible_materials"
                onValueChange={(value) => {
                  if (!formState.compatible_materials?.includes(value)) {
                    setFormState(prev => ({
                      ...prev,
                      compatible_materials: [...(prev.compatible_materials || []), value]
                    }))
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select material to add" />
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
                id="edit-active"
                checked={formState.active}
                onCheckedChange={handleActiveToggle}
              />
              <Label htmlFor="edit-active">Available for customers</Label>
            </div>
            
            {selectedOption?.images && selectedOption.images.length > 0 && (
              <div className="space-y-2">
                <Label>Current Images</Label>
                <div className="grid grid-cols-4 gap-2">
                  {selectedOption.images.map((image, index) => (
                    <div key={index} className="relative h-20 w-20 rounded overflow-hidden border">
                      <Image 
                        src={image.url} 
                        alt={image.alt || selectedOption.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={updateExistingOption}>
              Update Edge Option
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this edge option? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="font-medium">{selectedOption?.name}</p>
            <p className="text-sm text-gray-500 mt-1">
              Price: ${selectedOption?.price_per_meter.toFixed(2)} per meter
            </p>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={deleteSelectedOption}
            >
              Delete Edge Option
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Upload Dialog */}
      {imageFile && (
        <Dialog 
          open={!!imageFile} 
          onOpenChange={() => setImageFile(null)}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Upload Image</DialogTitle>
              <DialogDescription>
                Upload an image for {selectedOption?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="mb-2">Selected file: {imageFile?.name}</p>
              {imageFile?.type.startsWith('image/') && (
                <div className="mt-4">
                  <img 
                    src={URL.createObjectURL(imageFile)} 
                    alt="Preview" 
                    className="max-h-[200px] mx-auto object-contain"
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setImageFile(null)}
                disabled={uploading}
              >
                Cancel
              </Button>
              <Button 
                onClick={uploadImageForOption}
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                    Uploading...
                  </>
                ) : 'Upload Image'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
