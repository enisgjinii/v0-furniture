'use client'

import { useState, useEffect } from 'react'
import { hasRole } from '@/utils/role-utils'
import Link from 'next/link'
import { 
  getAllHardwareComponents, 
  getHardwareComponentsByType
} from '@/utils/hardware-components-service'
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
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs"
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, MoreVertical, Search, Eye, Package, Settings } from 'lucide-react'
import Image from 'next/image'

interface HardwareComponent {
  id: string;
  type: string; 
  name: string;
  description?: string;
  price: number;
  thumbnail_url?: string;
  inventory_count: number;
  wait_time_days: number;
  active: boolean;
}

export default function ComponentsManagement() {
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [components, setComponents] = useState<HardwareComponent[]>([])
  const [filter, setFilter] = useState('')
  const [activeTab, setActiveTab] = useState('all')
  const [componentTypes, setComponentTypes] = useState<string[]>([])
  
  useEffect(() => {
    async function checkAccess() {
      const canAccess = await hasRole('operator') || await hasRole('admin')
      setIsAuthorized(canAccess)
      
      if (canAccess) {
        await loadComponents()
      }
      
      setLoading(false)
    }
    
    checkAccess()
  }, [])
  
  async function loadComponents() {
    try {
      // Load all components, including inactive ones
      const hardwareComponents = await getAllHardwareComponents(true)
      setComponents(hardwareComponents)
      
      // Extract unique component types
      const types = Array.from(new Set(hardwareComponents.map(c => c.type)))
      setComponentTypes(types)
    } catch (error) {
      console.error('Error loading components:', error)
    }
  }
  
  // Filter components based on search text and active tab
  const filteredComponents = components.filter(component => {
    // Filter by search text
    const matchesSearch = 
      component.name.toLowerCase().includes(filter.toLowerCase()) ||
      (component.description || '').toLowerCase().includes(filter.toLowerCase())
    
    // Filter by component type tab
    const matchesTab = activeTab === 'all' || component.type === activeTab
    
    return matchesSearch && matchesTab
  })
  
  // Create inventory status data
  const lowStockCount = components.filter(c => c.inventory_count < 5 && c.active).length
  const outOfStockCount = components.filter(c => c.inventory_count === 0 && c.active).length
  const healthyStockCount = components.filter(c => c.inventory_count >= 5 && c.active).length
  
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
      <h1 className="text-3xl font-semibold text-gray-900 mb-6">Hardware Components</h1>
      
      {/* Components Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Total Components</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{components.length}</div>
            <p className="text-sm text-gray-500 mt-1">Components in catalog</p>
          </CardContent>
        </Card>
        
        <Card className="border-green-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-green-700">Healthy Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">
              {healthyStockCount}
            </div>
            <p className="text-sm text-gray-500 mt-1">5+ items in stock</p>
          </CardContent>
        </Card>
        
        <Card className="border-yellow-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-yellow-700">Low Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-yellow-600">
              {lowStockCount}
            </div>
            <p className="text-sm text-gray-500 mt-1">Less than 5 in stock</p>
          </CardContent>
        </Card>
        
        <Card className="border-red-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-red-700">Out of Stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">
              {outOfStockCount}
            </div>
            <p className="text-sm text-gray-500 mt-1">Requires immediate restock</p>
          </CardContent>
        </Card>
      </div>
      
      {/* Quick Access Links */}
      <div className="flex flex-wrap gap-4 mb-8">
        <Link href="/operator/inventory">
          <Button variant="outline" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Update Inventory
          </Button>
        </Link>
        
        <Link href="/operator/components/settings">
          <Button variant="outline" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Component Settings
          </Button>
        </Link>
      </div>
      
      {/* Components List with Tabs */}
      <div className="bg-white shadow rounded-lg">
        <div className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200">
          <div>
            <h2 className="text-lg font-medium text-gray-900">Hardware Components</h2>
            <p className="text-sm text-gray-500 mt-1">View and manage hardware components</p>
          </div>
          <div className="mt-4 sm:mt-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search components..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10 max-w-xs"
              />
            </div>
          </div>
        </div>
        
        <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="border-b px-6">
            <TabsList className="bg-transparent h-12">
              <TabsTrigger 
                value="all" 
                className="data-[state=active]:bg-background data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:text-indigo-600 rounded-none px-4 h-12"
              >
                All Components
              </TabsTrigger>
              
              {componentTypes.map(type => (
                <TabsTrigger 
                  key={type}
                  value={type}
                  className="data-[state=active]:bg-background data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-indigo-600 data-[state=active]:text-indigo-600 rounded-none px-4 h-12 capitalize"
                >
                  {type}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          
          <TabsContent value={activeTab} className="mt-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px]"></TableHead>
                    <TableHead className="w-[250px]">Component Name</TableHead>
                    {activeTab === 'all' && <TableHead>Type</TableHead>}
                    <TableHead>Price</TableHead>
                    <TableHead className="text-center">Inventory</TableHead>
                    <TableHead className="text-center">Wait Time</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="w-[60px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredComponents.map(component => (
                    <TableRow key={component.id}>
                      <TableCell>
                        {component.thumbnail_url ? (
                          <div className="relative h-10 w-10 rounded overflow-hidden">
                            <Image 
                              src={component.thumbnail_url} 
                              alt={component.name}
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
                      <TableCell className="font-medium">{component.name}</TableCell>
                      {activeTab === 'all' && (
                        <TableCell className="capitalize">{component.type}</TableCell>
                      )}
                      <TableCell>${component.price.toFixed(2)}</TableCell>
                      <TableCell className="text-center">
                        <span className={`font-medium ${
                          component.inventory_count === 0
                            ? 'text-red-600' 
                            : component.inventory_count < 5
                              ? 'text-yellow-600'
                              : 'text-green-600'
                        }`}>
                          {component.inventory_count}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">{component.wait_time_days} days</TableCell>
                      <TableCell className="text-center">
                        <Badge className={component.active ? 'bg-green-100 text-green-800 hover:bg-green-100' : 'bg-gray-100 text-gray-800 hover:bg-gray-100'}>
                          {component.active ? 'Active' : 'Inactive'}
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
                              <Link href={`/operator/components/${component.id}`} className="flex items-center">
                                <Eye className="mr-2 h-4 w-4" />
                                <span>View Details</span>
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                  
                  {filteredComponents.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={activeTab === 'all' ? 8 : 7} className="text-center py-8 text-gray-500">
                        No components found matching your filter criteria.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
} 