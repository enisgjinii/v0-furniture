"use client"

import type React from "react"

import { Card, CardContent } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Package } from "lucide-react"

// Simple furniture models with line-drawn style icons
const furnitureModels = [
  {
    id: "basic-wardrobe",
    name: "Basic Wardrobe",
    type: "basic-wardrobe", // Updated to match furniture constants type
    width: 60, // Updated dimensions to match 3D model
    height: 200,
    depth: 50,
    hasModel3D: true, // Added 3D model flag
    modelUrl: "/models/furniture/basic-wardrobe.glb", // Added 3D model path
    icon: (
      <svg viewBox="0 0 100 120" className="w-full h-full">
        <rect x="10" y="10" width="80" height="100" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="50" y1="10" x2="50" y2="110" stroke="currentColor" strokeWidth="1" />
        <circle cx="35" cy="40" r="2" fill="currentColor" />
        <circle cx="65" cy="40" r="2" fill="currentColor" />
        <rect x="10" y="110" width="80" height="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <text x="50" y="125" textAnchor="middle" fontSize="8" fill="currentColor">
          3D
        </text>
      </svg>
    ),
  },
  {
    id: "wardrobe-drawers",
    name: "Wardrobe with Drawers",
    type: "closet", // Updated to use existing closet type
    width: 80,
    height: 200,
    depth: 60,
    icon: (
      <svg viewBox="0 0 100 120" className="w-full h-full">
        <rect x="10" y="10" width="80" height="70" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="50" y1="10" x2="50" y2="80" stroke="currentColor" strokeWidth="1" />
        <circle cx="35" cy="30" r="2" fill="currentColor" />
        <circle cx="65" cy="30" r="2" fill="currentColor" />
        <rect x="10" y="80" width="80" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="10" y="90" width="80" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="10" y="100" width="80" height="10" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="50" cy="85" r="1.5" fill="currentColor" />
        <circle cx="50" cy="95" r="1.5" fill="currentColor" />
        <circle cx="50" cy="105" r="1.5" fill="currentColor" />
        <rect x="10" y="110" width="80" height="8" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: "closet-tall",
    name: "Tall Closet",
    type: "closet",
    width: 60,
    height: 220,
    depth: 50,
    icon: (
      <svg viewBox="0 0 80 120" className="w-full h-full">
        <rect x="15" y="5" width="50" height="110" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="40" cy="40" r="2" fill="currentColor" />
        <line x1="15" y1="60" x2="65" y2="60" stroke="currentColor" strokeWidth="1" />
        <line x1="15" y1="80" x2="65" y2="80" stroke="currentColor" strokeWidth="1" />
        <rect x="15" y="115" width="50" height="5" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: "bookshelf-5tier",
    name: "5-Tier Bookshelf",
    type: "bookshelf",
    width: 80,
    height: 180,
    depth: 30,
    icon: (
      <svg viewBox="0 0 100 120" className="w-full h-full">
        <rect x="20" y="10" width="60" height="100" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="20" y1="30" x2="80" y2="30" stroke="currentColor" strokeWidth="1" />
        <line x1="20" y1="50" x2="80" y2="50" stroke="currentColor" strokeWidth="1" />
        <line x1="20" y1="70" x2="80" y2="70" stroke="currentColor" strokeWidth="1" />
        <line x1="20" y1="90" x2="80" y2="90" stroke="currentColor" strokeWidth="1" />
        <rect x="20" y="110" width="60" height="5" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: "cabinet-kitchen",
    name: "Kitchen Cabinet",
    type: "cabinet",
    width: 80,
    height: 120,
    depth: 40,
    icon: (
      <svg viewBox="0 0 100 120" className="w-full h-full">
        <rect x="15" y="20" width="70" height="80" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="50" y1="20" x2="50" y2="100" stroke="currentColor" strokeWidth="1" />
        <circle cx="35" cy="50" r="2" fill="currentColor" />
        <circle cx="65" cy="50" r="2" fill="currentColor" />
        <line x1="15" y1="70" x2="85" y2="70" stroke="currentColor" strokeWidth="1" />
        <rect x="15" y="100" width="70" height="8" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: "table-dining",
    name: "Dining Table",
    type: "table",
    width: 160,
    height: 75,
    depth: 90,
    icon: (
      <svg viewBox="0 0 120 80" className="w-full h-full">
        <rect x="20" y="25" width="80" height="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="30" y1="33" x2="30" y2="70" stroke="currentColor" strokeWidth="3" />
        <line x1="90" y1="33" x2="90" y2="70" stroke="currentColor" strokeWidth="3" />
        <line x1="25" y1="70" x2="35" y2="70" stroke="currentColor" strokeWidth="2" />
        <line x1="85" y1="70" x2="95" y2="70" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: "desk-office",
    name: "Office Desk",
    type: "desk",
    width: 140,
    height: 75,
    depth: 70,
    icon: (
      <svg viewBox="0 0 120 80" className="w-full h-full">
        <rect x="15" y="25" width="90" height="8" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="25" y1="33" x2="25" y2="70" stroke="currentColor" strokeWidth="3" />
        <line x1="95" y1="33" x2="95" y2="70" stroke="currentColor" strokeWidth="3" />
        <rect x="75" y="40" width="25" height="15" fill="none" stroke="currentColor" strokeWidth="1" />
        <rect x="75" y="55" width="25" height="15" fill="none" stroke="currentColor" strokeWidth="1" />
        <circle cx="85" cy="47" r="1" fill="currentColor" />
        <circle cx="85" cy="62" r="1" fill="currentColor" />
        <line x1="20" y1="70" x2="30" y2="70" stroke="currentColor" strokeWidth="2" />
        <line x1="90" y1="70" x2="100" y2="70" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: "sideboard-low",
    name: "Low Sideboard",
    type: "sideboard",
    width: 160,
    height: 80,
    depth: 45,
    icon: (
      <svg viewBox="0 0 120 60" className="w-full h-full">
        <rect x="10" y="20" width="100" height="30" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="40" y1="20" x2="40" y2="50" stroke="currentColor" strokeWidth="1" />
        <line x1="80" y1="20" x2="80" y2="50" stroke="currentColor" strokeWidth="1" />
        <circle cx="25" cy="35" r="1.5" fill="currentColor" />
        <circle cx="60" cy="35" r="1.5" fill="currentColor" />
        <circle cx="95" cy="35" r="1.5" fill="currentColor" />
        <rect x="10" y="50" width="100" height="5" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
]

interface FurnitureItem {
  id: string
  name: string
  type: string
  width: number
  height: number
  depth: number
  icon: React.ReactNode
  hasModel3D?: boolean // Added optional 3D model flag
  modelUrl?: string // Added optional model URL
}

export function FurnitureLibrary() {
  const handleDragStart = (e: React.DragEvent, item: FurnitureItem) => {
    e.dataTransfer.setData(
      "application/json",
      JSON.stringify({
        id: item.id,
        name: item.name,
        type: item.type,
        width: item.width,
        height: item.height,
        depth: item.depth,
        hasModel3D: item.hasModel3D, // Include 3D model flag in drag data
        modelUrl: item.modelUrl, // Include model URL in drag data
      }),
    )
    e.dataTransfer.effectAllowed = "copy"
  }

  const FurnitureCard = ({ item }: { item: FurnitureItem }) => (
    <Card
      className="cursor-grab hover:shadow-md transition-all duration-200 hover:scale-105 border border-gray-200"
      draggable
      onDragStart={(e) => handleDragStart(e, item)}
    >
      <CardContent className="p-3">
        <div className="aspect-square bg-gray-50 rounded mb-2 p-2 flex items-center justify-center text-gray-600 relative">
          {item.icon}
          {item.hasModel3D && (
            <div className="absolute top-1 right-1 bg-blue-500 text-white text-xs px-1 py-0.5 rounded">3D</div>
          )}
        </div>
        <h3 className="font-medium text-sm text-center mb-1">{item.name}</h3>
        <div className="text-xs text-gray-500 text-center">
          <div className="font-medium">Š / V / G: (cm):</div>
          <div>
            {item.width} / {item.height} / {item.depth}
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-lg shadow-sm border">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-blue-600" />
          <h2 className="text-lg font-semibold">Furniture Library</h2>
        </div>
      </div>

      {/* Furniture Grid */}
      <div className="flex-1 p-4">
        <ScrollArea className="h-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
            {furnitureModels.map((item) => (
              <FurnitureCard key={item.id} item={item} />
            ))}
          </div>
        </ScrollArea>
      </div>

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
