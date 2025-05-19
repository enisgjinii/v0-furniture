"use client"

import { useState, useEffect } from "react"
import { Loader2, Trash2, AlertCircle, Search, MoreVertical, CheckCircle, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from '@/components/ui/use-toast'
import { getAllPatterns, deletePattern, updatePattern } from "@/utils/pattern-service"
import { hasRole } from "@/utils/role-utils"
import PatternCreator from './pattern-creator'
import type { Pattern } from "@/types/pattern-types"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function PatternsAdminPage() {
  const [patterns, setPatterns] = useState<Pattern[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [filter, setFilter] = useState("")
  const [selectedPattern, setSelectedPattern] = useState<Pattern | null>(null)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [activeCategory, setActiveCategory] = useState<string | null>(null)

  useEffect(() => {
    async function checkAccess() {
      const isAdmin = await hasRole('admin')
      setIsAuthorized(isAdmin)
      
      if (isAdmin) {
        await loadPatterns()
      }
      
      setIsLoading(false)
    }
    
    checkAccess()
  }, [])

  const loadPatterns = async () => {
    try {
      console.log("PatternsPage: Loading patterns")
      setIsLoading(true)
      const data = await getAllPatterns()
      console.log("PatternsPage: Loaded patterns:", data)
      setPatterns(data)
    } catch (error) {
      console.error("PatternsPage: Error loading patterns:", error)
      toast({
        title: "Error loading patterns",
        description: "Failed to load patterns. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeletePattern = async () => {
    if (!selectedPattern) return
    
    try {
      console.log(`PatternsPage: Deleting pattern ${selectedPattern.id}`)
      await deletePattern(selectedPattern.id)
      setPatterns(patterns.filter(p => p.id !== selectedPattern.id))
      toast({
        title: "Pattern deleted",
        description: "The pattern was deleted successfully.",
        variant: "default"
      })
      setIsDeleteDialogOpen(false)
    } catch (error) {
      console.error(`PatternsPage: Error deleting pattern ${selectedPattern.id}:`, error)
      toast({
        title: "Deletion failed",
        description: "Failed to delete the pattern. Please try again.",
        variant: "destructive"
      })
    }
  }
  
  const togglePatternPremium = async (id: string, isPremium: boolean) => {
    try {
      await updatePattern(id, { is_premium: !isPremium })
      toast({
        title: "Pattern updated",
        description: `Pattern ${!isPremium ? 'set as premium' : 'set as standard'} successfully.`,
        variant: "default"
      })
      await loadPatterns()
    } catch (error) {
      console.error(`PatternsPage: Error toggling pattern premium status:`, error)
      toast({
        title: "Update failed",
        description: "Failed to update the pattern. Please try again.",
        variant: "destructive"
      })
    }
  }

  // Get unique categories for filtering
  const patternCategories = Array.from(new Set(
    patterns.map(pattern => pattern.category || pattern.finishType || 'uncategorized')
  ))

  // Filter patterns based on search text and category
  const filteredPatterns = patterns.filter(pattern => {
    // Filter by search text
    const matchesSearch = pattern.name.toLowerCase().includes(filter.toLowerCase())
    
    // Filter by category
    const patternCategory = pattern.category || pattern.finishType || 'uncategorized'
    const matchesCategory = !activeCategory || patternCategory === activeCategory
    
    return matchesSearch && matchesCategory
  })

  if (isLoading) {
    return (
      <div className="container py-12 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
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
        <h1 className="text-2xl font-semibold">Pattern Management</h1>
        <PatternCreator onPatternCreated={loadPatterns} />
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Total Patterns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{patterns.length}</div>
            <p className="text-sm text-gray-500 mt-1">Patterns in catalog</p>
          </CardContent>
        </Card>
        
        <Card>
                <CardHeader className="pb-2">
            <CardTitle>Premium Patterns</CardTitle>
                </CardHeader>
                <CardContent>
            <div className="text-3xl font-bold text-amber-600">
              {patterns.filter(p => p.is_premium).length}
                    </div>
            <p className="text-sm text-gray-500 mt-1">Premium options</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Pattern Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-indigo-600">
              {patternCategories.length}
                  </div>
            <p className="text-sm text-gray-500 mt-1">Different pattern categories</p>
                </CardContent>
              </Card>
      </div>
      
      {/* Patterns Table */}
      <div className="bg-white shadow rounded-lg">
        <div className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200">
          <div>
            <h2 className="text-lg font-medium text-gray-900">Patterns</h2>
            <p className="text-sm text-gray-500 mt-1">Manage patterns and their pricing</p>
          </div>
          
          <div className="mt-4 sm:mt-0 flex flex-col sm:flex-row gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                type="text"
                placeholder="Search patterns..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10 max-w-xs"
                    />
                  </div>

                    <Select
              value={activeCategory || 'all'} 
              onValueChange={(value) => setActiveCategory(value === 'all' ? null : value)}
                    >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by category" />
                      </SelectTrigger>
                      <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {patternCategories.map(category => (
                  <SelectItem key={category} value={category} className="capitalize">
                    {category.replace('_', ' ')}
                  </SelectItem>
                ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Color</TableHead>
                <TableHead className="w-[250px]">Pattern Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price Factor</TableHead>
                <TableHead className="text-center">Premium</TableHead>
                <TableHead className="text-center">Texture</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPatterns.map(pattern => (
                <TableRow key={pattern.id}>
                  <TableCell>
                    <div 
                      className="h-8 w-8 rounded-full border" 
                      style={{ backgroundColor: (pattern.color_hex || pattern.color || "#CCCCCC") as string }}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{pattern.name}</TableCell>
                  <TableCell className="capitalize">
                    {(pattern.category || pattern.finishType || "N/A").replace('_', ' ')}
                  </TableCell>
                  <TableCell>
                    {(pattern.price_factor || 1).toFixed(1)}x
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge 
                      className={pattern.is_premium 
                        ? 'bg-amber-100 text-amber-800 hover:bg-amber-100' 
                        : 'bg-gray-100 text-gray-800 hover:bg-gray-100'}
                    >
                      {pattern.is_premium ? 'Premium' : 'Standard'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {pattern.texture_url ? (
                      <CheckCircle className="h-5 w-5 text-green-500 mx-auto" />
                    ) : (
                      <XCircle className="h-5 w-5 text-gray-300 mx-auto" />
                    )}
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
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedPattern(pattern)
                            setIsDeleteDialogOpen(true)
                          }}
                          className="text-red-600"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          <span>Delete</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => togglePatternPremium(pattern.id, !!pattern.is_premium)}
                        >
                          {pattern.is_premium ? (
                            <>
                              <XCircle className="mr-2 h-4 w-4 text-gray-500" />
                              <span>Set as Standard</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle className="mr-2 h-4 w-4 text-amber-500" />
                              <span>Set as Premium</span>
                            </>
                          )}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
              
              {filteredPatterns.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                    No patterns found matching your filter criteria.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
                  </div>
                </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this pattern? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="flex items-center gap-3">
              {selectedPattern && (
                <div 
                  className="h-8 w-8 rounded-full border" 
                  style={{ 
                    backgroundColor: (selectedPattern.color_hex || selectedPattern.color || "#CCCCCC") as string 
                  }}
                />
              )}
              <div>
                <p className="font-medium">{selectedPattern?.name}</p>
                <p className="text-sm text-gray-500 mt-1 capitalize">
                  {(selectedPattern?.category || selectedPattern?.finishType || "N/A").replace('_', ' ')}
                </p>
                </div>
                  </div>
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
              onClick={handleDeletePattern}
            >
              Delete Pattern
                  </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
