"use client"

import { useState } from "react"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { MATERIAL_CATEGORIES } from "@/constants/furniture-constants"

export interface DrawerConfig {
  hasDrawers: boolean
  count: number
  material?: string
  color?: string
  handleType?: string
  handleColor?: string
  softClose?: boolean
  fullExtension?: boolean
  mountingType?: 'inset' | 'overlay'
}

interface DrawersTabProps {
  furnitureType: string
  drawerConfig: DrawerConfig
  setDrawerConfig: (config: DrawerConfig) => void
  compartmentHeight?: number
}

// Available drawer handle types
const DRAWER_HANDLE_TYPES = {
  bar: "Bar Handle",
  knob: "Round Knob",
  edge: "Edge Pull",
  push: "Push-to-Open"
}

// Available handle colors
const HANDLE_COLORS = {
  black: "#222222",
  white: "#FFFFFF",
  silver: "#C0C0C0",
  brass: "#B5A642"
}

// Drawer mounting types
const MOUNTING_TYPES = {
  inset: {
    name: "Inset",
    description: "Drawer front sits flush with internal frame"
  },
  overlay: {
    name: "Overlay",
    description: "Drawer front extends over panel edges"
  }
}

export const DrawersTab = ({
  furnitureType,
  drawerConfig,
  setDrawerConfig,
  compartmentHeight = 100
}: DrawersTabProps) => {
  // Check if the furniture type supports drawers
  const supportsDrawers = ["closet", "cabinet", "sideboard", "desk"].includes(furnitureType)
  
  // Calculate max drawers based on compartment height (if provided)
  const maxDrawers = compartmentHeight ? Math.floor(compartmentHeight / 15) : 5
  
  // Find selected material category for drawers
  const drawerMaterials = MATERIAL_CATEGORIES.slice(0, 3) // First three material types for drawers
  const selectedMaterial = drawerMaterials.find(mat => mat.id === drawerConfig.material) || drawerMaterials[0]
  
  // Toggle drawers on/off
  const handleToggleDrawers = () => {
    // When enabling drawers, set default options if not already set
    if (!drawerConfig.hasDrawers) {
      setDrawerConfig({
        ...drawerConfig,
        hasDrawers: true,
        count: drawerConfig.count || 2,
        // Set defaults for new drawers
        material: drawerConfig.material || drawerMaterials[0].id,
        color: drawerConfig.color || drawerMaterials[0].options[0].color,
        handleType: drawerConfig.handleType || "bar",
        handleColor: drawerConfig.handleColor || "#C0C0C0",
        softClose: drawerConfig.softClose !== undefined ? drawerConfig.softClose : true,
        fullExtension: drawerConfig.fullExtension !== undefined ? drawerConfig.fullExtension : false,
        mountingType: drawerConfig.mountingType || "overlay"
      })
    } else {
      setDrawerConfig({
        ...drawerConfig,
        hasDrawers: !drawerConfig.hasDrawers
      })
    }
  }
  
  // Handle drawer count change
  const handleDrawerCountChange = (values: number[]) => {
    setDrawerConfig({
      ...drawerConfig,
      count: values[0]
    })
  }
  
  // Handle drawer material change
  const handleMaterialChange = (material: string) => {
    // Get first color of the selected material
    const firstColor = drawerMaterials.find(mat => mat.id === material)?.options[0]?.color || "#FFFFFF"
    
    console.log("Changing drawer material:", material, "and color:", firstColor);
    
    setDrawerConfig({
      ...drawerConfig,
      material,
      color: firstColor
    })
  }
  
  // Handle drawer color change
  const handleColorChange = (color: string) => {
    console.log("Changing drawer color:", color);
    
    setDrawerConfig({
      ...drawerConfig,
      color
    })
  }
  
  // Handle handle type change
  const handleHandleTypeChange = (handleType: string) => {
    console.log("Changing drawer handle type:", handleType);
    
    setDrawerConfig({
      ...drawerConfig,
      handleType
    })
  }
  
  // Handle handle color change
  const handleHandleColorChange = (handleColor: string) => {
    console.log("Changing drawer handle color:", handleColor);
    
    setDrawerConfig({
      ...drawerConfig,
      handleColor
    })
  }
  
  // Handle soft close toggle
  const handleSoftCloseChange = () => {
    setDrawerConfig({
      ...drawerConfig,
      softClose: !drawerConfig.softClose
    })
  }
  
  // Handle full extension toggle
  const handleFullExtensionChange = () => {
    setDrawerConfig({
      ...drawerConfig,
      fullExtension: !drawerConfig.fullExtension
    })
  }
  
  // If furniture type doesn't support drawers, show message
  if (!supportsDrawers) {
    return (
      <div className="text-center py-4 text-gray-500">
        This furniture type doesn't support drawers.
      </div>
    )
  }
  
  return (
    <div className="space-y-4 md:space-y-6">
      {/* Drawers toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <Label htmlFor="drawers-toggle" className="text-sm font-medium">
            Add Drawers
          </Label>
          <p className="text-xs text-gray-500">
            Enable drawers for this furniture piece
          </p>
        </div>
        <Switch 
          id="drawers-toggle" 
          checked={drawerConfig.hasDrawers}
          onCheckedChange={handleToggleDrawers}
        />
      </div>
      
      {/* Only show drawer options if drawers are enabled */}
      {drawerConfig.hasDrawers && (
        <>
          {/* Mounting Type Selection */}
          <div>
            <Label className="mb-2 block">Mounting Type</Label>
            <RadioGroup 
              value={drawerConfig.mountingType || "overlay"} 
              onValueChange={(value: 'inset' | 'overlay') => setDrawerConfig({ ...drawerConfig, mountingType: value })}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {Object.entries(MOUNTING_TYPES).map(([id, info]) => (
                <div
                  key={id}
                  className={`
                    p-3 border rounded-md cursor-pointer
                    ${drawerConfig.mountingType === id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}
                    hover:border-blue-300 transition-colors
                  `}
                  onClick={() => setDrawerConfig({ ...drawerConfig, mountingType: id as 'inset' | 'overlay' })}
                >
                  <RadioGroupItem value={id} id={`mounting-${id}`} className="sr-only" />
                  <Label htmlFor={`mounting-${id}`} className="font-medium cursor-pointer">
                    {info.name}
                  </Label>
                  <p className="text-xs text-gray-500 mt-1">{info.description}</p>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Drawer count slider */}
          <div>
            <div className="flex justify-between mb-2">
              <Label htmlFor="drawer-count">Number of Drawers</Label>
              <span className="text-sm text-gray-500">{drawerConfig.count}</span>
            </div>
            <Slider
              id="drawer-count"
              value={[drawerConfig.count]}
              min={1}
              max={maxDrawers}
              step={1}
              onValueChange={handleDrawerCountChange}
            />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>1</span>
              <span>{maxDrawers}</span>
            </div>
          </div>
          
          {/* Drawer material */}
          <div>
            <Label className="mb-2 block">Drawer Material</Label>
            <RadioGroup 
              value={drawerConfig.material || drawerMaterials[0].id} 
              onValueChange={handleMaterialChange}
              className="flex flex-col space-y-2"
            >
              {drawerMaterials.map(material => (
                <div key={material.id} className="flex items-center space-x-2">
                  <RadioGroupItem value={material.id} id={`drawer-material-${material.id}`} />
                  <Label htmlFor={`drawer-material-${material.id}`}>{material.name}</Label>
                </div>
              ))}
            </RadioGroup>
          </div>
          
          {/* Drawer color */}
          <div>
            <Label className="mb-2 block">Drawer Color</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {selectedMaterial.options.map(option => (
                <div 
                  key={option.id} 
                  className={`
                    p-1 border-2 rounded-md cursor-pointer
                    ${option.color === drawerConfig.color ? 'border-blue-500' : 'border-transparent'}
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
              value={drawerConfig.handleType || "bar"} 
              onValueChange={handleHandleTypeChange}
              className="grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {Object.entries(DRAWER_HANDLE_TYPES).map(([id, name]) => (
                <div
                  key={id}
                  className={`
                    p-3 border rounded-md cursor-pointer
                    ${drawerConfig.handleType === id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}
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
          
          {/* Handle color (not for push handles) */}
          {drawerConfig.handleType !== "push" && (
            <div>
              <Label className="mb-2 block">Handle Color</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.entries(HANDLE_COLORS).map(([name, color]) => (
                  <div 
                    key={name} 
                    className={`
                      p-1 border-2 rounded-md cursor-pointer
                      ${color === drawerConfig.handleColor ? 'border-blue-500' : 'border-transparent'}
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
          
          {/* Drawer features toggles */}
          <div className="space-y-3">
            {/* Soft close toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <Label htmlFor="soft-close-toggle" className="text-sm font-medium">
                  Soft-Close Drawers
                </Label>
                <p className="text-xs text-gray-500">
                  Add soft-close mechanism to prevent slamming
                </p>
              </div>
              <Switch 
                id="soft-close-toggle" 
                checked={drawerConfig.softClose || false}
                onCheckedChange={handleSoftCloseChange}
              />
            </div>
            
            {/* Full extension toggle */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <Label htmlFor="full-extension-toggle" className="text-sm font-medium">
                  Full Extension Slides
                </Label>
                <p className="text-xs text-gray-500">
                  Allow drawers to open completely for better access
                </p>
              </div>
              <Switch 
                id="full-extension-toggle" 
                checked={drawerConfig.fullExtension || false}
                onCheckedChange={handleFullExtensionChange}
              />
            </div>
          </div>
        </>
      )}
      
      {/* Drawer configuration preview */}
      {drawerConfig.hasDrawers && (
        <div className="mt-4 p-3 bg-gray-50 rounded-md">
          <h3 className="text-sm font-medium mb-2">Drawer Configuration</h3>
          <div className="space-y-1 text-sm">
            <p>Number of Drawers: {drawerConfig.count}</p>
            <p>Material: {drawerMaterials.find(m => m.id === drawerConfig.material)?.name || "Custom"}</p>
            <div className="flex items-center">
              <span>Color:</span>
              <span 
                className="inline-block w-4 h-4 ml-2 align-middle border border-gray-300"
                style={{ backgroundColor: drawerConfig.color }}
              ></span>
            </div>
            <p>Mounting: {MOUNTING_TYPES[drawerConfig.mountingType as keyof typeof MOUNTING_TYPES]?.name || "Overlay"}</p>
            <p>Handle: {DRAWER_HANDLE_TYPES[drawerConfig.handleType as keyof typeof DRAWER_HANDLE_TYPES] || "Default"}</p>
            {drawerConfig.handleType !== "push" && (
              <div className="flex items-center">
                <span>Handle Color:</span>
                <span 
                  className="inline-block w-4 h-4 ml-2 align-middle border border-gray-300"
                  style={{ backgroundColor: drawerConfig.handleColor }}
                ></span>
              </div>
            )}
            <p>Soft-Close: {drawerConfig.softClose ? "Yes" : "No"}</p>
            <p>Full Extension: {drawerConfig.fullExtension ? "Yes" : "No"}</p>
          </div>
        </div>
      )}
    </div>
  )
}
