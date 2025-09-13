"use client"

import { useState } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment } from "@react-three/drei"
import { EnhancedBaseRenderer } from "@/components/furniture-parts/EnhancedBaseRenderer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"

type BaseType = "standard" | "legs" | "plinth" | "floating"
type LegStyle = "round" | "square" | "angled" | "tapered" | "hairpin" | "hairpin-modern"
type PlinthStyle = "standard" | "recessed" | "floating" | "modern"

interface BaseConfig {
  type: BaseType
  height: number
  legStyle: LegStyle
  legColor: string
  hasAdjustableFeet: boolean
  plinthStyle?: PlinthStyle
  hasKickPlate?: boolean
  kickPlateDepth?: number
}

export function BaseConfigurationDemo() {
  const [baseConfig, setBaseConfig] = useState<BaseConfig>({
    type: "legs",
    height: 15,
    legStyle: "round",
    legColor: "#222222",
    hasAdjustableFeet: false,
    plinthStyle: "standard",
    hasKickPlate: true,
    kickPlateDepth: 3
  })

  const materialProps = {
    color: "#8B4513",
    metalness: 0.1,
    roughness: 0.8
  }

  return (
    <div className="flex gap-6 p-6">
      {/* Controls */}
      <Card className="w-80">
        <CardHeader>
          <CardTitle>Base Configuration Demo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Base Type */}
          <div>
            <Label className="mb-2 block">Base Type</Label>
            <div className="grid grid-cols-2 gap-2">
              {(["standard", "legs", "plinth", "floating"] as BaseType[]).map((type) => (
                <Button
                  key={type}
                  variant={baseConfig.type === type ? "default" : "outline"}
                  size="sm"
                  onClick={() => setBaseConfig({ ...baseConfig, type })}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Button>
              ))}
            </div>
          </div>

          {/* Height */}
          {baseConfig.type !== "standard" && (
            <div>
              <Label className="mb-2 block">Height: {baseConfig.height}cm</Label>
              <input
                type="range"
                min="5"
                max="25"
                value={baseConfig.height}
                onChange={(e) => setBaseConfig({ ...baseConfig, height: parseInt(e.target.value) })}
                className="w-full"
              />
            </div>
          )}

          {/* Leg Style */}
          {baseConfig.type === "legs" && (
            <div>
              <Label className="mb-2 block">Leg Style</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["round", "square", "angled", "tapered", "hairpin", "hairpin-modern"] as LegStyle[]).map((style) => (
                  <Button
                    key={style}
                    variant={baseConfig.legStyle === style ? "default" : "outline"}
                    size="sm"
                    onClick={() => setBaseConfig({ ...baseConfig, legStyle: style })}
                  >
                    {style.replace("-", " ").replace(/\b\w/g, l => l.toUpperCase())}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Leg Color */}
          {baseConfig.type === "legs" && (
            <div>
              <Label className="mb-2 block">Leg Color</Label>
              <div className="flex gap-2 flex-wrap">
                {[
                  { name: "Black", value: "#222222" },
                  { name: "White", value: "#FFFFFF" },
                  { name: "Chrome", value: "#C0C0C0" },
                  { name: "Gold", value: "#D4AF37" },
                  { name: "Wood", value: "#A0522D" }
                ].map((color) => (
                  <Button
                    key={color.value}
                    variant={baseConfig.legColor === color.value ? "default" : "outline"}
                    size="sm"
                    onClick={() => setBaseConfig({ ...baseConfig, legColor: color.value })}
                    style={{ backgroundColor: baseConfig.legColor === color.value ? color.value : undefined }}
                  >
                    {color.name}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Adjustable Feet */}
          {baseConfig.type === "legs" && (
            <div>
              <Label className="mb-2 block">Adjustable Feet</Label>
              <Button
                variant={baseConfig.hasAdjustableFeet ? "default" : "outline"}
                size="sm"
                onClick={() => setBaseConfig({ ...baseConfig, hasAdjustableFeet: !baseConfig.hasAdjustableFeet })}
              >
                {baseConfig.hasAdjustableFeet ? "Enabled" : "Disabled"}
              </Button>
            </div>
          )}

          {/* Plinth Style */}
          {baseConfig.type === "plinth" && (
            <div>
              <Label className="mb-2 block">Plinth Style</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["standard", "recessed", "floating", "modern"] as PlinthStyle[]).map((style) => (
                  <Button
                    key={style}
                    variant={baseConfig.plinthStyle === style ? "default" : "outline"}
                    size="sm"
                    onClick={() => setBaseConfig({ ...baseConfig, plinthStyle: style })}
                  >
                    {style.charAt(0).toUpperCase() + style.slice(1)}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Kick Plate */}
          {baseConfig.type === "plinth" && (
            <div>
              <Label className="mb-2 block">Kick Plate</Label>
              <Button
                variant={baseConfig.hasKickPlate ? "default" : "outline"}
                size="sm"
                onClick={() => setBaseConfig({ ...baseConfig, hasKickPlate: !baseConfig.hasKickPlate })}
              >
                {baseConfig.hasKickPlate ? "With Kick Plate" : "Without Kick Plate"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3D Preview */}
      <Card className="flex-1">
        <CardHeader>
          <CardTitle>3D Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-96 w-full">
            <Canvas camera={{ position: [2, 2, 2], fov: 50 }}>
              <Environment preset="studio" />
              <ambientLight intensity={0.5} />
              <directionalLight position={[10, 10, 5]} intensity={1} />
              
              {/* Furniture body (simple box for demo) */}
              <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
                <boxGeometry args={[1, 1, 0.5]} />
                <meshStandardMaterial {...materialProps} />
              </mesh>

              {/* Enhanced base */}
              <EnhancedBaseRenderer
                baseConfig={baseConfig}
                width={100} // 100cm
                depth={50}  // 50cm
                materialProps={materialProps}
                position={[0, 0, 0]}
              />

              <OrbitControls enableZoom={true} enablePan={true} />
            </Canvas>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
