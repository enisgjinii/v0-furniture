"use client"
import { Furniture2DCustomizer } from "@/components/furniture-2d-customizer"
import { CompartmentTab } from "@/components/furniture-tabs/compartment-tab"
import { useFurnitureStore } from "@/store/furniture-store"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

interface FurnitureCompartmentCustomizerProps {
  furnitureType: string
  dimensions: {
    width: number
    height: number
    depth: number
  }
  columnCount: number
}

export function FurnitureCompartmentCustomizer({
  furnitureType,
  dimensions,
  columnCount,
}: FurnitureCompartmentCustomizerProps) {
  const selectedCompartment = useFurnitureStore((state) => state.selectedCompartment)
  const selectedCompartments = useFurnitureStore((state) => state.selectedCompartments)
  const clearCompartmentSelection = useFurnitureStore((state) => state.clearCompartmentSelection)

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border overflow-hidden">
        <div className="p-3 bg-gray-50 border-b">
          <h3 className="font-medium">Compartment Customization</h3>
          <p className="text-xs text-gray-500">Select compartments in the diagram below to customize</p>
        </div>

        <div className="p-4">
          <Furniture2DCustomizer furnitureType={furnitureType} dimensions={dimensions} columnCount={columnCount} />

          <Separator className="my-4" />

          {selectedCompartments.length > 0 ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-medium">
                    {selectedCompartments.length > 1
                      ? `${selectedCompartments.length} compartments selected`
                      : `Compartment ${selectedCompartment! + 1}`}
                  </h4>

                  {selectedCompartments.length > 1 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedCompartments.map((index) => (
                        <Badge key={index} variant="secondary">
                          {index + 1}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <Button variant="outline" size="sm" onClick={() => clearCompartmentSelection()}>
                  Clear Selection
                </Button>
              </div>

              <CompartmentTab furnitureType={furnitureType} />
            </div>
          ) : (
            <div className="text-center py-6 text-gray-500">
              <p>No compartment selected</p>
              <p className="text-xs mt-1">Click on a compartment in the diagram to customize it</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
