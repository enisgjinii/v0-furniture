"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Furniture2DStructureVisualizer } from "@/components/furniture-2d-structure-visualizer"
import { useFurnitureStore } from "@/store/furniture-store"
import { cn } from "@/lib/utils"
import { Info } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import type { BaseType } from "./base-tab"

interface StructureTabProps {
  furnitureType: string
  shelfCount: number
  setShelfCount: (count: number) => void
  columnCount: number
  setColumnCount: (count: number) => void
  hasMountingStrip: boolean
  setHasMountingStrip: (hasMountingStrip: boolean) => void
  dimensions: {
    width: number
    height: number
    depth: number
  }
  baseType?: BaseType
  setBaseType?: (type: BaseType) => void
}

export function StructureTab({
  furnitureType,
  shelfCount,
  setShelfCount,
  columnCount,
  setColumnCount,
  hasMountingStrip,
  setHasMountingStrip,
  dimensions,
  baseType = "standard",
  setBaseType,
}: StructureTabProps) {
  const [activeTab, setActiveTab] = useState<string>("visual")
  const removeShelf = useFurnitureStore((state) => state.removeShelf)
  const removeColumn = useFurnitureStore((state) => state.removeColumn)

  // Calculate max shelves and columns based on dimensions
  const maxShelves = Math.floor(dimensions.height / 20) // Minimum 20cm between shelves
  const maxColumns = Math.floor(dimensions.width / 20) // Minimum 20cm between columns

  // Handle adding a shelf
  const handleAddShelf = () => {
    if (shelfCount < maxShelves) {
      setShelfCount(shelfCount + 1)
    }
  }

  // Handle removing a shelf
  const handleRemoveShelf = (index: number) => {
    removeShelf(index)
    setShelfCount(shelfCount - 1)
  }

  // Handle adding a column
  const handleAddColumn = () => {
    if (columnCount < maxColumns) {
      setColumnCount(columnCount + 1)
    }
  }

  // Handle removing a column
  const handleRemoveColumn = (index: number) => {
    removeColumn(index)
    setColumnCount(columnCount - 1)
  }

  return (
    <div className="space-y-6">
      {/* Base Type Selection */}
      {setBaseType && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">Base Type</Label>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-4 w-4 text-gray-400" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">Select how your furniture will be supported</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          <RadioGroup
            value={baseType}
            onValueChange={(value) => setBaseType(value as BaseType)}
            className="grid grid-cols-2 gap-2"
          >
            <div>
              <RadioGroupItem
                value="standard"
                id="standard"
                className="peer sr-only"
                aria-label="Standard base (no legs)"
              />
              <Label
                htmlFor="standard"
                className={cn(
                  "flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-2",
                  "hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary",
                  "[&:has([data-state=checked])]:border-primary cursor-pointer",
                )}
              >
                <div className="w-full h-12 bg-gray-100 rounded flex items-center justify-center">
                  <div className="w-10 h-8 bg-amber-700 rounded-sm"></div>
                </div>
                <span className="text-xs mt-1">Standard</span>
              </Label>
            </div>

            <div>
              <RadioGroupItem value="plinth" id="plinth" className="peer sr-only" aria-label="Plinth base" />
              <Label
                htmlFor="plinth"
                className={cn(
                  "flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-2",
                  "hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary",
                  "[&:has([data-state=checked])]:border-primary cursor-pointer",
                )}
              >
                <div className="w-full h-12 bg-gray-100 rounded flex items-center justify-center">
                  <div className="w-10 h-8 bg-amber-700 rounded-sm relative">
                    <div className="absolute -bottom-1 left-0 right-0 h-2 bg-gray-400"></div>
                  </div>
                </div>
                <span className="text-xs mt-1">Plinth</span>
              </Label>
            </div>

            <div>
              <RadioGroupItem value="legs" id="legs" className="peer sr-only" aria-label="Legs" />
              <Label
                htmlFor="legs"
                className={cn(
                  "flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-2",
                  "hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary",
                  "[&:has([data-state=checked])]:border-primary cursor-pointer",
                )}
              >
                <div className="w-full h-12 bg-gray-100 rounded flex items-center justify-center">
                  <div className="w-10 h-6 bg-amber-700 rounded-sm relative">
                    <div className="absolute -bottom-3 left-0 w-1 h-3 bg-gray-600 rounded-full"></div>
                    <div className="absolute -bottom-3 right-0 w-1 h-3 bg-gray-600 rounded-full"></div>
                  </div>
                </div>
                <span className="text-xs mt-1">Legs</span>
              </Label>
            </div>

            <div>
              <RadioGroupItem
                value="floating"
                id="floating"
                className="peer sr-only"
                aria-label="Floating (wall-mounted)"
              />
              <Label
                htmlFor="floating"
                className={cn(
                  "flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-2",
                  "hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary",
                  "[&:has([data-state=checked])]:border-primary cursor-pointer",
                )}
              >
                <div className="w-full h-12 bg-gray-100 rounded flex items-center justify-center">
                  <div className="w-1 h-12 bg-gray-300 absolute left-2"></div>
                  <div className="w-10 h-8 bg-amber-700 rounded-sm ml-4"></div>
                </div>
                <span className="text-xs mt-1">Floating</span>
              </Label>
            </div>
          </RadioGroup>
        </div>
      )}

      {/* Structure Editor Tabs */}
      <Tabs defaultValue="visual" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="visual">Visual Editor</TabsTrigger>
          <TabsTrigger value="sliders">Slider Controls</TabsTrigger>
        </TabsList>

        <TabsContent value="visual" className="pt-4">
          <Furniture2DStructureVisualizer
            furnitureType={furnitureType}
            dimensions={dimensions}
            onAddShelf={handleAddShelf}
            onRemoveShelf={handleRemoveShelf}
            onAddColumn={handleAddColumn}
            onRemoveColumn={handleRemoveColumn}
            maxShelves={maxShelves}
            maxColumns={maxColumns}
          />

          <div className="text-xs text-gray-500 mt-2">
            <p>Drag shelves and columns to position them. Click the + buttons to add more.</p>
          </div>
        </TabsContent>

        <TabsContent value="sliders" className="space-y-6 pt-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="shelf-count" className="text-sm">
                Shelves
              </Label>
              <span className="text-sm font-medium">{shelfCount}</span>
            </div>
            <Slider
              id="shelf-count"
              min={0}
              max={maxShelves}
              step={1}
              value={[shelfCount]}
              onValueChange={(value) => setShelfCount(value[0])}
            />
            <p className="text-xs text-gray-500">
              {shelfCount === 0
                ? "No shelves"
                : shelfCount === 1
                  ? "1 shelf"
                  : `${shelfCount} shelves evenly distributed`}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="column-count" className="text-sm">
                Vertical Dividers
              </Label>
              <span className="text-sm font-medium">{columnCount}</span>
            </div>
            <Slider
              id="column-count"
              min={0}
              max={maxColumns}
              step={1}
              value={[columnCount]}
              onValueChange={(value) => setColumnCount(value[0])}
            />
            <p className="text-xs text-gray-500">
              {columnCount === 0
                ? "No vertical dividers"
                : columnCount === 1
                  ? "1 vertical divider"
                  : `${columnCount} vertical dividers evenly distributed`}
            </p>
          </div>
        </TabsContent>
      </Tabs>

      {/* Mounting Strip Option */}
      {furnitureType !== "table" && (
        <div className="flex items-center space-x-2 pt-2">
          <Switch id="mounting-strip" checked={hasMountingStrip} onCheckedChange={setHasMountingStrip} />
          <Label htmlFor="mounting-strip" className="text-sm">
            Include wall mounting strip
          </Label>
        </div>
      )}

      <div className="text-xs text-gray-500 mt-4 p-2 bg-blue-50 rounded-md">
        <p>
          <strong>Note:</strong> All structural changes are reflected in the 3D view, but can only be edited here in the
          sidebar. Drag the entire furniture piece in the 3D view to position it.
        </p>
      </div>
    </div>
  )
}
