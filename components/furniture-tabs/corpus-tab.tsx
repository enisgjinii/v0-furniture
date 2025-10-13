"use client"

import { useState, Component, type ReactNode } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Furniture2DStructureVisualizer } from "@/components/furniture-2d-structure-visualizer"
import { Package, Grid3X3 } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"
import { BaseTab, type BaseConfig } from "@/components/furniture-tabs/base-tab"
import type { BevelConfig } from "@/types/furniture-types"

class CorpusTabErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error("[v0] CorpusTab error:", error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center space-y-4">
          <div className="text-red-500 text-lg font-semibold">Unable to load corpus configuration</div>
          <p className="text-sm text-gray-600">
            There was an error loading the 3D models. Please try refreshing the page.
          </p>
          <p className="text-xs text-gray-500">Error: {this.state.error?.message}</p>
          <button
            onClick={() => this.setState({ hasError: false, error: null })}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Try Again
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

type DividerConfig = {
  id: string
  type: "horizontal" | "vertical"
  position: number
  compartmentId: string
}

interface CorpusTabProps {
  furnitureType: string
  baseConfig: BaseConfig
  onBaseConfigChange: (config: BaseConfig) => void
  shelfCount: number
  onShelfCountChange: (count: number) => void
  columnCount: number
  onColumnCountChange: (count: number) => void
  hasMountingStrip: boolean
  onMountingStripChange: (hasMountingStrip: boolean) => void
  dimensions: {
    width: number
    height: number
    depth: number
  }
  bevelConfig?: BevelConfig
  onCustomDividersChange?: (
    dividers: Array<{
      id: string
      type: "horizontal" | "vertical"
      position: number
      compartmentId: string
    }>,
  ) => void
}

export function CorpusTab({
  furnitureType,
  baseConfig,
  onBaseConfigChange,
  shelfCount,
  onShelfCountChange,
  columnCount,
  onColumnCountChange,
  hasMountingStrip,
  onMountingStripChange,
  dimensions,
  bevelConfig,
  onCustomDividersChange,
}: CorpusTabProps) {
  // Get existing custom dividers from the furniture store
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const existingDividers = selectedFurniture?.configuration?.customDividers || []

  // Initialize divisions from existing custom dividers if available
  const [divisions, setDivisions] = useState<DividerConfig[]>([])

  const handleDivisionAdd = (_type: "horizontal" | "vertical") => {
    // Visualizer manages divider creation internally and will emit updated
    // divider collections via onDividersChange. No direct state update needed here.
  }

  const handleDivisionMove = (_id: string, _newPosition: number) => {
    // Movement is reflected through onDividersChange events emitted by the visualizer.
  }

  const handleDivisionRemove = (_id: string) => {
    // Removal is handled within the visualizer; state stays in sync via onDividersChange.
  }

  const handleCustomDividersChange = (dividers: DividerConfig[]) => {
    setDivisions(dividers)
    onCustomDividersChange?.(dividers)
  }

  return (
    <CorpusTabErrorBoundary>
      <div className="space-y-6">
        {/* 2D Structure Visualizer */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Grid3X3 className="w-5 h-5" />
              Structure Layout
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Furniture2DStructureVisualizer
              dimensions={dimensions}
              shelfCount={shelfCount}
              columnCount={columnCount}
              divisions={divisions}
              onDivisionAdd={handleDivisionAdd}
              onDivisionMove={handleDivisionMove}
              onDivisionRemove={handleDivisionRemove}
              onDividersChange={handleCustomDividersChange}
              baseConfig={baseConfig}
              existingDividers={existingDividers}
              bevelConfig={bevelConfig}
            />
          </CardContent>
        </Card>

        {/* Base Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="w-5 h-5" />
              Base Configuration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <BaseTab furnitureType={furnitureType} baseConfig={baseConfig} setBaseConfig={onBaseConfigChange} />
          </CardContent>
        </Card>
      </div>
    </CorpusTabErrorBoundary>
  )
}
