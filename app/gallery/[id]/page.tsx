"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Settings, ShoppingCart, Share2, Heart, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment } from "@react-three/drei"
import { FurnitureModel } from "@/components/furniture-model"
import { getConfigurationById } from "@/utils/config-service"
import type { FurnitureConfig } from "@/types/config-types"

export default function GalleryItemDetailPage() {
  const params = useParams()
  const id = params.id as string

  const [item, setItem] = useState<FurnitureConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentView, setCurrentView] = useState<"front" | "side" | "top" | "3d">("3d")

  useEffect(() => {
    async function loadItem() {
      try {
        setLoading(true)
        setError(null)

        const config = await getConfigurationById(id)
        if (!config) {
          setError("Item not found")
          return
        }

        setItem(config)
      } catch (err) {
        console.error("Error loading item:", err)
        setError("Failed to load item")
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      loadItem()
    }
  }, [id])

  // Get material color for 3D rendering
  const getMaterialColor = (material: string): string => {
    switch (material) {
      case "oak":
        return "#D2B48C"
      case "walnut":
        return "#5D4037"
      case "pine":
        return "#DEB887"
      case "maple":
        return "#F5DEB3"
      default:
        return "#D2B48C"
    }
  }

  // Calculate price
  const calculatePrice = (config: FurnitureConfig): number => {
    const basePrice = 200
    const sizeMultiplier = (config.width * config.height * config.depth) / 1000000
    const materialMultiplier = config.material === "walnut" ? 1.5 : config.material === "oak" ? 1.3 : 1.0
    const featurePrice = (config.hasDoors ? 50 : 0) + config.shelfCount * 20

    return Math.round(basePrice + sizeMultiplier * 300 * materialMultiplier + featurePrice)
  }

  if (loading) {
    return (
      <div className="container py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p>Loading item details...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !item) {
    return (
      <div className="container py-8">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || "Item not found"}</p>
          <Button asChild>
            <Link href="/gallery">Back to Gallery</Link>
          </Button>
        </div>
      </div>
    )
  }

  const materialColor = getMaterialColor(item.material)
  const price = calculatePrice(item)
  const tags = [item.material, item.finish, item.hasDoors ? "doors" : "open"]

  return (
    <div className="container py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" size="sm" asChild>
          <Link href="/gallery">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Gallery
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 3D Viewer */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-0">
              <div className="aspect-square bg-gray-50 relative">
                <Canvas camera={{ position: [3, 3, 3], fov: 50 }}>
                  <ambientLight intensity={0.4} />
                  <directionalLight position={[10, 10, 5]} intensity={1} />
                  <Environment preset="studio" />

                  <FurnitureModel
                    type="closet"
                    dimensions={{
                      width: item.width,
                      height: item.height,
                      depth: item.depth,
                    }}
                    material={item.material}
                    finish={item.finish}
                    hasDoors={item.hasDoors}
                    shelfCount={item.shelfCount}
                    materialColor={materialColor}
                    position={[0, 0, 0]}
                    doorsOpen={false}
                    backPanelConfig={{
                      inset: item.hasBackPanel,
                      thickness: 18,
                    }}
                  />

                  <OrbitControls
                    enablePan={true}
                    enableZoom={true}
                    autoRotate={currentView === "3d"}
                    autoRotateSpeed={1}
                  />
                </Canvas>

                {/* View controls */}
                <div className="absolute top-4 right-4 flex flex-col gap-2">
                  <Button
                    size="sm"
                    variant={currentView === "3d" ? "default" : "outline"}
                    onClick={() => setCurrentView("3d")}
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* View Tabs */}
          <Tabs value={currentView} onValueChange={(value) => setCurrentView(value as any)}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="front">Front</TabsTrigger>
              <TabsTrigger value="side">Side</TabsTrigger>
              <TabsTrigger value="top">Top</TabsTrigger>
              <TabsTrigger value="3d">3D</TabsTrigger>
            </TabsList>
            <TabsContent value="front" className="mt-4">
              <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                <p className="text-gray-500">Front view rendering</p>
              </div>
            </TabsContent>
            <TabsContent value="side" className="mt-4">
              <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                <p className="text-gray-500">Side view rendering</p>
              </div>
            </TabsContent>
            <TabsContent value="top" className="mt-4">
              <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                <p className="text-gray-500">Top view rendering</p>
              </div>
            </TabsContent>
            <TabsContent value="3d" className="mt-4">
              <div className="text-center text-sm text-gray-600">
                <p>Interactive 3D view - drag to rotate, scroll to zoom</p>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Item Details */}
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">{item.name}</h1>
            <p className="text-gray-600 mb-4">
              Custom {item.material} furniture with {item.finish} finish
            </p>
            <div className="flex flex-wrap gap-2 mb-4">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
            <div className="text-3xl font-bold text-green-600">${price}</div>
          </div>

          <Separator />

          {/* Specifications */}
          <Card>
            <CardHeader>
              <CardTitle>Specifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Dimensions</p>
                  <p className="font-medium">
                    {item.width} × {item.height} × {item.depth} mm
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Material</p>
                  <p className="font-medium capitalize">{item.material}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Finish</p>
                  <p className="font-medium capitalize">{item.finish}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Shelves</p>
                  <p className="font-medium">{item.shelfCount}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Doors</p>
                  <p className="font-medium">{item.hasDoors ? "Yes" : "No"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Back Panel</p>
                  <p className="font-medium">{item.hasBackPanel ? "Yes" : "No"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="space-y-3">
            <Button size="lg" className="w-full" asChild>
              <Link href={`/builder?config=${item.id}`}>
                <Settings className="w-4 h-4 mr-2" />
                Customize This Design
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="w-full bg-transparent" asChild>
              <Link href={`/order?item=${item.id}`}>
                <ShoppingCart className="w-4 h-4 mr-2" />
                Order As-Is
              </Link>
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 bg-transparent">
                <Heart className="w-4 h-4 mr-2" />
                Save
              </Button>
              <Button variant="outline" className="flex-1 bg-transparent">
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </div>
          </div>

          {/* Additional Info */}
          <Card>
            <CardHeader>
              <CardTitle>About This Design</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600">
                This furniture piece was carefully designed with attention to both form and function. The{" "}
                {item.material} construction ensures durability while the {item.finish} finish provides an elegant
                appearance that will complement any space.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
