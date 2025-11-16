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
  mountingType?: "overlay" | "inset"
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
        softClose: doorConfig.softClose !== undefined ? doorConfig.softClose : true,
        mountingType: doorConfig.mountingType || "overlay"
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
  
  const mountingOptions = [
    { id: "overlay", name: "Overlay", description: "Fronts cover the frame edges" },
    { id: "inset", name: "Inset", description: "Fronts sit within the frame" }
  ]

  const handleMountingTypeChange = (value: string) => {
    const mountingType = value as "overlay" | "inset"
    console.log("[v0] Mounting type changed to:", mountingType)
    setDoorConfig({
      ...doorConfig,
      mountingType
    })
  }
  // </CHANGE>

  // If furniture type doesn't support doors, show message
  if (!supportsDoors) {
    return (
      <div className="text-center py-4 text-gray-500">
        This furniture type doesn't support doors.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <Label htmlFor="has-doors" className="text-base">Enable Doors</Label>
          <p className="text-sm text-gray-500">Add doors to your furniture</p>
        </div>
        <Switch 
          id="has-doors" 
          checked={doorConfig.hasDoors}
          onCheckedChange={handleToggleDoors}
        />
      </div>

      {doorConfig.hasDoors && (
        <>
          <div className="space-y-3">
            <Label>Mounting Style</Label>
            <RadioGroup 
              value={doorConfig.mountingType || "overlay"} 
              onValueChange={handleMountingTypeChange}
              className="grid grid-cols-2 gap-3"
            >
              {mountingOptions.map((option) => (
                <div key={option.id}>
                  <RadioGroupItem
                    value={option.id}
                    id={`mounting-${option.id}`}
                    className="peer sr-only"
                  />
                  <Label
                    htmlFor={`mounting-${option.id}`}
                    className={`
                      flex flex-col items-start space-y-2 rounded-md border-2 p-4 cursor-pointer transition-all
                      ${doorConfig.mountingType === option.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}
                      hover:border-blue-300
                    `}
                  >
                    <span className="font-medium">{option.name}</span>
                    <span className="text-xs text-gray-500">{option.description}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

        </>
      )}
    </div>
  )
}
