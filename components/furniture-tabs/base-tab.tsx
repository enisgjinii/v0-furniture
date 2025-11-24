"use client"

import { Suspense, useMemo, Component, type ReactNode } from "react"
import * as THREE from "three"
import type { Material, Mesh, SkinnedMesh } from "three"
import { Canvas } from "@react-three/fiber"
import { Environment, useGLTF } from "@react-three/drei"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type BaseType = "standard" | "plinth" | "legs" | "floating" | "wall-mounted"

export type BasePlacementType = "none" | "corners" | "center" | "front-back" | "left-right" | "wall"

export type BasePlacementMount = "ground" | "body" | "wall"

export type BasePlacementAlign = "center" | "top" | "bottom"

export interface BasePlacementConfig {
  type: BasePlacementType
  insetCm?: number
  offsetXCm?: number
  offsetYCm?: number
  offsetZCm?: number
  heightRatio?: number
  mount?: BasePlacementMount
  align?: BasePlacementAlign
}

export interface BaseConfig {
  id?: string
  label?: string
  type: BaseType
  description?: string
  height: number
  modelPath?: string
  placement?: BasePlacementConfig
  targetHeightCm?: number
  scaleMultiplier?: number
  rotation?: [number, number, number]
  previewScale?: number
  disabled?: boolean
  showSolidBase?: boolean
  legStyle?: string
  legColor?: string
  hasAdjustableFeet?: boolean
  category?: string
  selectedLegId?: string
  furnitureLegId?: string
  legRadiusCm?: number
}

interface BaseOption extends BaseConfig {
  id: string
  label: string
  description: string
  category: string
  heightOptionsMm?: number[]
  colorOptions?: string[]
}

interface BaseOptionGroup {
  title: string
  options: BaseOption[]
}

const isMesh = (object: THREE.Object3D): object is Mesh => (object as Mesh).isMesh === true
const isSkinnedMesh = (object: THREE.Object3D): object is SkinnedMesh => (object as SkinnedMesh).isSkinnedMesh === true

const applyMaterialSettings = (materials: Material | Material[] | undefined) => {
  if (!materials) return

  const materialArray = Array.isArray(materials) ? materials : [materials]

  materialArray.forEach((material) => {
    if (material && "side" in material) {
      material.side = THREE.DoubleSide
    }
  })
}

interface BaseTabProps {
  furnitureType: string
  baseConfig: BaseConfig
  setBaseConfig: (config: BaseConfig) => void
}

const BASE_OPTION_GROUPS: BaseOptionGroup[] = [
  {
    title: "Foundations",
    options: [
      {
        id: "base-none",
        label: "No Base",
        type: "standard",
        description: "Cabinet sits directly on the floor.",
        height: 0,
        placement: { type: "none", mount: "ground" },
        showSolidBase: false,
        category: "foundations",
      },
      {
        id: "base-plinth",
        label: "Plinth Base",
        type: "plinth",
        description: "Continuous plinth for a built-in look.",
        height: 10,
        placement: { type: "center", mount: "ground" },
        showSolidBase: true,
        category: "foundations",
      },
      {
        id: "base-wall-mounted",
        label: "Wall Mounted",
        type: "wall-mounted",
        description: "Cabinet mounted to the wall with hidden brackets.",
        height: 0,
        placement: { type: "wall", mount: "wall" },
        showSolidBase: false,
        category: "foundations",
      },
    ],
  },
  {
    title: "Legs & Wheels",
    options: [
      {
        id: "kitchen-leg-60",
        label: "Kitchen Leg 60 mm",
        type: "legs",
        description: "Compact kitchen leg for low toe-kick applications.",
        height: 6,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/kitchen-leg-60.glb`,
        placement: { type: "corners", insetCm: 4, mount: "ground" },
        targetHeightCm: 6,
        category: "foundations",
      },
      {
        id: "kitchen-leg-100",
        label: "Kitchen Leg 100 mm",
        type: "legs",
        description: "Standard kitchen cabinet leg height.",
        height: 10,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/kitchen-leg-100.glb`,
        placement: { type: "corners", insetCm: 4, mount: "ground" },
        targetHeightCm: 10,
        category: "foundations",
      },
      {
        id: "kitchen-leg-120",
        label: "Kitchen Leg 120 mm",
        type: "legs",
        description: "Extra clearance for uneven floors or taller toe kicks.",
        height: 12,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/kitchen-leg-120.glb`,
        placement: { type: "corners", insetCm: 4, mount: "ground" },
        targetHeightCm: 12,
        category: "foundations",
      },
      {
        id: "round-leg-100",
        label: "Round Leg 100 mm",
        type: "legs",
        description: "Round profile leg for modern cabinetry.",
        height: 10,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/round-leg-100.glb`,
        placement: { type: "corners", insetCm: 3, mount: "ground" },
        targetHeightCm: 10,
        category: "foundations",
        heightOptionsMm: [55, 100, 150, 200, 250],
        colorOptions: ["white", "black", "silver", "inox", "chrome", "antracit"],
      },
      {
        id: "square-leg-100",
        label: "Square Leg 100 mm",
        type: "legs",
        description: "Square-profile leg with architectural lines.",
        height: 10,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/square-leg-100.glb`,
        placement: { type: "corners", insetCm: 3, mount: "ground" },
        targetHeightCm: 10,
        category: "foundations",
        heightOptionsMm: [55, 100, 150, 200, 250],
        colorOptions: ["white", "black", "silver", "inox", "chrome", "antracit"],
      },
      {
        id: "rolling-wheel-48",
        label: "Rolling Wheel Ø48 mm",
        type: "legs",
        description: "Locking caster for mobile cabinetry.",
        height: 7,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/rolling-wheel-diameter-48.glb`,
        placement: { type: "corners", insetCm: 5, mount: "ground" },
        targetHeightCm: 7,
        category: "foundations",
      },
      {
        id: "kitchen-leg-150-step",
        label: "Kitchen Leg 150 mm (STEP)",
        type: "legs",
        description: "Convert the STEP file to GLB/GLTF to preview and use inside the builder.",
        height: 15,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/kitchen-leg-150.glb`,
        placement: { type: "corners", insetCm: 4, mount: "ground" },
        disabled: true,
        category: "foundations",
      },
    ],
  },
  {
    title: "Closet Accessories",
    options: [
      {
        id: "clothes-rail",
        label: "Clothes Rail",
        type: "standard",
        description: "Horizontal rail spanning the wardrobe interior.",
        height: 0,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/clothes-rail.glb`,
        placement: { type: "center", mount: "body", heightRatio: 0.85, align: "center" },
        targetHeightCm: 4,
        category: "accessories",
      },
      {
        id: "clothes-rail-support",
        label: "Rail Support",
        type: "standard",
        description: "Side-mounted supports for additional rail stability.",
        height: 0,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/clothes-rail-support.glb`,
        placement: { type: "left-right", insetCm: 3, mount: "body", heightRatio: 0.85, align: "center" },
        targetHeightCm: 8,
        category: "accessories",
      },
      {
        id: "clothes-lift",
        label: "Clothes Lift",
        type: "standard",
        description: "Lift-assisted rail for tall wardrobes.",
        height: 0,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/clothes-lift.glb`,
        placement: { type: "center", mount: "body", heightRatio: 0.95, align: "top" },
        targetHeightCm: 80,
        category: "accessories",
      },
    ],
  },
  {
    title: "Kitchen Supports",
    options: [
      {
        id: "kitchen-cover-support",
        label: "Cover Support",
        type: "standard",
        description: "Support bracket for kitchen countertop runs.",
        height: 0,
        modelPath: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/hardware-models/kitchen-cover-support.glb`,
        placement: { type: "front-back", insetCm: 4, mount: "body", heightRatio: 0.05, align: "bottom" },
        targetHeightCm: 6,
        category: "supports",
      },
    ],
  },
]

export const BASE_OPTIONS = BASE_OPTION_GROUPS.flatMap((group) => group.options)

export const DEFAULT_BASE_CONFIG: BaseConfig = BASE_OPTIONS[0]

const AVAILABLE_GLB_FILES = new Set([
  "kitchen-leg-60.glb",
  "kitchen-leg-100.glb",
  "kitchen-leg-120.glb",
  "round-leg-100.glb",
  "square-leg-100.glb",
])

function isGLBAvailable(modelPath?: string): boolean {
  if (!modelPath) return false
  const filename = modelPath.split("/").pop()
  return filename ? AVAILABLE_GLB_FILES.has(filename) : false
}
// </CHANGE>

export function normalizeBaseConfig(config?: Partial<BaseConfig>): BaseConfig {
  if (!config) {
    return { ...DEFAULT_BASE_CONFIG }
  }

  const byId = config.id ? BASE_OPTIONS.find((option) => option.id === config.id) : undefined
  if (byId) {
    return { ...byId, ...config, category: byId.category }
  }

  const byTypeHeight = BASE_OPTIONS.find((option) => option.type === config.type && option.height === config.height)

  if (byTypeHeight) {
    return { ...byTypeHeight, ...config, category: byTypeHeight.category }
  }

  return { ...DEFAULT_BASE_CONFIG, ...config }
}

function preparePreviewScene(model: THREE.Object3D, option: BaseOption) {
  const root = model.clone(true)

  root.traverse((child) => {
    if (isMesh(child) || isSkinnedMesh(child)) {
      const mesh = child as Mesh | SkinnedMesh
      mesh.castShadow = true
      mesh.receiveShadow = true
      applyMaterialSettings(mesh.material)
    }
  })

  const initialBox = new THREE.Box3().setFromObject(root)
  const initialCenter = initialBox.getCenter(new THREE.Vector3())
  root.position.sub(initialCenter)

  let scale = option.previewScale ?? 1
  const baseSize = initialBox.getSize(new THREE.Vector3())
  const targetHeightMeters = option.targetHeightCm ? option.targetHeightCm / 100 : undefined

  if (targetHeightMeters && baseSize.y > 0) {
    scale = (targetHeightMeters / baseSize.y) * (option.scaleMultiplier ?? 1)
  } else if (!targetHeightMeters && Math.max(baseSize.x, baseSize.y, baseSize.z) > 0) {
    scale = (option.scaleMultiplier ?? 1) * (0.45 / Math.max(baseSize.x, baseSize.y, baseSize.z))
  }

  root.scale.setScalar(scale)

  const rotation = option.rotation?.map((deg) => THREE.MathUtils.degToRad(deg)) as [number, number, number] | undefined
  if (rotation) {
    root.rotation.set(rotation[0], rotation[1], rotation[2])
  }

  const finalBox = new THREE.Box3().setFromObject(root)
  const finalCenter = finalBox.getCenter(new THREE.Vector3())
  root.position.sub(finalCenter)

  // Create 4 legs for "legs" type options to show a more logical preview
  if (option.type === "legs" && option.placement?.type === "corners") {
    const group = new THREE.Group()
    
    // Calculate spacing based on leg size to make it look proportional
    // Use a fixed reasonable spacing for preview (e.g., 20cm square)
    const spacing = 0.2 
    
    const positions = [
      [-spacing / 2, 0, -spacing / 2],
      [spacing / 2, 0, -spacing / 2],
      [-spacing / 2, 0, spacing / 2],
      [spacing / 2, 0, spacing / 2],
    ]
    
    positions.forEach((pos) => {
      const clone = root.clone()
      // root is centered, so we just add the offset
      clone.position.add(new THREE.Vector3(pos[0], 0, pos[2]))
      group.add(clone)
    })
    
    // Re-center the group
    const groupBox = new THREE.Box3().setFromObject(group)
    const groupCenter = groupBox.getCenter(new THREE.Vector3())
    group.position.sub(groupCenter)
    
    // Scale down the group to fit the preview view
    const groupSize = groupBox.getSize(new THREE.Vector3())
    const maxGroupDim = Math.max(groupSize.x, groupSize.y, groupSize.z)
    
    // Target size is around 0.45 (similar to single leg target)
    if (maxGroupDim > 0.45) {
       const scaleDown = 0.45 / maxGroupDim
       group.scale.multiplyScalar(scaleDown)
    }
    
    return group
  }

  return root
}

class GLBErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode; fallback: ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    console.log("[v0] GLB loading error caught:", error.message)
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

function FallbackGeometry({ option }: { option: BaseOption }) {
  const geometry = useMemo(() => {
    // Different fallback shapes based on hardware type
    if (option.id.includes("wheel") || option.id.includes("rolling")) {
      return <cylinderGeometry args={[0.15, 0.15, 0.2, 16]} />
    }
    if (option.id.includes("rail")) {
      return <cylinderGeometry args={[0.05, 0.05, 0.4, 8]} />
    }
    if (option.id.includes("leg")) {
      return <cylinderGeometry args={[0.08, 0.08, 0.3, 8]} />
    }
    return <boxGeometry args={[0.3, 0.3, 0.3]} />
  }, [option.id])

  return (
    <mesh rotation={[0, 0, 0]}>
      {geometry}
      <meshStandardMaterial color="#888888" metalness={0.3} roughness={0.7} />
    </mesh>
  )
}

function BaseOptionPreview({ option }: { option: BaseOption }) {
  if (!option.modelPath || option.disabled || option.modelPath.endsWith(".step")) {
    return (
      <div className="flex h-24 w-full items-center justify-center rounded-md bg-muted text-[10px] text-muted-foreground">
        {option.disabled ? "STEP preview unavailable" : "No 3D preview"}
      </div>
    )
  }

  const isValidSupabaseUrl = option.modelPath.includes("supabase.co/storage")
  const glbAvailable = isGLBAvailable(option.modelPath)
  // </CHANGE>

  return (
    <div className="relative h-24 w-full overflow-hidden rounded-md bg-slate-900/80">
      <Canvas shadows camera={{ position: [0.75, 0.8, 0.75], fov: 32 }} dpr={[1, 1.5]} frameloop="demand">
        <ambientLight intensity={0.75} />
        <directionalLight position={[2.5, 3, 2.5]} intensity={1.2} castShadow />
        <Suspense fallback={<FallbackGeometry option={option} />}>
          <GLBErrorBoundary fallback={<FallbackGeometry option={option} />}>
            {isValidSupabaseUrl && glbAvailable ? (
              <PreviewModel option={option} />
            ) : (
              <FallbackGeometry option={option} />
            )}
            {/* </CHANGE> */}
          </GLBErrorBoundary>
        </Suspense>
        <Environment preset="city" />
      </Canvas>
    </div>
  )
}

function PreviewModel({ option }: { option: BaseOption }) {
  const modelPath = option.modelPath
  const gltf = useGLTF(modelPath)
  const scene = gltf?.scene
  const loadError = gltf ? false : true

  const prepared = useMemo(() => {
    if (!scene || loadError) return null
    return preparePreviewScene(scene, option)
  }, [scene, option, loadError])

  if (!prepared || loadError) {
    return <FallbackGeometry option={option} />
  }

  return <primitive object={prepared} />
}

interface BaseOptionCardProps {
  option: BaseOption
  isSelected: boolean
  onSelect: (option: BaseOption) => void
}

function BaseOptionCard({ option, isSelected, onSelect }: BaseOptionCardProps) {
  const disabled = option.disabled

  return (
    <button
      type="button"
      onClick={() => !disabled && onSelect(option)}
      disabled={disabled}
      className={cn(
        "group flex h-full flex-col gap-1.5 rounded-lg border bg-background p-2 text-left transition",
        "hover:border-primary/60 hover:shadow",
        isSelected ? "border-primary ring-2 ring-primary/30" : "border-border",
        disabled && "cursor-not-allowed opacity-70",
      )}
    >
      <BaseOptionPreview option={option} />
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs font-medium leading-tight">{option.label}</span>
          {option.height > 0 && (
            <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
              {option.height} cm
            </Badge>
          )}
        </div>
        <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">{option.description}</p>
      </div>
      {disabled && <p className="text-[10px] text-muted-foreground/80">Convert STEP to GLB to enable this option.</p>}
    </button>
  )
}

export const BaseTab = ({ furnitureType: _furnitureType, baseConfig, setBaseConfig }: BaseTabProps) => {
  const normalizedConfig = normalizeBaseConfig(baseConfig)
  const selectedOption = BASE_OPTIONS.find((option) => option.id === normalizedConfig.id)

  const activeHeightMm = Math.round((normalizedConfig.height ?? 0) * 10)

  const handleUpdateConfig = (updates: Partial<BaseConfig>) => {
    setBaseConfig({
      ...normalizedConfig,
      ...updates,
      id: normalizedConfig.id,
    })
  }

  const handleSelectOption = (option: BaseOption) => {
    const merged = normalizeBaseConfig({ ...normalizedConfig, ...option })
    setBaseConfig(merged)
  }

  const handleHeightSelect = (heightMm: number) => {
    const heightCm = heightMm / 10
    handleUpdateConfig({ height: heightCm, targetHeightCm: heightCm })
  }

  const handleColorSelect = (color: string) => {
    handleUpdateConfig({ legColor: color.toLowerCase() })
  }

  const formatHeight = (heightCm?: number) => {
    if (!heightCm || heightCm <= 0) return null
    const mm = Math.round(heightCm * 10)
    return mm % 10 === 0 ? `${heightCm} cm` : `${mm} mm`
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label className="text-base font-medium">Base Configuration</Label>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Choose a foundation or accessory to mount under the cabinet. 3D previews reflect the hardware that will appear
          beneath the model.
        </p>
      </div>
      <div className="space-y-3">
        {BASE_OPTION_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{group.title}</div>
            <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-3">
              {group.options.map((option) => (
                <BaseOptionCard
                  key={option.id}
                  option={option}
                  isSelected={normalizedConfig.id === option.id}
                  onSelect={handleSelectOption}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {selectedOption && (selectedOption.heightOptionsMm?.length || selectedOption.colorOptions?.length) ? (
        <div className="rounded-md border bg-muted/10 p-3 space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Customize</div>

          {selectedOption.heightOptionsMm?.length ? (
            <div className="space-y-2">
              <div className="text-[11px] font-medium text-muted-foreground">Height</div>
              <div className="flex flex-wrap gap-1.5">
                {selectedOption.heightOptionsMm.map((mm) => {
                  const cm = mm / 10
                  const label = mm % 10 === 0 ? `${cm} cm` : `${mm} mm`
                  const isActive = activeHeightMm === mm
                  return (
                    <Button
                      key={mm}
                      size="sm"
                      variant={isActive ? "default" : "outline"}
                      className="text-[11px] px-2 py-1"
                      onClick={() => handleHeightSelect(mm)}
                    >
                      {label}
                    </Button>
                  )
                })}
              </div>
            </div>
          ) : null}

          {selectedOption.colorOptions?.length ? (
            <div className="space-y-2">
              <div className="text-[11px] font-medium text-muted-foreground">Color</div>
              <div className="flex flex-wrap gap-1.5">
                {selectedOption.colorOptions.map((color) => {
                  const isActive = normalizedConfig.legColor?.toLowerCase() === color.toLowerCase()
                  return (
                    <Button
                      key={color}
                      size="sm"
                      variant={isActive ? "default" : "outline"}
                      className="capitalize text-[11px] px-2 py-1"
                      onClick={() => handleColorSelect(color)}
                    >
                      {color}
                    </Button>
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-md border bg-muted/20 p-2.5 text-xs">
        <div className="flex items-center justify-between">
          <div className="font-medium">Selected</div>
          <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
            {normalizedConfig.type}
          </Badge>
        </div>
        <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Base</span>
            <span className="font-medium text-foreground">{normalizedConfig.label}</span>
          </div>
          {normalizedConfig.height > 0 && (
            <div className="flex items-center justify-between">
              <span>Elevation</span>
              <span className="font-medium text-foreground">{formatHeight(normalizedConfig.height)}</span>
            </div>
          )}
          {normalizedConfig.modelPath && (
            <div className="flex items-center justify-between">
              <span>Asset</span>
              <span className="max-w-[12rem] truncate text-foreground">{normalizedConfig.modelPath}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
