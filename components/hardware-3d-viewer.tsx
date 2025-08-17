"use client"

import { Canvas } from "@react-three/fiber"
import { OrbitControls, useGLTF, Environment, PerspectiveCamera } from "@react-three/drei"
import { Suspense } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Loader2 } from "lucide-react"

interface Hardware3DViewerProps {
  component: {
    id: string
    name: string
    model_3d_url?: string | null
    dimensions?: {
      width?: number
      height?: number
      depth?: number
      diameter?: number
    }
    material?: string
    finish?: string
    color?: string
    adjustment_range?: number
    available_colors?: string[]
  } | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function HardwareModel({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  try {
    return <primitive object={scene} scale={[2, 2, 2]} />
  } catch (error) {
    console.error("[v0] Failed to load 3D model:", error)
    return (
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#cccccc" />
      </mesh>
    )
  }
}

function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="flex flex-col items-center space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        <p className="text-sm text-muted-foreground">Loading 3D model...</p>
      </div>
    </div>
  )
}

export function Hardware3DViewer({ component, open, onOpenChange }: Hardware3DViewerProps) {
  if (!component) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <span>{component.name}</span>
            <Badge variant="outline">3D Model</Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="flex h-full space-x-4">
          {/* 3D Viewer */}
          <div className="flex-1 bg-gray-50 rounded-lg overflow-hidden">
            {component.model_3d_url &&
            (component.model_3d_url.endsWith(".glb") || component.model_3d_url.endsWith(".gltf")) ? (
              <Canvas>
                <PerspectiveCamera makeDefault position={[5, 5, 5]} />
                <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
                <Environment preset="studio" />
                <ambientLight intensity={0.5} />
                <directionalLight position={[10, 10, 5]} intensity={1} />
                <Suspense fallback={<LoadingSpinner />}>
                  <HardwareModel url={component.model_3d_url} />
                </Suspense>
              </Canvas>
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">No valid 3D model available</p>
              </div>
            )}
          </div>

          {/* Component Details */}
          <div className="w-80 space-y-4 overflow-y-auto">
            <div>
              <h3 className="font-semibold mb-2">Specifications</h3>
              <div className="space-y-2 text-sm">
                {component.dimensions && (
                  <div>
                    <span className="font-medium">Dimensions:</span>
                    <div className="ml-2 text-muted-foreground">
                      {component.dimensions.width && `W: ${component.dimensions.width}mm`}
                      {component.dimensions.height && ` H: ${component.dimensions.height}mm`}
                      {component.dimensions.depth && ` D: ${component.dimensions.depth}mm`}
                      {component.dimensions.diameter && ` Ø: ${component.dimensions.diameter}mm`}
                    </div>
                  </div>
                )}

                {component.material && (
                  <div>
                    <span className="font-medium">Material:</span>
                    <span className="ml-2 text-muted-foreground capitalize">
                      {component.material.replace("_", " ")}
                    </span>
                  </div>
                )}

                {component.finish && (
                  <div>
                    <span className="font-medium">Finish:</span>
                    <span className="ml-2 text-muted-foreground capitalize">{component.finish.replace("_", " ")}</span>
                  </div>
                )}

                {component.adjustment_range && (
                  <div>
                    <span className="font-medium">Adjustment Range:</span>
                    <span className="ml-2 text-muted-foreground">±{component.adjustment_range}mm</span>
                  </div>
                )}
              </div>
            </div>

            {component.available_colors && component.available_colors.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Available Colors</h3>
                <div className="flex flex-wrap gap-2">
                  {component.available_colors.map((color) => (
                    <Badge key={color} variant="outline" className="capitalize">
                      {color}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="text-xs text-muted-foreground">
              <p>Use mouse to rotate, zoom, and pan the 3D model</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
