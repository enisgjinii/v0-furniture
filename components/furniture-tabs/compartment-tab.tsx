"use client"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { useFurnitureStore } from "@/store/furniture-store"

interface CompartmentTabProps {
  furnitureType: string
}

// Define type-safe property accessor functions
function getCompartmentProperty<K extends keyof CompartmentOption>(
  config: CompartmentOption | null,
  property: K,
): CompartmentOption[K] | undefined {
  if (!config) return undefined
  return config[property]
}

function allHaveSameProperty<K extends keyof CompartmentOption>(
  configs: (CompartmentOption | null)[],
  property: K,
): boolean {
  if (configs.length === 0) return false

  const firstValue = configs[0] ? configs[0][property] : undefined
  return configs.every((config) => (config ? config[property] === firstValue : false))
}

function getCommonProperty<K extends keyof CompartmentOption>(
  configs: (CompartmentOption | null)[],
  property: K,
): CompartmentOption[K] | null {
  if (configs.length === 0) return null
  return allHaveSameProperty(configs, property) && configs[0] ? configs[0][property] : null
}

// Extract the CompartmentOption type from the store
type CompartmentOption = {
  id: string
  type: "drawer" | "shelf" | "empty" | "column"
  shelfCount?: number
  drawers?: number
  columnCount?: number
  columnPositions?: number[]
}

export const CompartmentTab = ({ furnitureType }: CompartmentTabProps) => {
  const compartmentOptions = useFurnitureStore((state) => state.compartmentOptions)
  const selectedCompartment = useFurnitureStore((state) => state.selectedCompartment)
  const selectedCompartments = useFurnitureStore((state) => state.selectedCompartments)
  const updateCompartmentOption = useFurnitureStore((state) => state.updateCompartmentOption)
  const updateMultipleCompartmentOptions = useFurnitureStore((state) => state.updateMultipleCompartmentOptions)
  const clearCompartmentSelection = useFurnitureStore((state) => state.clearCompartmentSelection)

  // Add debugging logs for compartment tab
  console.log("CompartmentTab render - selectedCompartment:", selectedCompartment)
  console.log("CompartmentTab render - selectedCompartments:", selectedCompartments)
  console.log("CompartmentTab render - compartmentOptions:", compartmentOptions)

  // Check if we're in multi-selection mode
  const isMultiSelectionMode = selectedCompartments.length > 1

  // Get the selected compartment configurations
  const selectedCompartmentConfigs = selectedCompartments
    .map((index) => {
      return compartmentOptions.find((comp) => comp.id === `compartment-${index}`) || null
    })
    .filter(Boolean) as (CompartmentOption | null)[]

  // For single selection, get the primary compartment config
  const primaryCompartmentConfig =
    selectedCompartment !== null
      ? compartmentOptions.find((comp) => comp.id === `compartment-${selectedCompartment}`)
      : null

  console.log("CompartmentTab - found primaryCompartmentConfig:", primaryCompartmentConfig)
  console.log("CompartmentTab - found selectedCompartmentConfigs:", selectedCompartmentConfigs)

  // If a primary compartment is selected but no configuration exists, create one
  useEffect(() => {
    if (selectedCompartment !== null && !primaryCompartmentConfig) {
      console.log(`No config found for primary compartment ${selectedCompartment}, creating default`)
      // Create a more distinctive default to make selection more obvious
      updateCompartmentOption(selectedCompartment, {
        type: "shelf", // Default to shelf instead of empty to make selection more obvious
        shelfCount: 2, // Default to 2 shelves
      })
    }
  }, [selectedCompartment, primaryCompartmentConfig, updateCompartmentOption])

  // Cannot edit if no compartment is selected
  if (selectedCompartments.length === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-500 mb-2">No compartment selected</p>
        <p className="text-xs text-gray-400">Click on an area within the furniture to select a compartment.</p>
        <p className="text-xs text-gray-400 mt-1">Hold Ctrl/Cmd to select multiple compartments.</p>
      </div>
    )
  }

  // Handle compartment type change for all selected compartments
  const handleTypeChange = (type: "drawer" | "shelf" | "empty" | "column") => {
    if (isMultiSelectionMode) {
      // Update all selected compartments
      updateMultipleCompartmentOptions(selectedCompartments, { type })
    } else {
      // Update just the primary compartment
      updateCompartmentOption(selectedCompartment!, { type })
    }
  }

  // Handle shelf count change for all selected compartments
  const handleShelfCountChange = (count: number) => {
    if (isMultiSelectionMode) {
      // Only update compartments that are already shelves
      const shelfCompartments = selectedCompartments.filter((index) => {
        const config = compartmentOptions.find((comp) => comp.id === `compartment-${index}`)
        return config?.type === "shelf"
      })

      if (shelfCompartments.length > 0) {
        updateMultipleCompartmentOptions(shelfCompartments, { shelfCount: count })
      }
    } else {
      // Update just the primary compartment
      updateCompartmentOption(selectedCompartment!, { shelfCount: count })
    }
  }

  // Handle drawer count change for all selected compartments
  const handleDrawerCountChange = (count: number) => {
    if (isMultiSelectionMode) {
      // Only update compartments that are already drawers
      const drawerCompartments = selectedCompartments.filter((index) => {
        const config = compartmentOptions.find((comp) => comp.id === `compartment-${index}`)
        return config?.type === "drawer"
      })

      if (drawerCompartments.length > 0) {
        updateMultipleCompartmentOptions(drawerCompartments, { drawers: count })
      }
    } else {
      // Update just the primary compartment
      updateCompartmentOption(selectedCompartment!, { drawers: count })
    }
  }

  // Add handler for column count change
  const handleColumnCountChange = (count: number) => {
    if (isMultiSelectionMode) {
      // Only update compartments that are already columns
      const columnCompartments = selectedCompartments.filter((index) => {
        const config = compartmentOptions.find((comp) => comp.id === `compartment-${index}`)
        return config?.type === "column"
      })

      if (columnCompartments.length > 0) {
        updateMultipleCompartmentOptions(columnCompartments, { columnCount: count })
      }
    } else {
      // Update just the primary compartment
      updateCompartmentOption(selectedCompartment!, { columnCount: count })
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 p-3 rounded-md mb-4">
        {isMultiSelectionMode ? (
          <>
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-medium text-blue-800">Multiple Compartments</h3>
              <Badge variant="outline" className="bg-blue-100">
                {selectedCompartments.length}
              </Badge>
            </div>
            <p className="text-xs text-blue-700 mt-1">Configure multiple compartments at once</p>
            <div className="flex flex-wrap gap-1 mt-2">
              {selectedCompartments.map((index) => (
                <Badge key={index} variant="secondary">
                  {index + 1}
                </Badge>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 text-xs w-full"
              onClick={() => clearCompartmentSelection()}
            >
              Clear Selection
            </Button>
          </>
        ) : (
          <>
            <h3 className="text-sm font-medium text-blue-800">Compartment {selectedCompartment! + 1}</h3>
            <p className="text-xs text-blue-700">Configure this compartment's features</p>
          </>
        )}
      </div>

      <div>
        <Label className="mb-2 block">
          Compartment Type
          {isMultiSelectionMode && !allHaveSameProperty(selectedCompartmentConfigs, "type") && (
            <span className="ml-2 text-xs text-amber-600">(Mixed types)</span>
          )}
        </Label>
        <RadioGroup
          value={getCommonProperty(selectedCompartmentConfigs, "type") || "mixed"}
          onValueChange={(value) => handleTypeChange(value as "drawer" | "shelf" | "empty" | "column")}
          className="flex flex-col space-y-2"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="empty" id="empty" />
            <Label htmlFor="empty">Empty Space</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="shelf" id="shelf" />
            <Label htmlFor="shelf">Shelves</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="drawer" id="drawer" />
            <Label htmlFor="drawer">Drawers</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="column" id="column" />
            <Label htmlFor="column">Columns</Label>
          </div>
          {isMultiSelectionMode && !allHaveSameProperty(selectedCompartmentConfigs, "type") && (
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="mixed" id="mixed" disabled />
              <Label htmlFor="mixed" className="text-gray-400">
                Mixed (select a type to change all)
              </Label>
            </div>
          )}
        </RadioGroup>
      </div>

      {/* Shelf configuration options - show when all compartments are shelves or some are shelves in multi-selection */}
      {((!isMultiSelectionMode && primaryCompartmentConfig?.type === "shelf") ||
        (isMultiSelectionMode && selectedCompartmentConfigs.some((config) => config?.type === "shelf"))) && (
        <div>
          <div className="flex justify-between mb-2">
            <Label htmlFor="shelf-count">
              Number of Shelves
              {isMultiSelectionMode && !allHaveSameProperty(selectedCompartmentConfigs, "shelfCount") && (
                <span className="ml-1 text-xs text-amber-600">(Mixed values)</span>
              )}
            </Label>
            <span className="text-sm text-gray-500">
              {getCommonProperty(selectedCompartmentConfigs, "shelfCount") || (isMultiSelectionMode ? "Varies" : "1")}
            </span>
          </div>
          <Slider
            id="shelf-count"
            value={[getCommonProperty(selectedCompartmentConfigs, "shelfCount") || 1]}
            min={1}
            max={5}
            step={1}
            onValueChange={(value) => handleShelfCountChange(value[0])}
          />
        </div>
      )}

      {/* Drawer configuration options - show when all compartments are drawers or some are drawers in multi-selection */}
      {((!isMultiSelectionMode && primaryCompartmentConfig?.type === "drawer") ||
        (isMultiSelectionMode && selectedCompartmentConfigs.some((config) => config?.type === "drawer"))) && (
        <div>
          <div className="flex justify-between mb-2">
            <Label htmlFor="drawer-count">
              Number of Drawers
              {isMultiSelectionMode && !allHaveSameProperty(selectedCompartmentConfigs, "drawers") && (
                <span className="ml-1 text-xs text-amber-600">(Mixed values)</span>
              )}
            </Label>
            <span className="text-sm text-gray-500">
              {getCommonProperty(selectedCompartmentConfigs, "drawers") || (isMultiSelectionMode ? "Varies" : "1")}
            </span>
          </div>
          <Slider
            id="drawer-count"
            value={[getCommonProperty(selectedCompartmentConfigs, "drawers") || 1]}
            min={1}
            max={4}
            step={1}
            onValueChange={(value) => handleDrawerCountChange(value[0])}
          />
        </div>
      )}

      {/* Column configuration options - show when compartments are set to columns */}
      {((!isMultiSelectionMode && primaryCompartmentConfig?.type === "column") ||
        (isMultiSelectionMode && selectedCompartmentConfigs.some((config) => config?.type === "column"))) && (
        <div>
          <div className="flex justify-between mb-2">
            <Label htmlFor="column-count">
              Number of Columns
              {isMultiSelectionMode && !allHaveSameProperty(selectedCompartmentConfigs, "columnCount") && (
                <span className="ml-1 text-xs text-amber-600">(Mixed values)</span>
              )}
            </Label>
            <span className="text-sm text-gray-500">
              {getCommonProperty(selectedCompartmentConfigs, "columnCount") || (isMultiSelectionMode ? "Varies" : "1")}
            </span>
          </div>
          <Slider
            id="column-count"
            value={[getCommonProperty(selectedCompartmentConfigs, "columnCount") || 1]}
            min={1}
            max={4}
            step={1}
            onValueChange={(value) => handleColumnCountChange(value[0])}
          />
          <p className="text-xs text-gray-500 mt-1">Columns divide the compartment into vertical sections</p>
        </div>
      )}
    </div>
  )
}
