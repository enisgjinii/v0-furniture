"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search, Package, Sofa, Bed, LampDeskIcon as Desk, Archive, Table, Armchair } from 'lucide-react'

// Comprehensive furniture library data
const furnitureLibrary = {
  seating: [
    {
      id: "chair-office",
      name: "Office Chair",
      type: "chair",
      category: "seating",
      width: 60,
      height: 120,
      depth: 60,
      description: "Ergonomic office chair with adjustable height",
      tags: ["office", "adjustable", "ergonomic"],
      icon: "🪑",
    },
    {
      id: "sofa-3seat",
      name: "3-Seat Sofa",
      type: "sofa",
      category: "seating",
      width: 200,
      height: 85,
      depth: 90,
      description: "Comfortable 3-seater sofa for living room",
      tags: ["living room", "comfort", "family"],
      icon: "🛋️",
    },
    {
      id: "armchair-classic",
      name: "Classic Armchair",
      type: "armchair",
      category: "seating",
      width: 80,
      height: 100,
      depth: 85,
      description: "Traditional armchair with wooden frame",
      tags: ["classic", "wooden", "single"],
      icon: "🪑",
    },
    {
      id: "bench-dining",
      name: "Dining Bench",
      type: "bench",
      category: "seating",
      width: 120,
      height: 45,
      depth: 35,
      description: "Simple dining bench for 2-3 people",
      tags: ["dining", "simple", "space-saving"],
      icon: "🪑",
    },
  ],
  tables: [
    {
      id: "table-dining-round",
      name: "Round Dining Table",
      type: "table",
      category: "tables",
      width: 120,
      height: 75,
      depth: 120,
      description: "Round dining table for 4 people",
      tags: ["dining", "round", "family"],
      icon: "🪑",
    },
    {
      id: "table-coffee",
      name: "Coffee Table",
      type: "table",
      category: "tables",
      width: 100,
      height: 40,
      depth: 60,
      description: "Low coffee table for living room",
      tags: ["living room", "low", "coffee"],
      icon: "🪑",
    },
    {
      id: "desk-office",
      name: "Office Desk",
      type: "desk",
      category: "tables",
      width: 140,
      height: 75,
      depth: 70,
      description: "Standard office desk with drawers",
      tags: ["office", "work", "drawers"],
      icon: "🪑",
    },
    {
      id: "table-side",
      name: "Side Table",
      type: "table",
      category: "tables",
      width: 40,
      height: 60,
      depth: 40,
      description: "Small side table for bedside or living room",
      tags: ["bedside", "small", "accent"],
      icon: "🪑",
    },
  ],
  storage: [
    {
      id: "cabinet-kitchen",
      name: "Kitchen Cabinet",
      type: "cabinet",
      category: "storage",
      width: 80,
      height: 200,
      depth: 60,
      description: "Tall kitchen cabinet with shelves and doors",
      tags: ["kitchen", "tall", "doors"],
      icon: "🗄️",
    },
    {
      id: "bookshelf-5tier",
      name: "5-Tier Bookshelf",
      type: "bookshelf",
      category: "storage",
      width: 80,
      height: 180,
      depth: 30,
      description: "Open bookshelf with 5 shelves",
      tags: ["books", "open", "display"],
      icon: "📚",
    },
    {
      id: "wardrobe-2door",
      name: "2-Door Wardrobe",
      type: "wardrobe",
      category: "storage",
      width: 120,
      height: 200,
      depth: 60,
      description: "Large wardrobe with hanging space",
      tags: ["bedroom", "clothes", "large"],
      icon: "👔",
    },
    {
      id: "chest-drawers",
      name: "Chest of Drawers",
      type: "chest",
      category: "storage",
      width: 80,
      height: 100,
      depth: 40,
      description: "4-drawer chest for bedroom storage",
      tags: ["bedroom", "drawers", "compact"],
      icon: "🗄️",
    },
    {
      id: "tv-stand",
      name: "TV Stand",
      type: "tv-stand",
      category: "storage",
      width: 150,
      height: 50,
      depth: 40,
      description: "Media console with storage compartments",
      tags: ["tv", "media", "living room"],
      icon: "📺",
    },
  ],
  bedroom: [
    {
      id: "bed-double",
      name: "Double Bed",
      type: "bed",
      category: "bedroom",
      width: 140,
      height: 100,
      depth: 200,
      description: "Standard double bed with headboard",
      tags: ["sleep", "double", "headboard"],
      icon: "🛏️",
    },
    {
      id: "bed-single",
      name: "Single Bed",
      type: "bed",
      category: "bedroom",
      width: 90,
      height: 100,
      depth: 200,
      description: "Single bed for one person",
      tags: ["sleep", "single", "compact"],
      icon: "🛏️",
    },
    {
      id: "nightstand",
      name: "Nightstand",
      type: "nightstand",
      category: "bedroom",
      width: 40,
      height: 60,
      depth: 35,
      description: "Bedside table with drawer",
      tags: ["bedside", "drawer", "small"],
      icon: "🪑",
    },
    {
      id: "dresser-mirror",
      name: "Dresser with Mirror",
      type: "dresser",
      category: "bedroom",
      width: 120,
      height: 180,
      depth: 45,
      description: "Dresser with attached mirror",
      tags: ["mirror", "dresser", "vanity"],
      icon: "🪞",
    },
  ],
}

const categoryIcons = {
  seating: Sofa,
  tables: Table,
  storage: Archive,
  bedroom: Bed,
}

interface FurnitureItem {
  id: string
  name: string
  type: string
  category: string
  width: number
  height: number
  depth: number
  description: string
  tags: string[]
  icon: string
}

export function FurnitureLibrary() {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [draggedItem, setDraggedItem] = useState<FurnitureItem | null>(null)

  // Flatten all furniture items
  const allFurniture = Object.values(furnitureLibrary).flat()

  // Filter furniture based on search and category
  const filteredFurniture = allFurniture.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesCategory = selectedCategory === "all" || item.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  // Handle drag start
  const handleDragStart = (e: React.DragEvent, item: FurnitureItem) => {
    setDraggedItem(item)
    e.dataTransfer.setData("application/json", JSON.stringify(item))
    e.dataTransfer.effectAllowed = "copy"
    
    // Create a custom drag image
    const dragImage = document.createElement("div")
    dragImage.innerHTML = `${item.icon} ${item.name}`
    dragImage.style.padding = "8px 12px"
    dragImage.style.backgroundColor = "#3b82f6"
    dragImage.style.color = "white"
    dragImage.style.borderRadius = "6px"
    dragImage.style.fontSize = "14px"
    dragImage.style.position = "absolute"
    dragImage.style.top = "-1000px"
    document.body.appendChild(dragImage)
    e.dataTransfer.setDragImage(dragImage, 0, 0)
    
    setTimeout(() => document.body.removeChild(dragImage), 0)
  }

  const handleDragEnd = () => {
    setDraggedItem(null)
  }

  // Render furniture item card
  const FurnitureCard = ({ item }: { item: FurnitureItem }) => (
    <Card
      className={`cursor-grab hover:shadow-md transition-all duration-200 ${
        draggedItem?.id === item.id ? "opacity-50 scale-95" : "hover:scale-105"
      }`}
      draggable
      onDragStart={(e) => handleDragStart(e, item)}
      onDragEnd={handleDragEnd}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="text-2xl">{item.icon}</div>
          <Badge variant="outline" className="text-xs">
            {item.category}
          </Badge>
        </div>
        <CardTitle className="text-sm font-medium">{item.name}</CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-xs text-gray-600 mb-2">{item.description}</p>
        <div className="text-xs text-gray-500 space-y-1">
          <div>W: {item.width}cm × H: {item.height}cm × D: {item.depth}cm</div>
          <div className="flex flex-wrap gap-1">
            {item.tags.slice(0, 2).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs px-1 py-0">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-lg shadow-sm border">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center gap-2 mb-3">
          <Package className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-semibold">Furniture Library</h2>
        </div>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search furniture..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Category Tabs */}
      <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="flex-1 flex flex-col">
        <TabsList className="grid w-full grid-cols-5 mx-4 mt-4">
          <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
          <TabsTrigger value="seating" className="text-xs">Seating</TabsTrigger>
          <TabsTrigger value="tables" className="text-xs">Tables</TabsTrigger>
          <TabsTrigger value="storage" className="text-xs">Storage</TabsTrigger>
          <TabsTrigger value="bedroom" className="text-xs">Bedroom</TabsTrigger>
        </TabsList>

        {/* Furniture Grid */}
        <div className="flex-1 p-4">
          <ScrollArea className="h-full">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
              {filteredFurniture.map((item) => (
                <FurnitureCard key={item.id} item={item} />
              ))}
            </div>
            
            {filteredFurniture.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No furniture found</p>
                <p className="text-sm">Try adjusting your search or category filter</p>
              </div>
            )}
          </ScrollArea>
        </div>
      </Tabs>

      {/* Instructions */}
      <div className="p-4 border-t bg-gray-50 text-xs text-gray-600">
        <p className="font-medium mb-1">💡 How to use:</p>
        <p>• Drag furniture from here to the canvas</p>
        <p>• Click furniture on canvas to select</p>
        <p>• Hold and drag selected furniture to move</p>
      </div>
    </div>
  )
}
