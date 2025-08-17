"use client"

import { TechnicalDrawingGenerator } from "@/components/technical-drawing-generator"
import type { Dimensions } from "@/types/furniture-types"

interface TechnicalDrawingTabProps {
  furnitureType: string
  dimensions: Dimensions
  configuration: any
  projectName?: string
}

export function TechnicalDrawingTab({
  furnitureType,
  dimensions,
  configuration,
  projectName,
}: TechnicalDrawingTabProps) {
  return (
    <div className="space-y-6">
      <div className="text-center p-6 bg-blue-50 rounded-lg">
        <h2 className="text-xl font-semibold mb-2">Professional Technical Drawings</h2>
        <p className="text-gray-600">
          Generate CAD-style technical drawings with multiple views, precise dimensions, and material specifications.
          Perfect for manufacturing and assembly documentation.
        </p>
      </div>

      <TechnicalDrawingGenerator
        furnitureType={furnitureType}
        dimensions={dimensions}
        configuration={configuration}
        projectName={projectName}
      />
    </div>
  )
}
