'use client'

import { useState, useEffect } from 'react'
import { hasRole } from '@/utils/role-utils'
import Link from 'next/link'
import { 
  getAllWoodMaterials, 
} from '@/utils/wood-materials-service'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table'
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, MoreVertical, Search, Eye, ChevronDown } from 'lucide-react'
import Image from 'next/image'

interface WoodMaterial {
  id: string;
  name: string;
  description?: string;
  material_type: string;
  base_price: number;
  price_per_sqm: number;
  thumbnail_url?: string;
  wait_time_days: number;
  active: boolean;
}

export default function MaterialsManagement() {
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [filter, setFilter] = useState('')
  const [activeType, setActiveType] = useState<string | null>(null)
  
  useEffect(() => {
    async function checkAccess() {
      const canAccess = await hasRole('operator') || await hasRole('admin')
      setIsAuthorized(canAccess)
      
      if (canAccess) {
        await loadMaterials()
      }
      
      setLoading(false)
    }
    
    checkAccess()
  }, [])
  
  async function loadMaterials() {
    try {
      // Load all materials, including inactive ones
      const woodMaterials = await getAllWoodMaterials(true)
      setMaterials(woodMaterials)
    } catch (error) {
      console.error('Error loading materials:', error)
    }
  }
  
  // Get unique material types for filtering
  const materialTypes = Array.from(new Set(materials.map(material => material.material_type)))
  
  const filteredMaterials = materials.filter(material => {
    // Filter by search text
    const matchesSearch = 
      material.name.toLowerCase().includes(filter.toLowerCase()) ||
      (material.description || '').toLowerCase().includes(filter.toLowerCase())
    
    // Filter by material type
    const matchesType = !activeType || material.material_type === activeType
    
    return matchesSearch && matchesType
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
    <div className="max-w-7xl mx-auto">
      <h1 className="text-3xl font-semibold text-gray-900 mb-6">Wood Materials Management</h1>
      
      {/* Materials Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Total Materials</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{materials.length}</div>
            <p className="text-sm text-gray-500 mt-1">Materials in catalog</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Active Materials</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {materials.filter(m => m.active).length}
            </div>
            <p className="text-sm text-gray-500 mt-1">Available for customers</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Inactive Materials</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-gray-500">
              {materials.filter(m => !m.active).length}
            </div>
            <p className="text-sm text-gray-500 mt-1">Hidden from customers</p>
          </CardContent>
        </Card>
      </div>
      
      {/* Materials List */}
      <div className="bg-white shadow rounded-lg">
        <div className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200">
          <div>
            <h2 className="text-lg font-medium text-gray-900">Wood Materials</h2>
            <p className="text-sm text-gray-500 mt-1">View and check wood material details</p>
          </div>
          <div className="mt-4 sm:mt-0 flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search materials..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10 max-w-xs"
              />
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center gap-2">
                  <span>Filter by Type</span>
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem 
                  className={!activeType ? 'bg-gray-100' : ''} 
                  onClick={() => setActiveType(null)}
                >
                  All Types
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {materialTypes.map(type => (
                  <DropdownMenuItem 
                    key={type}
                    className={activeType === type ? 'bg-gray-100' : ''}
                    onClick={() => setActiveType(type)}
                  >
                    <span className="capitalize">{type}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]"></TableHead>
                <TableHead className="w-[300px]">Material Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Base Price</TableHead>
                <TableHead>Price/m²</TableHead>
                <TableHead className="text-center">Wait Time</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="w-[60px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredMaterials.map(material => (
                <TableRow key={material.id}>
                  <TableCell>
                    {material.thumbnail_url ? (
                      <div className="relative h-10 w-10 rounded overflow-hidden">
                        <Image 
                          src={material.thumbnail_url} 
                          alt={material.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-10 w-10 bg-gray-200 rounded flex items-center justify-center text-gray-500">
                        No img
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium">{material.name}</TableCell>
                  <TableCell className="capitalize">{material.material_type}</TableCell>
                  <TableCell>${material.base_price.toFixed(2)}</TableCell>
                  <TableCell>${material.price_per_sqm.toFixed(2)}/m²</TableCell>
                  <TableCell className="text-center">{material.wait_time_days} days</TableCell>
                  <TableCell className="text-center">
                    <Badge className={material.active ? 'bg-green-100 text-green-800 hover:bg-green-100' : 'bg-gray-100 text-gray-800 hover:bg-gray-100'}>
                      {material.active ? 'Active' : 'Inactive'}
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
                        <DropdownMenuItem>
                          <Link href={`/operator/materials/${material.id}`} className="flex items-center">
                            <Eye className="mr-2 h-4 w-4" />
                            <span>View Details</span>
                          </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              
              {filteredMaterials.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                    No materials found matching your filter criteria.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
} 