"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { ArrowRight, Eye, Settings, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment } from "@react-three/drei"
import { FurnitureModel } from "@/components/furniture-model"
import { getAllPublicConfigurations } from "@/utils/config-service"
import type { FurnitureConfig } from "@/types/config-types"

// Gallery item interface based on saved configurations
interface GalleryItem extends FurnitureConfig {
  description?: string
  price?: number
  images?: string[]
  isPublic?: boolean
  createdBy?: string
  tags?: string[]
}

export default function GalleryPage() {
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)

  // Load gallery items from saved configurations
  useEffect(() => {
    async function loadGalleryItems() {
      try {
        setLoading(true)
        setError(null)

        // Get all public configurations (created by admins)
        const configs = await getAllPublicConfigurations()

        // Transform configurations to gallery items
        const items: GalleryItem[] = configs.map((config) => ({
          ...config,
          description: `Custom ${config.material} furniture with ${config.finish} finish`,
          price: calculatePrice(config),
          isPublic: true,
          tags: [config.material, config.finish, config.hasDoors ? "doors" : "open"],
        }))

        setGalleryItems(items)
      } catch (err) {
        console.error("Error loading gallery items:", err)
        setError("Failed to load gallery items")
      } finally {
        setLoading(false)
      }
    }

    loadGalleryItems()
  }, [])

  // Simple price calculation based on dimensions and features
  const calculatePrice = (config: FurnitureConfig): number => {
    const basePrice = 200
    const sizeMultiplier = (config.width * config.height * config.depth) / 1000000 // Convert to m³
    const materialMultiplier = config.material === "walnut" ? 1.5 : config.material === "oak" ? 1.3 : 1.0
    const featurePrice = (config.hasDoors ? 50 : 0) + config.shelfCount * 20

    return Math.round(basePrice + sizeMultiplier * 300 * materialMultiplier + featurePrice)
  }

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

  if (loading) {
    return (
      <div className="container py-8 md:py-12">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p>Loading gallery items...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container py-8 md:py-12">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container py-8 md:py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Design Gallery</h1>
          <p className="text-gray-600">Browse our collection of pre-designed furniture or customize your own</p>
        </div>
        <Button asChild className="bg-black text-white hover:bg-black/90">
          <Link href="/builder">
            Design Your Own
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </div>

      {galleryItems.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">No gallery items available yet.</p>
          <p className="text-sm text-gray-400">Admins can create and publish furniture designs to appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {galleryItems.map((item) => (
            <GalleryItemCard
              key={item.id}
              item={item}
              isHovered={hoveredItem === item.id}
              onHover={() => setHoveredItem(item.id)}
              onLeave={() => setHoveredItem(null)}
              materialColor={getMaterialColor(item.material)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// Gallery item card component
interface GalleryItemCardProps {
  item: GalleryItem
  isHovered: boolean
  onHover: () => void
  onLeave: () => void
  materialColor: string
}

function GalleryItemCard({ item, isHovered, onHover, onLeave, materialColor }: GalleryItemCardProps) {
  return (
    <Card
      className="overflow-hidden group shadow-sm hover:shadow-lg transition-all duration-300"
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
    >
      <div className="aspect-square relative overflow-hidden bg-gray-50">
        {isHovered ? (
          // 3D Model View
          <div className="w-full h-full">
            <Canvas camera={{ position: [2, 2, 2], fov: 50 }}>
              <ambientLight intensity={0.4} />
              <directionalLight position={[10, 10, 5]} intensity={1} />
              <Environment preset="studio" />

              <FurnitureModel
                type="closet" // Default type, you might want to add this to your config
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
                enablePan={false}
                enableZoom={false}
                autoRotate
                autoRotateSpeed={2}
                maxPolarAngle={Math.PI / 2}
                minPolarAngle={Math.PI / 4}
              />
            </Canvas>

            {/* Overlay controls */}
            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" asChild>
                  <Link href={`/builder?config=${item.id}`}>
                    <Settings className="w-4 h-4 mr-1" />
                    Customize
                  </Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href={`/gallery/${item.id}`}>
                    <Eye className="w-4 h-4 mr-1" />
                    View Details
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        ) : (
          // Static preview image or simple 3D render
          <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-gray-300 rounded-lg mb-2 mx-auto flex items-center justify-center">
                <span className="text-2xl">🪑</span>
              </div>
              <p className="text-sm text-gray-500">Hover to view 3D</p>
            </div>
          </div>
        )}
      </div>

      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-lg line-clamp-1">{item.name}</h3>
          {item.price && <span className="font-bold text-lg">${item.price}</span>}
        </div>

        {item.description && <p className="text-sm text-gray-600 mb-3 line-clamp-2">{item.description}</p>}

        <div className="flex flex-wrap gap-1 mb-3">
          {item.tags?.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-xs">
              {tag}
            </Badge>
          ))}
        </div>

        <div className="text-xs text-gray-500 mb-3">
          {item.width}W × {item.height}H × {item.depth}D mm
        </div>

        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="flex-1 bg-transparent" asChild>
            <Link href={`/builder?config=${item.id}`}>Customize</Link>
          </Button>
          <Button size="sm" className="flex-1" asChild>
            <Link href={`/order?item=${item.id}`}>Order Now</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
