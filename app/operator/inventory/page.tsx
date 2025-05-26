'use client'

import { useState, useEffect } from 'react'
import { hasRole } from '@/utils/role-utils'
import Link from 'next/link'
import { 
  getAllHardwareComponents, 
  updateInventory 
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
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AlertCircle, Check, Save } from 'lucide-react'

export default function InventoryManagement() {
  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [components, setComponents] = useState<any[]>([])
  const [editableInventory, setEditableInventory] = useState<Record<string, number>>({})
  const [originalInventory, setOriginalInventory] = useState<Record<string, number>>({})
  const [saving, setSaving] = useState(false)
  const [alert, setAlert] = useState<{type: 'success' | 'error', message: string} | null>(null)
  const [filter, setFilter] = useState('')
  
  useEffect(() => {
    async function checkAccess() {
      const canAccess = await hasRole('operator') || await hasRole('admin')
      setIsAuthorized(canAccess)
      
      if (canAccess) {
        await loadInventory()
      }
      
      setLoading(false)
    }
    
    checkAccess()
  }, [])
  
  async function loadInventory() {
    try {
      // Load all components, including inactive ones for inventory management
      const hardwareComponents = await getAllHardwareComponents(true)
      
      setComponents(hardwareComponents)
      
      // Setup editable inventory state
      const inventoryState: Record<string, number> = {}
      hardwareComponents.forEach(component => {
        inventoryState[component.id] = component.inventory_count
      })
      
      setEditableInventory(inventoryState)
      setOriginalInventory({...inventoryState})
    } catch (error) {
      console.error('Error loading inventory:', error)
      setAlert({
        type: 'error',
        message: 'Failed to load inventory. Please try again.'
      })
    }
  }
  
  const handleInventoryChange = (id: string, value: string) => {
    const numValue = parseInt(value, 10) || 0
    setEditableInventory(prev => ({
      ...prev,
      [id]: numValue >= 0 ? numValue : 0
    }))
  }
  
  const hasChanges = () => {
    return Object.keys(editableInventory).some(id => 
      editableInventory[id] !== originalInventory[id]
    )
  }
  
  const saveInventoryChanges = async () => {
    try {
      setSaving(true)
      setAlert(null)
      
      const changedItems = Object.keys(editableInventory).filter(id => 
        editableInventory[id] !== originalInventory[id]
      )
      
      if (changedItems.length === 0) {
        setAlert({
          type: 'success',
          message: 'No changes to save.'
        })
        setSaving(false)
        return
      }
      
      // Save each changed inventory item
      for (const id of changedItems) {
        await updateInventory(id, editableInventory[id])
      }
      
      // Update original inventory to match the new values
      setOriginalInventory({...editableInventory})
      
      setAlert({
        type: 'success',
        message: `Successfully updated ${changedItems.length} item(s).`
      })
      
      // Reload inventory to get latest data
      await loadInventory()
    } catch (error) {
      console.error('Error saving inventory changes:', error)
      setAlert({
        type: 'error',
        message: 'Failed to save inventory changes. Please try again.'
      })
    } finally {
      setSaving(false)
    }
  }
  
  const filteredComponents = components.filter(component => 
    component.name.toLowerCase().includes(filter.toLowerCase()) ||
    component.type.toLowerCase().includes(filter.toLowerCase())
  )
  
  const lowStockItems = components.filter(component => 
    component.inventory_count < 5 && component.active
  )
  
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
      <h1 className="text-3xl font-semibold text-gray-900 mb-6">Inventory Management</h1>
      
      {alert && (
        <Alert className={`mb-6 ${alert.type === 'success' ? 'bg-green-50 border-green-600 text-green-700' : 'bg-red-50 border-red-600 text-red-700'}`}>
          <div className="flex items-center gap-2">
            {alert.type === 'success' ? (
              <Check className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            <AlertTitle>
              {alert.type === 'success' ? 'Success' : 'Error'}
            </AlertTitle>
          </div>
          <AlertDescription>
            {alert.message}
          </AlertDescription>
        </Alert>
      )}
      
      {/* Low stock alerts */}
      {lowStockItems.length > 0 && (
        <Card className="mb-6 border-yellow-300 bg-yellow-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-yellow-800">Low Stock Alert</CardTitle>
            <CardDescription className="text-yellow-700">
              The following items are running low on inventory
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc pl-5 space-y-1">
              {lowStockItems.map(item => (
                <li key={item.id} className="text-sm text-yellow-800">
                  <span className="font-medium">{item.name}</span>: Only {item.inventory_count} left in stock
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      
      {/* Inventory Management Table */}
      <div className="bg-white shadow rounded-lg">
        <div className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200">
          <div>
            <h2 className="text-lg font-medium text-gray-900">Hardware Components</h2>
            <p className="text-sm text-gray-500 mt-1">Manage inventory levels for all hardware items</p>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center gap-4">
            <Input
              type="text"
              placeholder="Filter components..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="max-w-xs"
            />
            <Button 
              onClick={saveInventoryChanges}
              disabled={!hasChanges() || saving}
              className={`flex items-center gap-2 ${hasChanges() ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
            >
              {saving ? (
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </Button>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[300px]">Component Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Price</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-center">Current Stock</TableHead>
                <TableHead className="text-center">New Stock Level</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredComponents.map(component => (
                <TableRow key={component.id}>
                  <TableCell className="font-medium">{component.name}</TableCell>
                  <TableCell className="capitalize">{component.type}</TableCell>
                  <TableCell>${component.price.toFixed(2)}</TableCell>
                  <TableCell className="text-center">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      component.active 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {component.active ? 'Active' : 'Inactive'}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <span className={`font-medium ${
                      component.inventory_count < 5 
                        ? 'text-red-600' 
                        : component.inventory_count < 10
                          ? 'text-yellow-600'
                          : 'text-green-600'
                    }`}>
                      {component.inventory_count}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <Input
                      type="number"
                      min="0"
                      value={editableInventory[component.id]}
                      onChange={(e) => handleInventoryChange(component.id, e.target.value)}
                      className={`text-center max-w-[100px] inline-block ${
                        editableInventory[component.id] !== originalInventory[component.id] 
                          ? 'border-blue-500 bg-blue-50' 
                          : ''
                      }`}
                    />
                  </TableCell>
                </TableRow>
              ))}
              
              {filteredComponents.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    No components found matching your filter criteria.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        
        {components.length > 0 && (
          <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-end">
            <Button 
              onClick={saveInventoryChanges}
              disabled={!hasChanges() || saving}
              className={`flex items-center gap-2 ${hasChanges() ? 'bg-blue-600 hover:bg-blue-700' : ''}`}
            >
              {saving ? (
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
