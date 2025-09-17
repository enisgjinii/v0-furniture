"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { calculateMaxColumns } from "@/utils/furniture-utils"
import { PlusCircle, MinusCircle, ArrowUpDown, ArrowLeftRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useFurnitureStore } from "@/store/furniture-store"
import { type ShelfPosition } from "@/store/furniture-store"

interface StructureTabProps {
  furnitureType: string
  shelfCount: number
  setShelfCount: (count: number) => void
  columnCount: number
  setColumnCount: (count: number) => void
  hasMountingStrip: boolean
  setHasMountingStrip: (has: boolean) => void
  dimensions: { width: number; height: number; depth: number }
}

export const StructureTab = ({
  furnitureType,
  shelfCount,
  setShelfCount,
  columnCount,
  setColumnCount,
  hasMountingStrip,
  setHasMountingStrip,
  dimensions,
}: StructureTabProps) => {
  const maxColumns = calculateMaxColumns(dimensions.width)
  const maxShelves = Math.floor(dimensions.height / 15) // Min 15cm between shelves

  // Get shelf and column positions from the store
  const shelfPositions = useFurnitureStore(state => state.shelfPositions)
  const columnPositions = useFurnitureStore(state => state.columnPositions)
  const updateShelfPosition = useFurnitureStore(state => state.updateShelfPosition)
  const updateColumnPosition = useFurnitureStore(state => state.updateColumnPosition)
  
  // State for tracking dragging in the visual representation
  const [draggingShelf, setDraggingShelf] = useState<number | null>(null)
  const [draggingColumn, setDraggingColumn] = useState<number | null>(null)
  
  // Calculate the compartment heights (spaces between shelves)
  const calculateCompartmentHeights = () => {
    if (shelfPositions.length === 0) {
      return [dimensions.height] // No shelves, just one compartment
    }
    
    // Sort shelf positions by their Y position
    const sortedPositions = [...shelfPositions].sort((a, b) => a.position - b.position)
    
    const heights: number[] = []
    
    // First compartment: from bottom to first shelf
    heights.push(sortedPositions[0].position)
    
    // Middle compartments: between shelves
    for (let i = 0; i < sortedPositions.length - 1; i++) {
      heights.push(sortedPositions[i + 1].position - sortedPositions[i].position)
    }
    
    // Last compartment: from last shelf to top
    heights.push(dimensions.height - sortedPositions[sortedPositions.length - 1].position)
    
    return heights
  }
  
  // Calculate the compartment widths (spaces between columns)
  const calculateCompartmentWidths = () => {
    if (columnPositions.length === 0) {
      return [dimensions.width] // No columns, just one compartment
    }
    
    // Sort column positions by their X position
    const sortedPositions = [...columnPositions].sort((a, b) => a.position - b.position)
    
    const widths: number[] = []
    
    // First compartment: from left to first column
    widths.push(sortedPositions[0].position + dimensions.width / 2)
    
    // Middle compartments: between columns
    for (let i = 0; i < sortedPositions.length - 1; i++) {
      widths.push(sortedPositions[i + 1].position - sortedPositions[i].position)
    }
    
    // Last compartment: from last column to right
    widths.push(dimensions.width / 2 - sortedPositions[sortedPositions.length - 1].position)
    
    return widths
  }
  
  // Handle shelf dragging in visual representation
  const handleShelfDragStart = (e: React.MouseEvent, index: number) => {
    e.preventDefault()
    setDraggingShelf(index)
    
    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (draggingShelf === null) return
      
      const containerRect = (moveEvent.target as Element).closest('.shelf-container')?.getBoundingClientRect()
      if (!containerRect) return
      
      // Calculate relative position in the container (0 to 1)
      const relativePosition = (moveEvent.clientY - containerRect.top) / containerRect.height
      
      // Convert to shelf position in cm, constrained between min and max
      const minPos = 0
      const maxPos = dimensions.height
      const newPosition = minPos + relativePosition * (maxPos - minPos)
      
      // Update the shelf position
      updateShelfPosition(index, newPosition)
    }
    
    const handleMouseUp = () => {
      setDraggingShelf(null)
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
    
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }
  
  // Handle column dragging in visual representation
  const handleColumnDragStart = (e: React.MouseEvent, index: number) => {
    e.preventDefault()
    setDraggingColumn(index)
    
    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (draggingColumn === null) return
      
      const containerRect = (moveEvent.target as Element).closest('.column-container')?.getBoundingClientRect()
      if (!containerRect) return
      
      // Calculate relative position in the container (0 to 1)
      const relativePosition = (moveEvent.clientX - containerRect.left) / containerRect.width
      
      // Convert to column position in cm, constrained between min and max
      const minPos = -dimensions.width / 2
      const maxPos = dimensions.width / 2
      const newPosition = minPos + relativePosition * (maxPos - minPos)
      
      // Update the column position
      updateColumnPosition(index, newPosition)
    }
    
    const handleMouseUp = () => {
      setDraggingColumn(null)
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
    
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }
  
  // Increase/decrease shelf position by a step
  const adjustShelfPosition = (index: number, direction: 'up' | 'down') => {
    const shelf = shelfPositions.find(s => s.index === index)
    if (!shelf) return
    
    const step = 5 // 5cm step
    const newPosition = direction === 'up' 
      ? Math.min(dimensions.height - 10, shelf.position + step)
      : Math.max(10, shelf.position - step)
    
    updateShelfPosition(index, newPosition)
  }
  
  // Increase/decrease column position by a step
  const adjustColumnPosition = (index: number, direction: 'left' | 'right') => {
    const column = columnPositions.find(c => c.index === index)
    if (!column) return
    
    const step = 5 // 5cm step
    const newPosition = direction === 'right' 
      ? Math.min(dimensions.width / 2 - 10, column.position + step)
      : Math.max(-dimensions.width / 2 + 10, column.position - step)
    
    updateColumnPosition(index, newPosition)
  }

  // Table type doesn't have shelves or columns
  if (furnitureType === "table") {
    return <div className="text-center text-gray-500 py-4">No additional structure options available for tables.</div>
  }

  // Sort shelf and column positions for display
  const sortedShelfPositions = [...shelfPositions].sort((a, b) => a.position - b.position)
  const sortedColumnPositions = [...columnPositions].sort((a, b) => a.position - b.position)
  
  // Calculate compartment dimensions
  const compartmentHeights = calculateCompartmentHeights()
  const compartmentWidths = calculateCompartmentWidths()

  return (
    <div className="space-y-4 md:space-y-6 max-h-[70vh] md:max-h-[none] overflow-y-auto pr-1">
      {/* Shelves section - available for all furniture types except tables */}
      <div className="space-y-3 md:space-y-4">
        <div className="flex justify-between items-center">
          <Label className="text-sm font-medium">Shelves</Label>
          <div className="flex items-center gap-1 md:gap-2">
            <Button 
              size="sm" 
              variant="outline" 
              className="h-6 w-6 md:h-7 md:w-7 p-0 min-w-0"
              onClick={() => setShelfCount(Math.max(0, shelfCount - 1))}
              disabled={shelfCount <= 0}
            >
              <MinusCircle className="h-3 w-3 md:h-4 md:w-4" />
            </Button>
            <input
              type="number"
              value={shelfCount}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                if (!isNaN(value) && value >= 0 && value <= maxShelves) {
                  setShelfCount(value);
                }
              }}
              className="text-xs md:text-sm font-medium w-10 md:w-12 text-center border border-gray-300 rounded-md h-6 md:h-7 focus:outline-none focus:ring-1 focus:ring-blue-500"
              min={0}
              max={maxShelves}
            />
            <Button 
              size="sm" 
              variant="outline" 
              className="h-6 w-6 md:h-7 md:w-7 p-0 min-w-0"
              onClick={() => setShelfCount(Math.min(maxShelves, shelfCount + 1))}
              disabled={shelfCount >= maxShelves}
            >
              <PlusCircle className="h-3 w-3 md:h-4 md:w-4" />
            </Button>
          </div>
        </div>

        <Slider
          id="shelf-count"
          value={[shelfCount]}
          min={0}
          max={maxShelves}
          step={1}
          onValueChange={(value) => setShelfCount(value[0])}
          className="mt-1"
        />

        {/* Enhanced visual representation of shelves with position controls */}
        <div className="mt-1 md:mt-2 border border-gray-200 rounded-md h-36 md:h-48 relative bg-gray-50 shelf-container">
          {/* Top panel */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gray-300"></div>
          
          {/* Bottom panel */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-300"></div>
          
          {/* Side panels */}
          <div className="absolute top-0 bottom-0 left-0 w-1 bg-gray-300"></div>
          <div className="absolute top-0 bottom-0 right-0 w-1 bg-gray-300"></div>
          
          {/* Shelves - now draggable */}
          {sortedShelfPositions.map((shelf, i) => {
            // Calculate position percentage
            const position = (shelf.position / dimensions.height) * 100;
            return (
              <div key={`shelf-${shelf.index}`} className="relative">
                <div 
                  className={`absolute left-0 right-0 h-1 ${draggingShelf === shelf.index ? 'bg-blue-500' : 'bg-gray-400'} cursor-ns-resize group`} 
                  style={{ top: `${position}%` }}
                  onMouseDown={(e) => handleShelfDragStart(e, shelf.index)}
                >
                  {/* Adjustment buttons */}
                  <div className="absolute -left-7 top-0 bottom-0 flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="h-5 w-5 p-0"
                      onClick={() => adjustShelfPosition(shelf.index, 'up')}
                    >
                      <ArrowUpDown className="h-3 w-3" />
                    </Button>
                  </div>
                  
                  {/* Position label */}
                  <div className="absolute left-1 -bottom-5 text-xs bg-white px-1 shadow-sm rounded border border-gray-200 opacity-0 group-hover:opacity-100 transition-opacity">
                    {Math.round(shelf.position)} cm
                  </div>
                </div>
              </div>
            );
          })}
          
          {/* Compartment heights */}
          {compartmentHeights.map((height, i) => {
            const top = i === 0 ? 0 : (sortedShelfPositions[i-1].position / dimensions.height) * 100;
            const bottom = i === compartmentHeights.length - 1 ? 100 : (sortedShelfPositions[i].position / dimensions.height) * 100;
            const center = top + (bottom - top) / 2;
            
            return (
              <div 
                key={`height-label-${i}`} 
                className="absolute right-1.5 text-xs text-gray-500 bg-white bg-opacity-70 px-1 rounded"
                style={{ top: `${center}%`, transform: 'translateY(-50%)' }}
              >
                {Math.round(height)} cm
              </div>
            );
          })}
        </div>
      </div>

      {/* Column dividers - available for cabinet, bookshelf, closet */}
      {["bookshelf", "cabinet", "closet", "sideboard"].includes(furnitureType) && (
        <div className="space-y-3 md:space-y-4">
          <div className="flex justify-between items-center">
            <Label className="text-sm font-medium">Column Dividers</Label>
            <div className="flex items-center gap-1 md:gap-2">
              <Button 
                size="sm" 
                variant="outline" 
                className="h-6 w-6 md:h-7 md:w-7 p-0 min-w-0"
                onClick={() => setColumnCount(Math.max(0, columnCount - 1))}
                disabled={columnCount <= 0}
              >
                <MinusCircle className="h-3 w-3 md:h-4 md:w-4" />
              </Button>
              <input
                type="number"
                value={columnCount}
                onChange={(e) => {
                  const value = parseInt(e.target.value);
                  if (!isNaN(value) && value >= 0 && value <= maxColumns) {
                    setColumnCount(value);
                  }
                }}
                className="text-xs md:text-sm font-medium w-10 md:w-12 text-center border border-gray-300 rounded-md h-6 md:h-7 focus:outline-none focus:ring-1 focus:ring-blue-500"
                min={0}
                max={maxColumns}
              />
              <Button 
                size="sm" 
                variant="outline" 
                className="h-6 w-6 md:h-7 md:w-7 p-0 min-w-0"
                onClick={() => setColumnCount(Math.min(maxColumns, columnCount + 1))}
                disabled={columnCount >= maxColumns}
              >
                <PlusCircle className="h-3 w-3 md:h-4 md:w-4" />
              </Button>
            </div>
          </div>

          <Slider
            id="column-count"
            value={[columnCount]}
            min={0}
            max={maxColumns}
            step={1}
            onValueChange={(value) => setColumnCount(value[0])}
            className="flex-1 mt-1"
          />

          {/* Enhanced visual representation of columns with position controls */}
          <div className="mt-1 md:mt-2 border border-gray-200 rounded-md h-16 md:h-20 relative bg-gray-50 column-container">
            {/* Top panel */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gray-300"></div>
            
            {/* Bottom panel */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-300"></div>
            
            {/* Side panels */}
            <div className="absolute top-0 bottom-0 left-0 w-1 bg-gray-300"></div>
            <div className="absolute top-0 bottom-0 right-0 w-1 bg-gray-300"></div>
            
            {/* Columns - now draggable */}
            {sortedColumnPositions.map((column, i) => {
              // Calculate position percentage (normalized from -width/2 to width/2)
              const position = ((column.position + dimensions.width / 2) / dimensions.width) * 100;
              return (
                <div key={`column-${column.index}`} className="relative">
                  <div 
                    className={`absolute top-0 bottom-0 w-1 ${draggingColumn === column.index ? 'bg-blue-500' : 'bg-gray-400'} cursor-ew-resize group`} 
                    style={{ left: `${position}%` }}
                    onMouseDown={(e) => handleColumnDragStart(e, column.index)}
                  >
                    {/* Adjustment buttons */}
                    <div className="absolute left-0 -top-7 flex justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="h-5 w-5 p-0"
                        onClick={() => adjustColumnPosition(column.index, 'right')}
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                      </Button>
                    </div>
                    
                    {/* Position label */}
                    <div className="absolute -left-6 top-1 text-xs bg-white px-1 shadow-sm rounded border border-gray-200 opacity-0 group-hover:opacity-100 transition-opacity">
                      {Math.round(column.position)} cm
                    </div>
                  </div>
                </div>
              );
            })}
            
            {/* Compartment widths */}
            {compartmentWidths.map((width, i) => {
              const left = i === 0 ? 0 : ((sortedColumnPositions[i-1].position + dimensions.width / 2) / dimensions.width) * 100;
              const right = i === compartmentWidths.length - 1 ? 100 : ((sortedColumnPositions[i].position + dimensions.width / 2) / dimensions.width) * 100;
              const center = left + (right - left) / 2;
              
              return (
                <div 
                  key={`width-label-${i}`} 
                  className="absolute bottom-1.5 text-xs text-gray-500 bg-white bg-opacity-70 px-1 rounded"
                  style={{ left: `${center}%`, transform: 'translateX(-50%)' }}
                >
                  {Math.round(width)} cm
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Shelf Mounting Strip - available for bookshelves and cabinets */}
      {["bookshelf", "cabinet"].includes(furnitureType) && (
        <div className="flex items-center justify-between mt-2 md:mt-4">
          <div className="flex flex-col pr-4">
            <Label htmlFor="has-mounting-strip" className="text-sm font-medium mb-0.5 md:mb-1">
              Shelf Mounting Strip
            </Label>
            <span className="text-xs text-gray-500 max-w-[200px] md:max-w-none">Add strip with mounting holes for adjustable shelves</span>
          </div>
          <Switch id="has-mounting-strip" checked={hasMountingStrip} onCheckedChange={setHasMountingStrip} />
        </div>
      )}
      
      {/* Notes about structure - more condensed on mobile */}
      <div className="text-xs text-gray-500 italic mt-2 md:mt-4">
        <p className="text-[10px] md:text-xs">Note: Changes to structure may affect compartments and pricing.</p>
        <p className="mt-0.5 md:mt-1 text-[10px] md:text-xs">Drag shelves and columns in the visual representations to adjust positions.</p>
      </div>
    </div>
  )
}
