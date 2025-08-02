"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { createClient } from "@supabase/supabase-js"
import { Plus, Edit, Search } from "lucide-react"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

interface WoodMaterial {
  id: string
  name: string
  description?: string
  material_type: string
  base_price: number
  price_per_sqm: number
  wait_time_days: number
  active: boolean
  stock_quantity?: number
  min_stock_level?: number
  thumbnail_url?: string
  created_at: string
  updated_at: string
}

interface EdgeOption {
  id: string
  name: string
  description?: string
  price_per_meter: number
  active: boolean
  thumbnail_url?: string
  created_at: string
}

interface HardwareComponent {
  id: string
  name: string
  description?: string
  component_type: string
  price_per_unit: number
  stock_quantity?: number
  min_stock_level?: number
  active: boolean
  created_at: string
}

export default function MaterialsPage() {
  const [woodMaterials, setWoodMaterials] = useState<WoodMaterial[]>([])
  const [edgeOptions, setEdgeOptions] = useState<EdgeOption[]>([])
  const [hardwareComponents, setHardwareComponents] = useState<HardwareComponent[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [activeTab, setActiveTab] = useState("wood")
  const [userRole, setUserRole] = useState<string>("user")
  const [showAddDialog, setShowAddDialog] = useState(false)

  useEffect(() => {
    loadMaterials()
  }, [])

  const loadMaterials = async () => {
    try {
      setLoading(true)

      // Check user role
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (session?.user?.app_metadata?.is_admin) {
        setUserRole("admin")
      }

      // Load all material types
      const [woodRes, edgeRes, hardwareRes] = await Promise.all([
        supabase.from("wood_materials").select("*").order("name"),
        supabase.from("edge_options").select("*").order("name"),
        supabase.from("hardware_components").select("*").order("name"),
      ])

      setWoodMaterials(woodRes.data || [])
      setEdgeOptions(edgeRes.data || [])
      setHardwareComponents(hardwareRes.data || [])
    } catch (error) {
      console.error("Error loading materials:", error)
    } finally {
      setLoading(false)
    }
  }

  const toggleMaterialStatus = async (type: string, id: string, currentStatus: boolean) => {
    try {
      const table = type === "wood" ? "wood_materials" : type === "edge" ? "edge_options" : "hardware_components"

      const { error } = await supabase
        .from(table)
        .update({
          active: !currentStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)

      if (error) throw error

      // Reload materials
      loadMaterials()
    } catch (error) {
      console.error("Error updating material status:", error)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: "EUR",
    }).format(amount)
  }

  const getStockStatus = (current: number, minimum: number) => {
    if (current <= minimum) return { status: "low", color: "bg-red-100 text-red-800" }
    if (current <= minimum * 1.5) return { status: "medium", color: "bg-yellow-100 text-yellow-800" }
    return { status: "good", color: "bg-green-100 text-green-800" }
  }

  const filteredWoodMaterials = woodMaterials.filter(
    (material) =>
      material.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      material.material_type.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const filteredEdgeOptions = edgeOptions.filter((edge) => edge.name.toLowerCase().includes(searchTerm.toLowerCase()))

  const filteredHardware = hardwareComponents.filter(
    (hardware) =>
      hardware.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      hardware.component_type.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Materials & Inventory</h1>
        <p className="text-gray-600 mt-2">Manage wood materials, edge options, and hardware components</p>
      </div>

      {/* Search and Actions */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4 justify-between">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search materials..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            {userRole === "admin" && (
              <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Material
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Material</DialogTitle>
                    <DialogDescription>Create a new material entry for the inventory system.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <p className="text-sm text-gray-500">Material creation form would go here...</p>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="wood">Wood Materials ({woodMaterials.length})</TabsTrigger>
          <TabsTrigger value="edge">Edge Options ({edgeOptions.length})</TabsTrigger>
          <TabsTrigger value="hardware">Hardware ({hardwareComponents.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="wood">
          <Card>
            <CardHeader>
              <CardTitle>Wood Materials</CardTitle>
              <CardDescription>Manage wood types, pricing, and inventory levels</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Base Price</TableHead>
                    <TableHead>Price per m²</TableHead>
                    <TableHead>Wait Time</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                    {userRole === "admin" && <TableHead>Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWoodMaterials.map((material) => {
                    const stockStatus = getStockStatus(material.stock_quantity || 0, material.min_stock_level || 10)
                    return (
                      <TableRow key={material.id}>
                        <TableCell className="font-medium">{material.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{material.material_type}</Badge>
                        </TableCell>
                        <TableCell>{formatCurrency(material.base_price)}</TableCell>
                        <TableCell>{formatCurrency(material.price_per_sqm)}</TableCell>
                        <TableCell>{material.wait_time_days} days</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <span>{material.stock_quantity || 0}</span>
                            <Badge className={stockStatus.color}>{stockStatus.status}</Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={material.active ? "default" : "secondary"}>
                            {material.active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        {userRole === "admin" && (
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => toggleMaterialStatus("wood", material.id, material.active)}
                              >
                                {material.active ? "Deactivate" : "Activate"}
                              </Button>
                              <Button variant="outline" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="edge">
          <Card>
            <CardHeader>
              <CardTitle>Edge Options</CardTitle>
              <CardDescription>Manage edge banding options and pricing</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Price per Meter</TableHead>
                    <TableHead>Status</TableHead>
                    {userRole === "admin" && <TableHead>Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEdgeOptions.map((edge) => (
                    <TableRow key={edge.id}>
                      <TableCell className="font-medium">{edge.name}</TableCell>
                      <TableCell>{edge.description || "No description"}</TableCell>
                      <TableCell>{formatCurrency(edge.price_per_meter)}</TableCell>
                      <TableCell>
                        <Badge variant={edge.active ? "default" : "secondary"}>
                          {edge.active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      {userRole === "admin" && (
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => toggleMaterialStatus("edge", edge.id, edge.active)}
                            >
                              {edge.active ? "Deactivate" : "Activate"}
                            </Button>
                            <Button variant="outline" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="hardware">
          <Card>
            <CardHeader>
              <CardTitle>Hardware Components</CardTitle>
              <CardDescription>Manage hinges, handles, and other hardware</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Price per Unit</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                    {userRole === "admin" && <TableHead>Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredHardware.map((hardware) => {
                    const stockStatus = getStockStatus(hardware.stock_quantity || 0, hardware.min_stock_level || 5)
                    return (
                      <TableRow key={hardware.id}>
                        <TableCell className="font-medium">{hardware.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{hardware.component_type}</Badge>
                        </TableCell>
                        <TableCell>{formatCurrency(hardware.price_per_unit)}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <span>{hardware.stock_quantity || 0}</span>
                            <Badge className={stockStatus.color}>{stockStatus.status}</Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={hardware.active ? "default" : "secondary"}>
                            {hardware.active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        {userRole === "admin" && (
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => toggleMaterialStatus("hardware", hardware.id, hardware.active)}
                              >
                                {hardware.active ? "Deactivate" : "Activate"}
                              </Button>
                              <Button variant="outline" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
