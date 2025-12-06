"use client"

import { useState, Component, type ReactNode } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Furniture2DStructureVisualizer } from "@/components/furniture-2d-structure-visualizer"
import { Grid3X3, RotateCcw } from "lucide-react"
import { useFurnitureStore } from "@/store/furniture-store"
import type { BevelConfig } from "@/types/furniture-types"

type DividerConfig = {
  id: string
  type: "horizontal" | "vertical"
  position: number
  compartmentId: string
}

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

interface CorpusTabProps {
  furnitureType: string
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
  mobileCompact?: boolean
  onReset?: () => void
}

export function CorpusTab({
  furnitureType,
  shelfCount,
  onShelfCountChange,
  columnCount,
  onColumnCountChange,
  hasMountingStrip,
  onMountingStripChange,
  dimensions,
  bevelConfig,
  onCustomDividersChange,
  mobileCompact = false,
  onReset,
}: CorpusTabProps) {
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  const roomFurniture = useFurnitureStore((state) => state.roomFurniture || [])
  const selectedFurniture = selectedFurnitureId ? roomFurniture.find((item) => item.id === selectedFurnitureId) : null
  const existingDividers = selectedFurniture?.configuration?.customDividers || []

  const [divisions, setDivisions] = useState<DividerConfig[]>([])

  const [resetTrigger, setResetTrigger] = useState(0)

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

  const handleReset = () => {
    setResetTrigger((prev) => prev + 1)
    onReset?.()
  }

  const stats = {
    horizontal: existingDividers.filter((d) => d.type === "horizontal").length,
    vertical: existingDividers.filter((d) => d.type === "vertical").length,
    compartments: existingDividers.length + 1,
  }

  return (
    <CorpusTabErrorBoundary>
      {mobileCompact ? (
        <div className="relative mx-auto max-w-full" style={{ width: "fit-content" }}>
          <div className="text-center mb-2">
            <span className="text-sm font-medium text-blue-600">{dimensions.width} cm</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center" style={{ writingMode: "vertical-lr", transform: "rotate(180deg)" }}>
              <span className="text-sm font-medium text-blue-600">{dimensions.height} cm</span>
            </div>
            <Furniture2DStructureVisualizer
              dimensions={dimensions}
              shelfCount={shelfCount}
              columnCount={columnCount}
              divisions={divisions}
              onDivisionAdd={handleDivisionAdd}
              onDivisionMove={handleDivisionMove}
              onDivisionRemove={handleDivisionRemove}
              onDividersChange={handleCustomDividersChange}
              baseConfig={undefined}
              existingDividers={existingDividers}
              bevelConfig={bevelConfig}
              resetTrigger={resetTrigger}
              showStats={false}
              showInstructions={false}
              containerSize={{ width: 260, height: 520 }}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Grid3X3 className="w-5 h-5" />
                  Structure Layout
                </CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleReset}
                  className="flex items-center gap-1 bg-transparent"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="relative mx-auto max-w-full" style={{ width: "fit-content" }}>
                <div className="text-center mb-2">
                  <span className="text-sm font-medium text-blue-600">{dimensions.width} cm</span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className="flex items-center"
                    style={{ writingMode: "vertical-lr", transform: "rotate(180deg)" }}
                  >
                    <span className="text-sm font-medium text-blue-600">{dimensions.height} cm</span>
                  </div>
                  <Furniture2DStructureVisualizer
                    dimensions={dimensions}
                    shelfCount={shelfCount}
                    columnCount={columnCount}
                    divisions={divisions}
                    onDivisionAdd={handleDivisionAdd}
                    onDivisionMove={handleDivisionMove}
                    onDivisionRemove={handleDivisionRemove}
                    onDividersChange={handleCustomDividersChange}
                    baseConfig={undefined}
                    existingDividers={existingDividers}
                    bevelConfig={bevelConfig}
                    resetTrigger={resetTrigger}
                    showStats={false}
                    showInstructions={false}
                    containerSize={{ width: 260, height: 520 }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </CorpusTabErrorBoundary>
  )
}
