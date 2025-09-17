"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { DOOR_TYPES, MATERIAL_CATEGORIES } from "@/constants/furniture-constants"

export interface DoorConfig {
  hasDoors: boolean
  type: string
  material?: string
  color?: string
  handleType?: string
  handleColor?: string
  softClose?: boolean
}

interface DoorsTabProps {
  furnitureType: string
  doorConfig: DoorConfig
  setDoorConfig: (config: DoorConfig) => void
  columnCount: number
}

// Available door handle types
const HANDLE_TYPES = {
  bar: "Bar Handle",
  knob: "Round Knob",
  edge: "Edge Pull",
  invisible: "Invisible Push-to-Open"
}

// Available handle colors
const HANDLE_COLORS = {
  black: "#222222",
  white: "#FFFFFF",
  silver: "#C0C0C0",
  brass: "#B5A642"
}

export const DoorsTab = ({
  furnitureType,
  doorConfig,
  setDoorConfig,
  columnCount
}: DoorsTabProps) => {
  // Check if the furniture type supports doors
  const supportsDoors = ["closet", "cabinet", "sideboard"].includes(furnitureType)
  
  // Get available door types based on column count
  const availableDoorTypes = DOOR_TYPES.filter(type => {
    // For multi-column furniture with doors, show compartment options
    if (columnCount > 0) {
      return true
    } 
    // For single compartment furniture, remove "none" option if doors are enabled
    return !(doorConfig.hasDoors && type.id === "none")
  })
  
  // Find selected material category for doors
  const doorMaterials = MATERIAL_CATEGORIES.slice(0, 3) // First three material types for doors
  const selectedMaterial = doorMaterials.find(mat => mat.id === doorConfig.material) || doorMaterials[0]
  
  // Toggle doors on/off
  const handleToggleDoors = () => {
    // When enabling doors, set default type if not set
    if (!doorConfig.hasDoors && doorConfig.type === "none") {
      setDoorConfig({
        ...doorConfig,
        hasDoors: true,
        type: columnCount === 0 ? "double" : "single-left",
        // Set defaults for new doors
        material: doorConfig.material || doorMaterials[0].id,
        color: doorConfig.color || doorMaterials[0].options[0].color,
        handleType: doorConfig.handleType || "bar",
        handleColor: doorConfig.handleColor || "#C0C0C0",
        softClose: doorConfig.softClose !== undefined ? doorConfig.softClose : true
      })
    } else {
      setDoorConfig({
        ...doorConfig,
        hasDoors: !doorConfig.hasDoors
      })
    }
  }
  
  // Handle door type change
  const handleDoorTypeChange = (type: string) => {
    setDoorConfig({
      ...doorConfig,
      type
    })
  }
  
  // Handle door material change
  const handleMaterialChange = (material: string) => {
    // Get first color of the selected material
    const firstColor = doorMaterials.find(mat => mat.id === material)?.options[0]?.color || "#FFFFFF"
    
    console.log("Changing door material:", material, "and color:", firstColor);
    
    setDoorConfig({
      ...doorConfig,
      material,
      color: firstColor
    })
  }
  
  // Handle door color change
  const handleColorChange = (color: string) => {
    console.log("Changing door color:", color);
    
    setDoorConfig({
      ...doorConfig,
      color
    })
  }
  
  // Handle handle type change
  const handleHandleTypeChange = (handleType: string) => {
    setDoorConfig({
      ...doorConfig,
      handleType
    })
  }
  
  // Handle handle color change
  const handleHandleColorChange = (handleColor: string) => {
    setDoorConfig({
      ...doorConfig,
      handleColor
    })
  }
  
  // Handle soft close toggle
  const handleSoftCloseChange = () => {
    setDoorConfig({
      ...doorConfig,
      softClose: !doorConfig.softClose
    })
  }
  
  // If furniture type doesn't support doors, show message
  if (!supportsDoors) {
    return (
      <div className="text-center py-4 text-gray-500">
        This furniture type doesn't support doors.
      </div>
    )
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Doors toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <Label htmlFor="doors-toggle" className="text-sm font-medium">
            Add Doors
          </Label>
          <p className="text-xs text-gray-500">
            Enable doors for this furniture piece
          </p>
        </div>
        <Switch 
          id="doors-toggle" 
          checked={doorConfig.hasDoors}
          onCheckedChange={handleToggleDoors}
        />
      </div>

      {/* Only show door options if doors are enabled */}
      {doorConfig.hasDoors && (
        <>
          {/* Door type selection */}
          <div>
            <Label className="mb-2 block">Door Type</Label>
            <RadioGroup 
              value={doorConfig.type} 
              onValueChange={handleDoorTypeChange}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {availableDoorTypes.map(type => (
                <div
                  key={type.id}
                  className={`
                    p-3 border rounded-md cursor-pointer
                    ${doorConfig.type === type.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}
                    hover:border-blue-300 transition-colors
                  `}
                  onClick={() => handleDoorTypeChange(type.id)}
                >
                  <RadioGroupItem value={type.id} id={`door-${type.id}`} className="sr-only" />
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-gray-200 rounded-md flex items-center justify-center mr-2">
                      {/* Replace with actual icons for each door type */}
                      <span className="text-xs">{type.id.split('-')[0].charAt(0).toUpperCase()}</span>
                    </div>
                    <Label htmlFor={`door-${type.id}`} className="font-medium">
                      {type.name}
                    </Label>
                  </div>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Door material */}
          <div>
            <Label className="mb-2 block">Door Material</Label>
            <RadioGroup 
              value={doorConfig.material || doorMaterials[0].id} 
              onValueChange={handleMaterialChange}
              className="flex flex-col space-y-2"
            >
              {doorMaterials.map(material => (
                <div key={material.id} className="flex items-center space-x-2">
                  <RadioGroupItem value={material.id} id={`door-material-${material.id}`} />
                  <Label htmlFor={`door-material-${material.id}`}>{material.name}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>
          
          {/* Door color */}
          <div>
            <Label className="mb-2 block">Door Color</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {selectedMaterial.options.map(option => (
                <div 
                  key={option.id} 
                  className={`
                    p-1 border-2 rounded-md cursor-pointer
                    ${option.color === doorConfig.color ? 'border-blue-500' : 'border-transparent'}
                    hover:border-blue-300 transition-colors
                  `}
                  onClick={() => handleColorChange(option.color)}
                  title={option.name}
                >
                  <div 
                    className="w-full h-8 rounded-sm" 
                    style={{ backgroundColor: option.color }}
                  />
                </div>
                ))}
            </div>
                  </div>

          {/* Handle type */}
          <div>
            <Label className="mb-2 block">Handle Type</Label>
            <RadioGroup 
              value={doorConfig.handleType || "bar"} 
              onValueChange={handleHandleTypeChange}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {Object.entries(HANDLE_TYPES).map(([id, name]) => (
                <div
                  key={id}
                  className={`
                    p-3 border rounded-md cursor-pointer
                    ${doorConfig.handleType === id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}
                    hover:border-blue-300 transition-colors
                  `}
                  onClick={() => handleHandleTypeChange(id)}
                      >
                  <RadioGroupItem value={id} id={`handle-${id}`} className="sr-only" />
                  <Label htmlFor={`handle-${id}`} className="font-medium">
                    {name}
                  </Label>
                </div>
              ))}
            </RadioGroup>
                    </div>
          
          {/* Handle color (not for invisible handles) */}
          {doorConfig.handleType !== "invisible" && (
            <div>
              <Label className="mb-2 block">Handle Color</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.entries(HANDLE_COLORS).map(([name, color]) => (
                  <div 
                    key={name} 
                    className={`
                      p-1 border-2 rounded-md cursor-pointer
                      ${color === doorConfig.handleColor ? 'border-blue-500' : 'border-transparent'}
                      hover:border-blue-300 transition-colors
                    `}
                    onClick={() => handleHandleColorChange(color)}
                    title={name}
                  >
                    <div 
                      className="w-full h-8 rounded-sm" 
                      style={{ backgroundColor: color }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Soft close switch */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <Label htmlFor="soft-close-toggle" className="text-sm font-medium">
                Soft-Close Hinges
              </Label>
              <p className="text-xs text-gray-500">
                Add soft-close mechanism to prevent slamming
              </p>
            </div>
            <Switch 
              id="soft-close-toggle" 
              checked={doorConfig.softClose || false}
              onCheckedChange={handleSoftCloseChange}
            />
          </div>
        </>
      )}
      
      {/* Door configuration preview */}
      {doorConfig.hasDoors && (
        <div className="mt-4 p-3 bg-gray-50 rounded-md">
          <h3 className="text-sm font-medium mb-2">Door Configuration</h3>
          <div className="space-y-1 text-sm">
            <p>Door Type: {DOOR_TYPES.find(t => t.id === doorConfig.type)?.name || doorConfig.type}</p>
            <p>Material: {doorMaterials.find(m => m.id === doorConfig.material)?.name || "Custom"}</p>
            <div className="flex items-center">
              <span>Color:</span>
              <span 
                className="inline-block w-4 h-4 ml-2 align-middle border border-gray-300"
                style={{ backgroundColor: doorConfig.color }}
              ></span>
            </div>
            <p>Handle: {HANDLE_TYPES[doorConfig.handleType as keyof typeof HANDLE_TYPES] || "Default"}</p>
            {doorConfig.handleType !== "invisible" && (
              <div className="flex items-center">
                <span>Handle Color:</span>
                <span 
                  className="inline-block w-4 h-4 ml-2 align-middle border border-gray-300"
                  style={{ backgroundColor: doorConfig.handleColor }}
                ></span>
              </div>
            )}
            <p>Soft-Close: {doorConfig.softClose ? "Yes" : "No"}</p>
          </div>
        </div>
      )}
    </div>
  )
}
