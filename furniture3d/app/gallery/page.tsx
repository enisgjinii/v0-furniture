import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"

// Define a more complete type for gallery items with full furniture configuration
interface GalleryItem {
  id: string
  name: string
  type: string
  material: string
  materialColor: string
  price: number
  image: string
  description: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  configuration: {
    shelfCount?: number
    columnCount?: number
    hasDoors?: boolean
    hasDrawers?: boolean
    doorConfig?: {
      type: string
      handleType: string
      handleColor: string
    }
    drawerConfig?: {
      count: number
      handleType: string
      handleColor: string
    }
    baseConfig?: {
      type: string
      height: number
    }
    backPanelConfig?: {
      inset: boolean
      thickness: number
    }
  }
}

export default function GalleryPage() {
  // Enhanced gallery items with complete configurations
  const galleryItems: GalleryItem[] = [
    {
      id: "bookshelf-1",
      name: "Modern Bookshelf",
      type: "closet",
      material: "premium-decor",
      materialColor: "#E0CBAC", // Oak color
      price: 349,
      image: "/gallery/modern-bookshelf.jpg", // Real image path
      description: "A sleek bookshelf with adjustable shelves, perfect for displaying books and decorative items.",
      dimensions: {
        width: 800,
        height: 1800,
        depth: 350,
      },
      configuration: {
        shelfCount: 4,
        columnCount: 0,
        hasDoors: false,
        hasDrawers: false,
        backPanelConfig: {
          inset: true,
          thickness: 8,
        },
        baseConfig: {
          type: "standard",
          height: 0,
        },
      },
    },
    {
      id: "dining-table-1",
      name: "Walnut Dining Table",
      type: "table",
      material: "solid-wood",
      materialColor: "#5D4037", // Walnut color
      price: 599,
      image: "/gallery/walnut-table.jpg", // Real image path
      description: "An elegant dining table made from premium walnut, comfortably seats 6 people.",
      dimensions: {
        width: 1800,
        height: 750,
        depth: 900,
      },
      configuration: {
        baseConfig: {
          type: "legs",
          height: 150,
        },
      },
    },
    {
      id: "cabinet-1",
      name: "Storage Cabinet",
      type: "cabinet",
      material: "premium-decor",
      materialColor: "#D7CCC8", // Pine color
      price: 429,
      image: "/gallery/storage-cabinet.jpg", // Real image path
      description: "A versatile storage cabinet with both open shelving and closed compartments.",
      dimensions: {
        width: 1200,
        height: 900,
        depth: 450,
      },
      configuration: {
        shelfCount: 2,
        columnCount: 1,
        hasDoors: true,
        doorConfig: {
          type: "double",
          handleType: "bar",
          handleColor: "#C0C0C0",
        },
        backPanelConfig: {
          inset: false,
          thickness: 8,
        },
        baseConfig: {
          type: "standard",
          height: 0,
        },
      },
    },
    {
      id: "desk-1",
      name: "Modern Office Desk",
      type: "desk",
      material: "premium-decor",
      materialColor: "#D8BFD8", // Light maple color
      price: 499,
      image: "/gallery/office-desk.jpg", // Real image path
      description: "A spacious desk with clean lines and a large work surface, perfect for home office.",
      dimensions: {
        width: 1400,
        height: 750,
        depth: 700,
      },
      configuration: {
        hasDrawers: true,
        drawerConfig: {
          count: 2,
          handleType: "minimal",
          handleColor: "#303030",
        },
        baseConfig: {
          type: "legs",
          height: 150,
        },
      },
    },
    {
      id: "sideboard-1",
      name: "Media Sideboard",
      type: "sideboard",
      material: "premium-decor",
      materialColor: "#8D6E63", // Cherry color
      price: 649,
      image: "/gallery/media-sideboard.jpg", // Real image path
      description: "A stylish sideboard with ample storage for media equipment and accessories.",
      dimensions: {
        width: 1600,
        height: 600,
        depth: 450,
      },
      configuration: {
        shelfCount: 1,
        columnCount: 2,
        hasDoors: true,
        hasDrawers: true,
        doorConfig: {
          type: "double",
          handleType: "minimal",
          handleColor: "#000000",
        },
        drawerConfig: {
          count: 2,
          handleType: "minimal",
          handleColor: "#000000",
        },
        baseConfig: {
          type: "legs",
          height: 100,
        },
      },
    },
    {
      id: "compact-bookshelf-1",
      name: "Compact Bookshelf",
      type: "closet",
      material: "premium-decor",
      materialColor: "#E0CBAC", // Oak color
      price: 299,
      image: "/gallery/compact-bookshelf.jpg", // Real image path
      description: "A space-saving bookshelf design, perfect for smaller rooms or apartments.",
      dimensions: {
        width: 600,
        height: 1200,
        depth: 300,
      },
      configuration: {
        shelfCount: 3,
        columnCount: 0,
        hasDoors: false,
        backPanelConfig: {
          inset: true,
          thickness: 8,
        },
        baseConfig: {
          type: "standard",
          height: 0,
        },
      },
    },
  ]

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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {galleryItems.map((item) => (
          <div
            key={item.id}
            className="border rounded-lg overflow-hidden group shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="aspect-square relative overflow-hidden bg-gray-100">
              {/* Fallback to placeholder if image doesn't exist */}
              <img
                src={item.image || `/placeholder.svg?height=400&width=400&text=${encodeURIComponent(item.type)}`}
                alt={item.name}
                className="object-cover w-full h-full transition-transform group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <div className="flex gap-2">
                  <Button asChild size="sm" variant="secondary">
                    <Link
                      href={`/builder?template=${encodeURIComponent(
                        JSON.stringify({
                          type: item.type,
                          dimensions: item.dimensions,
                          material: item.material,
                          materialColor: item.materialColor,
                          configuration: item.configuration,
                        }),
                      )}`}
                    >
                      Customize
                    </Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href={`/order?item=${item.id}`}>Quick Buy</Link>
                  </Button>
                </div>
              </div>
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-lg">{item.name}</h3>
              <p className="text-sm text-gray-600 mt-1 line-clamp-2">{item.description}</p>
              <div className="flex justify-between items-center mt-3">
                <div className="text-sm text-gray-600">
                  {item.dimensions.width}W × {item.dimensions.height}H × {item.dimensions.depth}D mm
                </div>
                <div className="font-bold">${item.price}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
