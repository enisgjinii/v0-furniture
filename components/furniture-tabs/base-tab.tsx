"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import Image from "next/image"
import { getAllHardwareComponents, type HardwareComponent } from "@/utils/hardware-components-service"

export type BaseType = "none" | "plinth" | "wall-mounted" | "legs" | "standard" | "floating"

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
  wallMountHeight?: number
}

interface BaseTypeOption {
  id: BaseType
  label: string
  description: string
  icon: string
}

const BASE_TYPE_OPTIONS: BaseTypeOption[] = [
  {
    id: "none",
    label: "No Base",
    description: "Furniture sits directly on the floor",
    icon: "⬜",
  },
  {
    id: "plinth",
    label: "Plinth Base",
    description: "Continuous plinth base for a built-in look",
    icon: "▬",
  },
  {
    id: "wall-mounted",
    label: "Wall Mounted",
    description: "Furniture mounted to the wall",
    icon: "⬆",
  },
  {
    id: "legs",
    label: "Legs",
    description: "Various leg and wheel options",
    icon: "⊥",
  },
]

export const DEFAULT_BASE_CONFIG: BaseConfig = {
  id: "none",
  label: "No Base",
  type: "none",
  description: "Furniture sits directly on the floor",
  height: 0,
  placement: { type: "none", mount: "ground" },
  showSolidBase: false,
}

export function normalizeBaseConfig(config?: Partial<BaseConfig>): BaseConfig {
  if (!config) {
    return { ...DEFAULT_BASE_CONFIG }
  }
  return { ...DEFAULT_BASE_CONFIG, ...config }
}

interface BaseTabProps {
  furnitureType: string
  baseConfig: BaseConfig
  setBaseConfig: (config: BaseConfig) => void
}

function BaseTypeCard({
  option,
  isSelected,
  onSelect,
}: {
  option: BaseTypeOption
  isSelected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex flex-col items-center gap-2 rounded-lg border bg-background p-4 text-center transition",
        "hover:border-primary/60 hover:shadow",
        isSelected ? "border-primary ring-2 ring-primary/30" : "border-border",
      )}
    >
      <span className="text-2xl">{option.icon}</span>
      <span className="text-sm font-medium">{option.label}</span>
      <span className="text-[11px] text-muted-foreground">{option.description}</span>
    </button>
  )
}

function HardwareCard({
  component,
  isSelected,
  onSelect,
}: {
  component: HardwareComponent
  isSelected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "group flex flex-col gap-2 rounded-lg border bg-background p-2 text-left transition",
        "hover:border-primary/60 hover:shadow",
        isSelected ? "border-primary ring-2 ring-primary/30" : "border-border",
      )}
    >
      <div className="relative h-24 w-full overflow-hidden rounded-md bg-slate-100">
        {component.image_url ? (
          <Image
            src={component.image_url || "/placeholder.svg"}
            alt={component.name}
            fill
            className="object-contain p-2"
            sizes="(max-width: 768px) 50vw, 33vw"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
            No image
          </div>
        )}
      </div>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs font-medium leading-tight line-clamp-1">{component.name}</span>
          {component.dimensions?.height && (
            <Badge variant="secondary" className="shrink-0 px-1.5 py-0 text-[10px]">
              {component.dimensions.height} mm
            </Badge>
          )}
        </div>
        {component.description && (
          <p className="line-clamp-2 text-[11px] leading-snug text-muted-foreground">{component.description}</p>
        )}
      </div>
    </button>
  )
}

export const BaseTab = ({ furnitureType: _furnitureType, baseConfig, setBaseConfig }: BaseTabProps) => {
  const normalizedConfig = normalizeBaseConfig(baseConfig)

  const [hardwareComponents, setHardwareComponents] = useState<HardwareComponent[]>([])
  const [isLoadingHardware, setIsLoadingHardware] = useState(false)
  const [isWheelsSelected, setIsWheelsSelected] = useState(false)

  // Filter hardware based on selection
  const filteredHardware = hardwareComponents.filter((component) => {
    const isWheel =
      component.hardware_category?.toLowerCase().includes("wheel") || component.name?.toLowerCase().includes("wheel")
    return isWheelsSelected ? isWheel : !isWheel
  })

  useEffect(() => {
    const fetchHardware = async () => {
      setIsLoadingHardware(true)
      try {
        const components = await getAllHardwareComponents()
        // Filter only legs and wheels
        const legsAndWheels = components.filter(
          (c) =>
            c.hardware_category?.toLowerCase().includes("leg") ||
            c.hardware_category?.toLowerCase().includes("wheel") ||
            c.name?.toLowerCase().includes("leg") ||
            c.name?.toLowerCase().includes("wheel"),
        )
        setHardwareComponents(legsAndWheels)
      } catch (error) {
        console.error("[v0] Failed to fetch hardware components:", error)
      } finally {
        setIsLoadingHardware(false)
      }
    }
    fetchHardware()
  }, [])

  const handleBaseTypeSelect = (type: BaseType) => {
    const option = BASE_TYPE_OPTIONS.find((o) => o.id === type)
    if (!option) return

    const newConfig: BaseConfig = {
      ...DEFAULT_BASE_CONFIG,
      id: type,
      type: type,
      label: option.label,
      description: option.description,
      // Set default heights based on type
      height: type === "plinth" ? 10 : type === "wall-mounted" ? 40 : 0,
      wallMountHeight: type === "wall-mounted" ? 40 : undefined,
      placement: {
        type: type === "none" ? "none" : type === "plinth" ? "center" : type === "wall-mounted" ? "wall" : "corners",
        mount: type === "wall-mounted" ? "wall" : "ground",
      },
      showSolidBase: false,
      // Reset leg selection when changing type
      selectedLegId: undefined,
      furnitureLegId: undefined,
      modelPath: undefined,
    }
    setBaseConfig(newConfig)
  }

  const handlePlinthHeightChange = (value: string) => {
    const height = value === "" ? 0 : Number.parseFloat(value)
    if (!isNaN(height)) {
      setBaseConfig({
        ...normalizedConfig,
        height: height,
        targetHeightCm: height,
      })
    }
  }

  const handlePlinthHeightBlur = (value: string) => {
    const height = Number.parseFloat(value) || 6
    const clampedHeight = Math.min(13, Math.max(6, height))
    setBaseConfig({
      ...normalizedConfig,
      height: clampedHeight,
      targetHeightCm: clampedHeight,
    })
  }

  const handleWallMountHeightChange = (value: string) => {
    const height = value === "" ? 0 : Number.parseFloat(value)
    if (!isNaN(height)) {
      setBaseConfig({
        ...normalizedConfig,
        height: height,
        wallMountHeight: height,
      })
    }
  }

  const handleWallMountHeightBlur = (value: string) => {
    const height = Number.parseFloat(value) || 0
    const clampedHeight = Math.min(200, Math.max(0, height))
    setBaseConfig({
      ...normalizedConfig,
      height: clampedHeight,
      wallMountHeight: clampedHeight,
    })
  }

  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select()
  }

  const handleHardwareSelect = (component: HardwareComponent) => {
    // Calculate leg height from component dimensions
    const legHeightMm = component.dimensions?.height || 100
    const legHeightCm = legHeightMm / 10

    setBaseConfig({
      ...normalizedConfig,
      type: "legs",
      id: component.id,
      label: component.name,
      description: component.description || "",
      height: legHeightCm,
      targetHeightCm: legHeightCm,
      selectedLegId: component.id,
      furnitureLegId: component.id,
      modelPath: component.model_url || component.model_3d_url,
      legStyle: "furniture-leg",
      placement: { type: "corners", insetCm: 4, mount: "ground" },
    })
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="space-y-1.5">
        <Label className="text-base font-medium">Base Configuration</Label>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Choose how the furniture is supported. Select a base type and configure its settings.
        </p>
      </div>

      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Base Type</div>
        <div className="grid grid-cols-2 gap-2">
          {BASE_TYPE_OPTIONS.map((option) => (
            <BaseTypeCard
              key={option.id}
              option={option}
              isSelected={normalizedConfig.type === option.id}
              onSelect={() => handleBaseTypeSelect(option.id)}
            />
          ))}
        </div>
      </div>

      {normalizedConfig.type === "plinth" && (
        <div className="rounded-md border bg-muted/10 p-3 space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Plinth Settings</div>
          <div className="space-y-2">
            <Label htmlFor="plinth-height" className="text-xs">
              Height (6-13 cm)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="plinth-height"
                type="number"
                min={6}
                max={13}
                step={0.5}
                value={normalizedConfig.height || ""}
                onChange={(e) => handlePlinthHeightChange(e.target.value)}
                onFocus={handleInputFocus}
                onBlur={(e) => handlePlinthHeightBlur(e.target.value)}
                className="w-24"
              />
              <span className="text-xs text-muted-foreground">cm</span>
            </div>
            <p className="text-[10px] text-muted-foreground">
              The plinth extends from the left and right panels with a front panel covering the opening.
            </p>
          </div>
        </div>
      )}

      {normalizedConfig.type === "wall-mounted" && (
        <div className="rounded-md border bg-muted/10 p-3 space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Wall Mount Settings
          </div>
          <div className="space-y-2">
            <Label htmlFor="wall-height" className="text-xs">
              Height from floor (0-200 cm)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="wall-height"
                type="number"
                min={0}
                max={200}
                step={1}
                value={normalizedConfig.wallMountHeight ?? normalizedConfig.height ?? ""}
                onChange={(e) => handleWallMountHeightChange(e.target.value)}
                onFocus={handleInputFocus}
                onBlur={(e) => handleWallMountHeightBlur(e.target.value)}
                className="w-24"
              />
              <span className="text-xs text-muted-foreground">cm</span>
            </div>
            <p className="text-[10px] text-muted-foreground">Distance from the floor to the bottom of the furniture.</p>
          </div>
        </div>
      )}

      {normalizedConfig.type === "legs" && (
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Select Hardware
              </div>
              <div className="flex rounded-md bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setIsWheelsSelected(false)}
                  className={cn(
                    "flex-1 rounded-sm px-3 py-1 text-xs font-medium transition-all",
                    !isWheelsSelected
                      ? "bg-background shadow-sm text-foreground"
                      : "text-muted-foreground hover:bg-background/50",
                  )}
                >
                  Legs
                </button>
                <button
                  type="button"
                  onClick={() => setIsWheelsSelected(true)}
                  className={cn(
                    "flex-1 rounded-sm px-3 py-1 text-xs font-medium transition-all",
                    isWheelsSelected
                      ? "bg-background shadow-sm text-foreground"
                      : "text-muted-foreground hover:bg-background/50",
                  )}
                >
                  Wheels
                </button>
              </div>
            </div>

            {isLoadingHardware ? (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                Loading hardware options...
              </div>
            ) : filteredHardware.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-sm text-muted-foreground">
                <p>No {isWheelsSelected ? "wheels" : "legs"} found.</p>
                <p className="text-[10px]">Add hardware components in Admin &gt; Hardware.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                {filteredHardware.map((component) => (
                  <HardwareCard
                    key={component.id}
                    component={component}
                    isSelected={normalizedConfig.selectedLegId === component.id}
                    onSelect={() => handleHardwareSelect(component)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Summary */}
      <div className="rounded-md border bg-muted/20 p-2.5 text-xs">
        <div className="flex items-center justify-between">
          <div className="font-medium">Selected Configuration</div>
          <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
            {normalizedConfig.type}
          </Badge>
        </div>
        <div className="mt-2 space-y-1 text-[11px] text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Base</span>
            <span className="font-medium text-foreground">{normalizedConfig.label || "None"}</span>
          </div>
          {normalizedConfig.type === "plinth" && (
            <div className="flex items-center justify-between">
              <span>Plinth Height</span>
              <span className="font-medium text-foreground">{normalizedConfig.height} cm</span>
            </div>
          )}
          {normalizedConfig.type === "wall-mounted" && (
            <div className="flex items-center justify-between">
              <span>Height from Floor</span>
              <span className="font-medium text-foreground">
                {normalizedConfig.wallMountHeight ?? normalizedConfig.height} cm
              </span>
            </div>
          )}
          {normalizedConfig.type === "legs" && normalizedConfig.height > 0 && (
            <div className="flex items-center justify-between">
              <span>Leg Height</span>
              <span className="font-medium text-foreground">{normalizedConfig.height} cm</span>
            </div>
          )}
          {normalizedConfig.modelPath && (
            <div className="flex items-center justify-between">
              <span>3D Model</span>
              <span className="max-w-[12rem] truncate text-foreground">
                {normalizedConfig.modelPath.split("/").pop()}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export const BASE_OPTIONS = BASE_TYPE_OPTIONS.map((option) => ({
  id: option.id,
  label: option.label,
  type: option.id as BaseType,
  description: option.description,
  height: option.id === "plinth" ? 10 : option.id === "wall-mounted" ? 40 : 0,
  category: "foundations",
}))
