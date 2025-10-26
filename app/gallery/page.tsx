"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Eye, Loader2, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment } from "@react-three/drei"
import { FurnitureModel } from "@/components/furniture-model"
import { getSupabaseClient } from "@/utils/supabase-client"
import { toast } from "@/components/ui/use-toast"

// Gallery item interface based on furniture configurations
interface GalleryItem {
  id: string
  name: string
  furniture_type?: string
  category: string
  width: number
  height: number
  depth: number
  material: string
  finish: string
  hasDoors: boolean
  hasBackPanel: boolean
  shelfCount: number
  preview_url?: string
  created_at: string
  description?: string
  price?: number
  tags?: string[]
}

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "kitchen", label: "Kitchen" },
  { value: "bedroom", label: "Bedroom" },
  { value: "bathroom", label: "Bathroom" },
  { value: "living room", label: "Living Room" },
]

export default function GalleryPage() {
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([])
  const [filteredItems, setFilteredItems] = useState<GalleryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hoveredItem, setHoveredItem] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState("all")
  const router = useRouter()

  useEffect(() => {
    async function loadGalleryItems() {
      try {
        setLoading(true)
        setError(null)

        const supabase = getSupabaseClient()

        console.log("[v0] Loading gallery items - fetching active projects...")

        const { data: configs, error: fetchError } = await supabase
          .from("furniture_configurations")
          .select("*")
          .eq("active", true)
          .order("created_at", { ascending: false })

        if (fetchError) {
          console.error("[v0] Error fetching gallery items:", fetchError)
          throw fetchError
        }

        console.log(`[v0] Found ${configs?.length || 0} active projects for gallery`)
        if (configs && configs.length > 0) {
          console.log("[v0] Sample gallery item:", {
            id: configs[0].id,
            name: configs[0].name,
            category: configs[0].category,
            furniture_type: configs[0].furniture_type,
            active: configs[0].active,
          })
        }

        // Transform configurations to gallery items
        const items: GalleryItem[] = (configs || []).map((config) => ({
          id: config.id,
          name: config.name || "Untitled Design",
          furniture_type: config.furniture_type,
          category: config.category || "living room",
          width: config.dimensions?.width || config.model_config?.width || 800,
          height: config.dimensions?.height || config.model_config?.height || 2000,
          depth: config.dimensions?.depth || config.model_config?.depth || 600,
          material: config.materials?.type || config.model_config?.material || "oak",
          finish: config.materials?.finish || config.model_config?.finish || "natural",
          hasDoors: config.configuration?.hasDoors || config.model_config?.hasDoors || false,
          hasBackPanel: config.configuration?.hasBackPanel || config.model_config?.hasBackPanel || true,
          shelfCount: config.configuration?.shelfCount || config.model_config?.shelfCount || 3,
          preview_url: config.preview_url,
          created_at: config.created_at,
          description: `Custom ${config.materials?.type || "wood"} furniture with ${config.materials?.finish || "natural"} finish`,
          price: calculatePrice(config),
          tags: [
            config.materials?.type || "wood",
            config.materials?.finish || "natural",
            config.configuration?.hasDoors ? "doors" : "open",
          ],
        }))

        console.log(
          "[v0] Processed gallery items with categories:",
          items.map((i) => ({ id: i.id, name: i.name, category: i.category })),
        )
        setGalleryItems(items)
        setFilteredItems(items)
      } catch (err) {
        console.error("Error loading gallery items:", err)
        setError("Failed to load gallery items")
      } finally {
        setLoading(false)
      }
    }

    loadGalleryItems()
  }, [])

  useEffect(() => {
    console.log("[v0] Filtering by category:", selectedCategory)
    if (selectedCategory === "all") {
      setFilteredItems(galleryItems)
    } else {
      const filtered = galleryItems.filter((item) => item.category === selectedCategory)
      console.log(`[v0] Filtered to ${filtered.length} items in category ${selectedCategory}`)
      setFilteredItems(filtered)
    }
  }, [selectedCategory, galleryItems])

  // Simple price calculation based on dimensions and features
  const calculatePrice = (config: any): number => {
    const basePrice = 200
    const width = config.dimensions?.width || config.model_config?.width || 800
    const height = config.dimensions?.height || config.model_config?.height || 2000
    const depth = config.dimensions?.depth || config.model_config?.depth || 600

    const sizeMultiplier = (width * height * depth) / 1000000 // Convert to m³
    const material = config.materials?.type || config.model_config?.material || "oak"
    const materialMultiplier = material === "walnut" ? 1.5 : material === "oak" ? 1.3 : 1.0
    const hasDoors = config.configuration?.hasDoors || config.model_config?.hasDoors || false
    const shelfCount = config.configuration?.shelfCount || config.model_config?.shelfCount || 3
    const featurePrice = (hasDoors ? 50 : 0) + shelfCount * 20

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

      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-3">
          {CATEGORIES.map((category) => (
            <Button
              key={category.value}
              variant={selectedCategory === category.value ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(category.value)}
              className={
                selectedCategory === category.value
                  ? "bg-black text-white hover:bg-black/90"
                  : "bg-white hover:bg-gray-50"
              }
            >
              {category.label}
            </Button>
          ))}
          <Badge variant="secondary" className="ml-2">
            {filteredItems.length} {filteredItems.length === 1 ? "design" : "designs"}
          </Badge>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">
            {selectedCategory === "all"
              ? "No gallery items available yet."
              : `No designs found in ${CATEGORIES.find((c) => c.value === selectedCategory)?.label} category.`}
          </p>
          <p className="text-sm text-gray-400 mb-2">
            Projects appear in the gallery when admins mark them as "Active" in My Projects.
          </p>
          <p className="text-sm text-gray-400">Create your own custom furniture design to get started!</p>
          <Button asChild className="mt-4">
            <Link href="/builder">Start Designing</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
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
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleUseAsTemplate = async () => {
    try {
      setIsLoading(true)
      console.log("[v0] Loading template configuration for item:", item.id)

      const supabase = getSupabaseClient()

      // Fetch the full configuration from the database
      const { data: config, error } = await supabase
        .from("furniture_configurations")
        .select("*")
        .eq("id", item.id)
        .single()

      if (error || !config) {
        console.error("[v0] Error fetching configuration:", error)
        throw new Error("Failed to load template configuration")
      }

      console.log("[v0] Loaded configuration:", config)

      // Prepare template data for the builder
      const templateData = {
        type: config.furniture_type || "closet",
        dimensions: config.dimensions || {
          width: item.width,
          height: item.height,
          depth: item.depth,
        },
        material: config.materials?.material || item.material,
        materialColor: config.materials?.materialColor || materialColor,
        configuration: config.configuration || {},
      }

      console.log("[v0] Prepared template data:", templateData)

      // Encode template data and redirect to builder
      const encodedTemplate = encodeURIComponent(JSON.stringify(templateData))
      console.log("[v0] Redirecting to builder with template data")

      router.push(`/builder?template=${encodedTemplate}`)
    } catch (error) {
      console.error("[v0] Error loading template:", error)
      toast({
        title: "Failed to load template",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card
      className="overflow-hidden group shadow-sm hover:shadow-lg transition-all duration-300"
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
    >
      <div className="aspect-square relative overflow-hidden bg-gray-50">
        <div className="absolute top-2 left-2 z-10">
          <Badge variant="secondary" className="text-xs bg-white/90 text-gray-700">
            {item.category}
          </Badge>
        </div>

        {isHovered ? (
          <div className="w-full h-full">
            <Canvas camera={{ position: [2, 2, 2], fov: 50 }}>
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
                enablePan={false}
                enableZoom={false}
                autoRotate
                autoRotateSpeed={2}
                maxPolarAngle={Math.PI / 2}
                minPolarAngle={Math.PI / 4}
              />
            </Canvas>

            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={handleUseAsTemplate} disabled={isLoading}>
                  <Copy className="w-4 h-4 mr-1" />
                  {isLoading ? "Loading..." : "Use as Template"}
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
          <Button
            size="sm"
            variant="outline"
            className="flex-1 bg-transparent"
            onClick={handleUseAsTemplate}
            disabled={isLoading}
          >
            <Copy className="w-4 h-4 mr-1" />
            {isLoading ? "Loading..." : "Use Template"}
          </Button>
          <Button size="sm" className="flex-1" asChild>
            <Link href={`/order?item=${item.id}`}>Order Now</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
