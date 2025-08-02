"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlertTriangle, Package } from "lucide-react"

interface Material {
  id: string
  name: string
  stock_quantity: number
  min_stock_level: number
  active: boolean
}

interface MaterialInventoryWidgetProps {
  materials: Material[]
}

export function MaterialInventoryWidget({ materials }: MaterialInventoryWidgetProps) {
  const [lowStockMaterials, setLowStockMaterials] = useState<Material[]>([])

  useEffect(() => {
    const lowStock = materials.filter(
      (material) => material.active && material.stock_quantity <= material.min_stock_level,
    )
    setLowStockMaterials(lowStock)
  }, [materials])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Package className="h-5 w-5" />
          <span>Inventory Status</span>
        </CardTitle>
        <CardDescription>Material stock levels and alerts</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {materials.filter((m) => m.active && m.stock_quantity > m.min_stock_level).length}
              </div>
              <div className="text-sm text-green-700">In Stock</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{lowStockMaterials.length}</div>
              <div className="text-sm text-red-700">Low Stock</div>
            </div>
          </div>

          {lowStockMaterials.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-amber-600">
                <AlertTriangle className="h-4 w-4" />
                <span className="text-sm font-medium">Low Stock Alerts</span>
              </div>
              {lowStockMaterials.slice(0, 3).map((material) => (
                <div key={material.id} className="flex items-center justify-between p-2 bg-amber-50 rounded">
                  <span className="text-sm font-medium">{material.name}</span>
                  <Badge variant="destructive">{material.stock_quantity} left</Badge>
                </div>
              ))}
              {lowStockMaterials.length > 3 && (
                <Button variant="outline" size="sm" className="w-full bg-transparent">
                  View All ({lowStockMaterials.length - 3} more)
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default MaterialInventoryWidget
