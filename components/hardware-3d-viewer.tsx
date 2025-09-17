"use client"

import React from "react"

import type { ReactNode } from "react"

import { Canvas } from "@react-three/fiber"
import { OrbitControls, useGLTF, Environment, PerspectiveCamera } from "@react-three/drei"
import { Suspense, useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, AlertTriangle } from "lucide-react"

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
  const [loadError, setLoadError] = useState<string | null>(null)
  const [gltf, setGltf] = useState<any>(null)

  useEffect(() => {
    const loadModel = async () => {
      try {
        console.log("[v0] Attempting to load 3D model:", url)
        const result = await useGLTF.preload(url)
        setGltf(result)
        console.log("[v0] Successfully loaded 3D model:", url)
      } catch (error) {
        console.error("[v0] Failed to load 3D model:", url, error)
        setLoadError(error instanceof Error ? error.message : "Failed to load 3D model")
      }
    }

    loadModel()
  }, [url])

  if (loadError) {
    console.log("[v0] Rendering fallback model due to error:", loadError)
    return <FallbackModel />
  }

  if (!gltf?.scene) {
    return <FallbackModel />
  }

  return <primitive object={gltf.scene} scale={[2, 2, 2]} />
}

function FallbackModel() {
  return (
    <mesh>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#cccccc" wireframe />
    </mesh>
  )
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

class ModelErrorBoundary extends React.Component<
  { children: ReactNode; modelUrl: string },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: ReactNode; modelUrl: string }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("[v0] 3D model error boundary caught error:", error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center h-full">
          <Alert variant="destructive" className="max-w-md">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Failed to load 3D model. The file may be corrupted or in an unsupported format.
              <br />
              <span className="text-xs text-muted-foreground mt-1 block">
                Model: {this.props.modelUrl.split("/").pop()}
              </span>
            </AlertDescription>
          </Alert>
        </div>
      )
    }

    return this.props.children
  }
}

export function Hardware3DViewer({ component, open, onOpenChange }: Hardware3DViewerProps) {
  if (!component) return null

  const isValidModelUrl =
    component.model_3d_url && (component.model_3d_url.endsWith(".glb") || component.model_3d_url.endsWith(".gltf"))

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
            {isValidModelUrl ? (
              <Canvas>
                <PerspectiveCamera makeDefault position={[5, 5, 5]} />
                <OrbitControls enablePan={true} enableZoom={true} enableRotate={true} />
                <Environment preset="studio" />
                <ambientLight intensity={0.5} />
                <directionalLight position={[10, 10, 5]} intensity={1} />
                <ModelErrorBoundary modelUrl={component.model_3d_url!}>
                  <Suspense fallback={<LoadingSpinner />}>
                    <HardwareModel url={component.model_3d_url!} />
                  </Suspense>
                </ModelErrorBoundary>
              </Canvas>
            ) : (
              <div className="flex items-center justify-center h-full">
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    No valid 3D model available for this component.
                    <br />
                    <span className="text-xs text-muted-foreground">Supported formats: .glb, .gltf</span>
                  </AlertDescription>
                </Alert>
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
