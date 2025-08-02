"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Trash2, Plus, ChevronDown, ChevronRight, Check } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { getAllWoodMaterials, type WoodMaterial } from "@/utils/wood-materials-service"
import { getAllEdgeOptions, type EdgeOption } from "@/utils/edge-options-service"

interface PlateOrder {
  id: string
  position: number
  quantity: number
  length: number
  width: number
  lengthEdges: number // 0 = no edges, 1 = one edge, 2 = two edges
  widthEdges: number // 0 = no edges, 1 = one edge, 2 = two edges
  notes: string
}

// Edge Icon Component - Updated to support horizontal and vertical orientations
const EdgeIcon = ({
  edges,
  isSelected,
  onClick,
  orientation = "horizontal",
}: {
  edges: number
  isSelected: boolean
  onClick: () => void
  orientation?: "horizontal" | "vertical"
}) => {
  const getEdgeStyle = (hasEdge: boolean) => ({
    stroke: hasEdge ? "#3b82f6" : "#e5e7eb",
    strokeWidth: hasEdge ? "2" : "1",
  })

  return (
    <button
      onClick={onClick}
      className={`p-1 border rounded transition-colors ${
        isSelected ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"
      }`}
      title={edges === 0 ? "No Edge" : edges === 1 ? "1 Edge" : "2 Edges"}
    >
      <svg width="20" height="16" viewBox="0 0 20 16" className="mx-auto">
        <rect x="2" y="2" width="16" height="12" fill="none" stroke="#d1d5db" strokeWidth="1" />
        {orientation === "horizontal" ? (
          <>
            {/* Top edge */}
            <line x1="2" y1="2" x2="18" y2="2" {...getEdgeStyle(edges >= 1)} />
            {/* Bottom edge */}
            <line x1="2" y1="14" x2="18" y2="14" {...getEdgeStyle(edges >= 2)} />
          </>
        ) : (
          <>
            {/* Left edge */}
            <line x1="2" y1="2" x2="2" y2="14" {...getEdgeStyle(edges >= 1)} />
            {/* Right edge */}
            <line x1="18" y1="2" x2="18" y2="14" {...getEdgeStyle(edges >= 2)} />
          </>
        )}
      </svg>
    </button>
  )
}

// Plate Visualization Component
const PlateVisualization = ({
  plate,
  materialData,
  edgeData,
}: {
  plate: PlateOrder
  materialData?: WoodMaterial
  edgeData?: EdgeOption
}) => {
  // Calculate container size based on screen height - use half of screen height
  const containerHeight = Math.min(window.innerHeight * 0.5, 400) // Half screen height, max 400px
  const containerWidth = 350 // Slightly wider to accommodate longer plates
  const aspectRatio = plate.length / plate.width

  let displayWidth = containerWidth
  let displayHeight = containerWidth / aspectRatio

  if (displayHeight > containerHeight) {
    displayHeight = containerHeight
    displayWidth = containerHeight * aspectRatio
  }

  // For very long/thin plates, ensure minimum width for visibility
  const minWidth = 100
  const minHeight = 60

  if (displayWidth < minWidth) {
    displayWidth = minWidth
    displayHeight = minWidth / aspectRatio
  }
  if (displayHeight < minHeight) {
    displayHeight = minHeight
    displayWidth = minHeight * aspectRatio
  }

  // Final check to ensure we don't exceed container bounds
  if (displayWidth > containerWidth) {
    displayWidth = containerWidth
    displayHeight = containerWidth / aspectRatio
  }
  if (displayHeight > containerHeight) {
    displayHeight = containerHeight
    displayWidth = containerHeight * aspectRatio
  }

  const edgeThickness = Math.max(2, Math.min(displayWidth, displayHeight) * 0.02) // Responsive edge thickness

  return (
    <div className="flex items-center justify-center p-4 overflow-hidden" style={{ height: containerHeight + 80 }}>
      <div className="relative">
        {/* Dimension labels in mm */}
        <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-sm text-gray-600 font-medium whitespace-nowrap">
          {plate.length} mm
        </div>
        <div
          className="absolute -left-16 top-1/2 transform -translate-y-1/2 -rotate-90 text-sm text-gray-600 font-medium whitespace-nowrap"
          style={{ transformOrigin: "center" }}
        >
          {plate.width} mm
        </div>

        {/* Main plate */}
        <div
          className="relative border border-gray-400 bg-white shadow-sm"
          style={{
            width: displayWidth,
            height: displayHeight,
          }}
        >
          {/* Material background */}
          <div className="absolute inset-0 overflow-hidden">
            {materialData?.texture_url || materialData?.thumbnail_url ? (
              <img
                src={materialData.texture_url || materialData.thumbnail_url || "/placeholder.svg"}
                alt="Material texture"
                className="w-full h-full object-cover opacity-90"
              />
            ) : (
              <WoodTexture
                materialName={materialData?.name || "Wood"}
                className="w-full h-full"
                id={`plate-${plate.id}`}
              />
            )}
          </div>

          {/* Length edges (top and bottom) */}
          {plate.lengthEdges > 0 && (
            <>
              <div className="absolute top-0 left-0 right-0 bg-blue-600 opacity-80" style={{ height: edgeThickness }} />
              {plate.lengthEdges > 1 && (
                <div
                  className="absolute bottom-0 left-0 right-0 bg-blue-600 opacity-80"
                  style={{ height: edgeThickness }}
                />
              )}
            </>
          )}

          {/* Width edges (left and right) */}
          {plate.widthEdges > 0 && (
            <>
              <div className="absolute top-0 bottom-0 left-0 bg-blue-600 opacity-80" style={{ width: edgeThickness }} />
              {plate.widthEdges > 1 && (
                <div
                  className="absolute top-0 bottom-0 right-0 bg-blue-600 opacity-80"
                  style={{ width: edgeThickness }}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// Wood Texture Component - Creates realistic wood grain patterns as fallback
const WoodTexture = ({ materialName, className, id }: { materialName: string; className?: string; id?: string }) => {
  const name = materialName.toLowerCase()
  const patternId = id || `pattern-${Math.random().toString(36).substr(2, 9)}`

  // Generate wood grain pattern based on material type
  const getWoodPattern = () => {
    if (name.includes("oak") || name.includes("hrast")) {
      if (name.includes("white") || name.includes("bel")) {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-50 via-amber-100 to-amber-200"></div>
            <svg className="absolute inset-0 w-full h-full opacity-30">
              <defs>
                <pattern id={`oak-grain-${patternId}`} x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
                  <path d="M0,10 Q10,5 20,10 T40,10" stroke="#d97706" strokeWidth="0.5" fill="none" opacity="0.6" />
                  <path d="M0,15 Q15,12 30,15 T40,15" stroke="#b45309" strokeWidth="0.3" fill="none" opacity="0.4" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-grain-${patternId})`} />
            </svg>
          </div>
        )
      } else if (name.includes("brown") || name.includes("rjav")) {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-600 via-amber-700 to-amber-800"></div>
            <svg className="absolute inset-0 w-full h-full opacity-40">
              <defs>
                <pattern
                  id={`oak-brown-grain-${patternId}`}
                  x="0"
                  y="0"
                  width="35"
                  height="18"
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M0,9 Q8,4 17,9 T35,9" stroke="#451a03" strokeWidth="0.8" fill="none" />
                  <path d="M0,14 Q12,11 25,14 T35,14" stroke="#78350f" strokeWidth="0.5" fill="none" opacity="0.7" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-brown-grain-${patternId})`} />
            </svg>
          </div>
        )
      } else {
        return (
          <div className={`relative overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-amber-200 via-amber-300 to-amber-400"></div>
            <svg className="absolute inset-0 w-full h-full opacity-35">
              <defs>
                <pattern
                  id={`oak-natural-grain-${patternId}`}
                  x="0"
                  y="0"
                  width="38"
                  height="19"
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M0,9.5 Q9,5 19,9.5 T38,9.5" stroke="#92400e" strokeWidth="0.6" fill="none" />
                  <path d="M0,14 Q14,11 28,14 T38,14" stroke="#b45309" strokeWidth="0.4" fill="none" opacity="0.6" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#oak-natural-grain-${patternId})`} />
            </svg>
          </div>
        )
      }
    } else if (name.includes("ash") || name.includes("jesen")) {
      return (
        <div className={`relative overflow-hidden ${className}`}>
          <div className="absolute inset-0 bg-gradient-to-br from-stone-100 via-stone-200 to-stone-300"></div>
          <svg className="absolute inset-0 w-full h-full opacity-25">
            <defs>
              <pattern id={`ash-grain-${patternId}`} x="0" y="0" width="45" height="22" patternUnits="userSpaceOnUse">
                <path d="M0,11 Q11,7 22,11 T45,11" stroke="#78716c" strokeWidth="0.4" fill="none" />
                <path d="M0,16 Q18,13 36,16 T45,16" stroke="#a8a29e" strokeWidth="0.3" fill="none" opacity="0.8" />
                <path d="M0,6 Q7,3 15,6 T45,6" stroke="#57534e" strokeWidth="0.2" fill="none" opacity="0.6" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#ash-grain-${patternId})`} />
          </svg>
        </div>
      )
    }

    // Default wood texture
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <div className="absolute inset-0 bg-gradient-to-br from-amber-100 via-amber-200 to-amber-300"></div>
        <svg className="absolute inset-0 w-full h-full opacity-30">
          <defs>
            <pattern id={`default-grain-${patternId}`} x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
              <path d="M0,10 Q10,6 20,10 T40,10" stroke="#b45309" strokeWidth="0.5" fill="none" />
              <path d="M0,15 Q15,12 30,15 T40,15" stroke="#d97706" strokeWidth="0.3" fill="none" opacity="0.7" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#default-grain-${patternId})`} />
        </svg>
      </div>
    )
  }

  return getWoodPattern()
}

// Edge Fallback Component - Creates edge visualization when no image is available
const EdgeFallback = ({ edgeName, className, id }: { edgeName: string; className?: string; id?: string }) => {
  const name = edgeName.toLowerCase()
  const patternId = id || `edge-pattern-${Math.random().toString(36).substr(2, 9)}`

  // Generate edge pattern based on edge type
  const getEdgePattern = () => {
    if (name.includes("no edge") || name.includes("none")) {
      return (
        <div className={`relative overflow-hidden ${className} bg-gray-100 flex items-center justify-center`}>
          <div className="w-16 h-12 border-2 border-gray-300 bg-white rounded-sm relative">
            <div className="absolute inset-0 bg-gradient-to-r from-gray-50 to-gray-100 rounded-sm"></div>
            <div className="absolute inset-2 border border-dashed border-gray-300 rounded-sm flex items-center justify-center">
              <span className="text-xs text-gray-500 font-medium">Raw</span>
            </div>
          </div>
        </div>
      )
    } else if (name.includes("pvc") || name.includes("plastic")) {
      return (
        <div className={`relative overflow-hidden ${className} bg-gray-100 flex items-center justify-center`}>
          <div className="w-16 h-12 border-2 border-gray-400 bg-white rounded-sm relative">
            <div className="absolute inset-0 bg-gradient-to-r from-gray-100 to-gray-200 rounded-sm"></div>
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-200 to-blue-300 rounded-t-sm"></div>
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-200 to-blue-300 rounded-b-sm"></div>
            <div className="absolute inset-2 flex items-center justify-center">
              <span className="text-xs text-gray-600 font-medium">PVC</span>
            </div>
          </div>
        </div>
      )
    } else if (name.includes("abs")) {
      return (
        <div className={`relative overflow-hidden ${className} bg-gray-100 flex items-center justify-center`}>
          <div className="w-16 h-12 border-2 border-gray-400 bg-white rounded-sm relative">
            <div className="absolute inset-0 bg-gradient-to-r from-gray-200 to-gray-300 rounded-sm"></div>
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-gray-400 to-gray-500 rounded-t-sm"></div>
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-gray-400 to-gray-500 rounded-b-sm"></div>
            <div className="absolute inset-2 flex items-center justify-center">
              <span className="text-xs text-gray-600 font-medium">ABS</span>
            </div>
          </div>
        </div>
      )
    } else if (name.includes("wood") || name.includes("veneer")) {
      return (
        <div className={`relative overflow-hidden ${className} bg-amber-50 flex items-center justify-center`}>
          <div className="w-16 h-12 border-2 border-amber-400 bg-white rounded-sm relative">
            <div className="absolute inset-0 bg-gradient-to-r from-amber-100 to-amber-200 rounded-sm"></div>
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-600 to-amber-700 rounded-t-sm"></div>
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-600 to-amber-700 rounded-b-sm"></div>
            <svg className="absolute inset-0 w-full h-full opacity-30">
              <defs>
                <pattern id={`wood-edge-${patternId}`} x="0" y="0" width="20" height="10" patternUnits="userSpaceOnUse">
                  <path d="M0,5 Q5,3 10,5 T20,5" stroke="#92400e" strokeWidth="0.3" fill="none" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#wood-edge-${patternId})`} />
            </svg>
          </div>
        </div>
      )
    }

    // Default edge visualization
    return (
      <div className={`relative overflow-hidden ${className} bg-gray-100 flex items-center justify-center`}>
        <div className="w-16 h-12 border-2 border-gray-400 bg-white rounded-sm relative">
          <div className="absolute inset-0 bg-gradient-to-r from-gray-100 to-gray-200 rounded-sm"></div>
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-gray-500 to-gray-600 rounded-t-sm"></div>
          <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-gray-500 to-gray-600 rounded-b-sm"></div>
          <div className="absolute inset-2 flex items-center justify-center">
            <span className="text-xs text-gray-600 font-medium">Edge</span>
          </div>
        </div>
      </div>
    )
  }

  return getEdgePattern()
}

// Material Card Component - Simplified without zoom and price
const MaterialCard = ({
  material,
  isSelected,
  onSelect,
}: {
  material: WoodMaterial
  isSelected: boolean
  onSelect: () => void
}) => {
  const [imageError, setImageError] = useState(false)
  const [imageLoading, setImageLoading] = useState(true)

  const handleImageError = () => {
    setImageError(true)
    setImageLoading(false)
  }

  const handleImageLoad = () => {
    setImageLoading(false)
    setImageError(false)
  }

  // Use texture_url first, then thumbnail_url as fallback
  const imageUrl = material.texture_url || material.thumbnail_url

  return (
    <div
      className={`relative border-2 rounded-lg p-3 transition-all duration-200 hover:shadow-md cursor-pointer ${
        isSelected ? "border-blue-500 bg-blue-50 shadow-md" : "border-gray-200 hover:border-gray-300"
      }`}
      onClick={onSelect}
    >
      {/* Selection indicator */}
      {isSelected && (
        <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center z-10">
          <Check className="w-4 h-4 text-white" />
        </div>
      )}

      {/* Material preview */}
      <div className="aspect-[4/3] mb-3 rounded border border-gray-200 overflow-hidden bg-gray-100 relative">
        {imageUrl && !imageError ? (
          <>
            {imageLoading && (
              <WoodTexture
                materialName={material.name}
                className="w-full h-full flex items-center justify-center"
                id={`card-${material.id}`}
              >
                <div className="text-xs text-gray-600 bg-white bg-opacity-75 px-2 py-1 rounded">Loading...</div>
              </WoodTexture>
            )}
            <img
              src={imageUrl || "/placeholder.svg"}
              alt={material.name}
              className={`w-full h-full object-cover object-center transition-opacity ${imageLoading ? "opacity-0" : "opacity-100"}`}
              style={{
                objectFit: "cover",
                objectPosition: "center center",
                transform: "scale(5)",
                transformOrigin: "center center",
              }}
              onError={handleImageError}
              onLoad={handleImageLoad}
              loading="lazy"
            />
          </>
        ) : (
          <WoodTexture
            materialName={material.name}
            className="w-full h-full flex items-center justify-center"
            id={`card-fallback-${material.id}`}
          >
            <div className="text-center p-2">
              <div className="text-xs font-medium text-gray-700 mb-1">No Image</div>
              <div className="text-xs text-gray-600 leading-tight">
                {material.name.length > 15 ? material.name.substring(0, 15) + "..." : material.name}
              </div>
            </div>
          </WoodTexture>
        )}
      </div>

      {/* Material info - without price */}
      <div className="text-center">
        <div className="text-sm font-medium text-gray-800 mb-1 leading-tight">{material.name}</div>
        <div className="text-xs text-gray-600 leading-tight min-h-[2.5rem] flex items-center justify-center">
          {material.description || "No description available"}
        </div>
      </div>
    </div>
  )
}

// Edge Option Row Component - Full-width image background with overlay text
const EdgeOptionRow = ({
  edgeOption,
  isSelected,
  isDefault,
  onSelect,
}: {
  edgeOption: EdgeOption
  isSelected: boolean
  isDefault: boolean
  onSelect: () => void
}) => {
  const [imageError, setImageError] = useState(false)
  const [imageLoading, setImageLoading] = useState(true)

  const handleImageError = () => {
    console.log(`Failed to load image for edge option: ${edgeOption.name}`, {
      image_url: edgeOption.image_url,
      thumbnail_url: edgeOption.thumbnail_url,
    })
    setImageError(true)
    setImageLoading(false)
  }

  const handleImageLoad = () => {
    console.log(`Successfully loaded image for edge option: ${edgeOption.name}`)
    setImageLoading(false)
    setImageError(false)
  }

  // Use image_url first, then thumbnail_url as fallback
  const imageUrl = edgeOption.image_url || edgeOption.thumbnail_url

  console.log(`EdgeOptionRow for ${edgeOption.name}:`, {
    imageUrl,
    imageError,
    imageLoading,
    image_url: edgeOption.image_url,
    thumbnail_url: edgeOption.thumbnail_url,
  })

  return (
    <div
      className={`relative overflow-hidden border-2 rounded-lg transition-all duration-200 hover:shadow-md cursor-pointer min-h-[80px] ${
        isSelected ? "border-blue-500 bg-blue-50 shadow-md" : "border-gray-200 hover:border-gray-300"
      }`}
      onClick={onSelect}
    >
      {/* Full-width background image */}
      <div className="absolute inset-0">
        {imageUrl && !imageError ? (
          <>
            {imageLoading && (
              <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                <div className="text-sm text-gray-500">Loading image...</div>
              </div>
            )}
            <img
              src={imageUrl || "/placeholder.svg"}
              alt={edgeOption.name}
              className={`w-full h-full object-cover transition-opacity ${imageLoading ? "opacity-0 absolute" : "opacity-100"}`}
              onError={handleImageError}
              onLoad={handleImageLoad}
              loading="lazy"
            />
          </>
        ) : (
          <EdgeFallback edgeName={edgeOption.name} className="w-full h-full" id={`row-fallback-${edgeOption.id}`} />
        )}

        {/* Semi-transparent overlay for better text readability */}
        <div className={`absolute inset-0 ${isSelected ? "bg-blue-900/20" : "bg-black/30"} transition-colors`}></div>
      </div>

      {/* Content overlay */}
      <div className="relative z-10 flex items-center justify-between p-4 h-full">
        {/* Edge info with background for readability */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <div className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-md shadow-sm">
              <span className="text-sm font-medium text-gray-800">{edgeOption.name}</span>
              {isDefault && (
                <Badge variant="secondary" className="text-xs ml-2">
                  Default
                </Badge>
              )}
            </div>
          </div>
          {edgeOption.description && edgeOption.description !== "No description available" && (
            <div className="bg-white/80 backdrop-blur-sm px-3 py-1 rounded-md shadow-sm inline-block">
              <div className="text-xs text-gray-600 line-clamp-2 max-w-md">{edgeOption.description}</div>
            </div>
          )}
        </div>

        {/* Selection indicator */}
        {isSelected && (
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 shadow-lg">
            <Check className="w-5 h-5 text-white" />
          </div>
        )}
      </div>
    </div>
  )
}

// Pricing calculation functions
const calculatePlatePrice = (plate: PlateOrder, materialData?: WoodMaterial, edgeData?: EdgeOption) => {
  if (!materialData) return 0

  // Base price calculation
  const areaM2 = (plate.length * plate.width) / 1000000 // Convert mm² to m²
  const basePricePerM2 = materialData.price_per_m2 || 50 // Default price if not set
  const basePrice = areaM2 * basePricePerM2

  // Edge pricing
  let edgePrice = 0
  if (edgeData && edgeData.price_per_meter) {
    const lengthM = plate.length / 1000 // Convert mm to m
    const widthM = plate.width / 1000 // Convert mm to m

    // Calculate total edge length based on selected edges
    const totalEdgeLength = lengthM * plate.lengthEdges + widthM * plate.widthEdges
    edgePrice = totalEdgeLength * edgeData.price_per_meter
  }

  return (basePrice + edgePrice) * plate.quantity
}

const calculateTotalPrice = (
  plates: PlateOrder[],
  selectedMaterialData?: WoodMaterial,
  selectedEdgeData?: EdgeOption,
) => {
  return plates.reduce((total, plate) => {
    return total + calculatePlatePrice(plate, selectedMaterialData, selectedEdgeData)
  }, 0)
}

const formatPrice = (price: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  }).format(price)
}

export default function OrderPlatesPage() {
  const [plates, setPlates] = useState<PlateOrder[]>([
    {
      id: "1",
      position: 1,
      quantity: 1,
      length: 600,
      width: 400,
      lengthEdges: 0,
      widthEdges: 0,
      notes: "",
    },
  ])

  const [selectedMaterial, setSelectedMaterial] = useState<string>("")
  const [selectedThickness, setSelectedThickness] = useState<number>(18)
  const [selectedEdgeOption, setSelectedEdgeOption] = useState<string>("")
  const [selectedPlateId, setSelectedPlateId] = useState<string>("1") // Track selected plate for preview

  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [edgeOptions, setEdgeOptions] = useState<EdgeOption[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadingError, setLoadingError] = useState<string | null>(null)

  // Collapsible states - all start closed except material selection
  const [materialOpen, setMaterialOpen] = useState(true)
  const [thicknessOpen, setThicknessOpen] = useState(false)
  const [edgeOpen, setEdgeOpen] = useState(false)
  const [dimensionsOpen, setDimensionsOpen] = useState(false)
  const [summaryOpen, setSummaryOpen] = useState(false)

  // Load materials and edge options
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true)
        setLoadingError(null)

        console.log("Loading materials and edge options...")

        // Load materials and edge options in parallel
        const [materialsData, edgeOptionsData] = await Promise.all([
          getAllWoodMaterials(false), // Only active materials
          getAllEdgeOptions(false), // Only active edge options
        ])

        console.log("Loaded materials:", materialsData.length)
        console.log("Loaded edge options:", edgeOptionsData.length)
        console.log(
          "Edge options data:",
          edgeOptionsData.map((edge) => ({
            id: edge.id,
            name: edge.name,
            image_url: edge.image_url,
            thumbnail_url: edge.thumbnail_url,
          })),
        )

        setMaterials(materialsData)
        setEdgeOptions(edgeOptionsData)

        // Auto-select first material if available
        if (materialsData.length > 0) {
          const firstMaterial = materialsData[0]
          setSelectedMaterial(firstMaterial.id)

          // Set default thickness
          if (firstMaterial.available_dimensions && firstMaterial.available_dimensions.length > 0) {
            setSelectedThickness(firstMaterial.available_dimensions[0].thickness)
          }

          // Find default edge option for this material
          const defaultEdge = edgeOptionsData.find((edge) => edge.material_id === firstMaterial.material_id)
          if (defaultEdge) {
            setSelectedEdgeOption(defaultEdge.id)
          } else if (edgeOptionsData.length > 0) {
            // Fallback to first edge option
            setSelectedEdgeOption(edgeOptionsData[0].id)
          }
        }
      } catch (error) {
        console.error("Error loading data:", error)
        setLoadingError(error instanceof Error ? error.message : "Failed to load data")
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  // Progressive section opening logic
  useEffect(() => {
    // When material is selected, open thickness section only if multiple options exist
    if (selectedMaterial) {
      const material = materials.find((m) => m.id === selectedMaterial)
      if (material?.available_dimensions && material.available_dimensions.length > 1) {
        setThicknessOpen(true)
      }
      // If only one thickness, it's auto-selected and section stays closed
    }
  }, [selectedMaterial, materials])

  useEffect(() => {
    // Edge section stays closed until manually opened
    // User needs to manually open edge options section
  }, [selectedThickness, selectedMaterial])

  useEffect(() => {
    // When edge option is selected, open dimensions section
    if (selectedEdgeOption && selectedThickness && selectedMaterial) {
      setDimensionsOpen(true)
    }
  }, [selectedEdgeOption, selectedThickness, selectedMaterial])

  useEffect(() => {
    // When plates are configured, open summary section
    if (plates.length > 0 && selectedEdgeOption && selectedThickness && selectedMaterial) {
      // Check if at least one plate has valid dimensions
      const hasValidPlate = plates.some((plate) => plate.length > 0 && plate.width > 0)
      if (hasValidPlate) {
        setSummaryOpen(true)
      }
    }
  }, [plates, selectedEdgeOption, selectedThickness, selectedMaterial])

  // Update edge option when material changes
  useEffect(() => {
    if (selectedMaterial) {
      const material = materials.find((m) => m.id === selectedMaterial)
      if (material) {
        // Find default edge option for this material
        const defaultEdge = edgeOptions.find((edge) => edge.material_id === material.material_id)
        if (defaultEdge) {
          setSelectedEdgeOption(defaultEdge.id)
        } else {
          // Fallback to "No Edge" option or first available
          const noEdgeOption = edgeOptions.find((edge) => edge.name === "No Edge")
          if (noEdgeOption) {
            setSelectedEdgeOption(noEdgeOption.id)
          } else if (edgeOptions.length > 0) {
            setSelectedEdgeOption(edgeOptions[0].id)
          }
        }
      }
    }
  }, [selectedMaterial, materials, edgeOptions])

  const handleMaterialSelect = (materialId: string) => {
    setSelectedMaterial(materialId)

    // Check if material has only one thickness option
    const material = materials.find((m) => m.id === materialId)
    if (material?.available_dimensions && material.available_dimensions.length === 1) {
      // Auto-select the only thickness and close thickness section
      setSelectedThickness(material.available_dimensions[0].thickness)
      // Close both material and thickness sections since thickness is auto-selected
      setTimeout(() => {
        setMaterialOpen(false)
        setThicknessOpen(false)
      }, 500)
    } else {
      // Multiple thickness options available, close material section to show progress
      setTimeout(() => setMaterialOpen(false), 500)
    }
  }

  const handleThicknessSelect = (thickness: number) => {
    setSelectedThickness(thickness)
    // Close thickness section after selection
    setTimeout(() => setThicknessOpen(false), 500)
  }

  const handleEdgeSelect = (edgeId: string) => {
    setSelectedEdgeOption(edgeId)
    // Close edge section after selection
    setTimeout(() => setEdgeOpen(false), 500)
  }

  const addPlate = () => {
    const maxLength =
      selectedMaterialData?.available_dimensions.find((d) => d.thickness === selectedThickness)?.length || 2440
    const maxWidth =
      selectedMaterialData?.available_dimensions.find((d) => d.thickness === selectedThickness)?.width || 1220

    const newPlate: PlateOrder = {
      id: Date.now().toString(),
      position: plates.length + 1,
      quantity: 1,
      length: Math.min(600, maxLength), // Default to 600mm or max available
      width: Math.min(400, maxWidth), // Default to 400mm or max available
      lengthEdges: 0,
      widthEdges: 0,
      notes: "",
    }
    setPlates([...plates, newPlate])
    setSelectedPlateId(newPlate.id) // Select the new plate
  }

  const removePlate = (id: string) => {
    const updatedPlates = plates.filter((plate) => plate.id !== id)
    const reorderedPlates = updatedPlates.map((plate, index) => ({
      ...plate,
      position: index + 1,
    }))
    setPlates(reorderedPlates)

    // Update selected plate if the removed plate was selected
    if (selectedPlateId === id) {
      setSelectedPlateId(reorderedPlates.length > 0 ? reorderedPlates[0].id : "")
    }
  }

  const updatePlate = (id: string, field: keyof PlateOrder, value: any) => {
    setPlates(plates.map((plate) => (plate.id === id ? { ...plate, [field]: value } : plate)))
  }

  const calculateTotalPlates = () => {
    return plates.reduce((total, plate) => total + plate.quantity, 0)
  }

  const calculateTotalArea = () => {
    return plates.reduce((total, plate) => {
      const areaPerPlate = (plate.length * plate.width) / 1000000 // Convert to m²
      return total + areaPerPlate * plate.quantity
    }, 0)
  }

  const addToCart = () => {
    const selectedMaterialData = materials.find((m) => m.id === selectedMaterial)
    const selectedEdgeData = edgeOptions.find((e) => e.id === selectedEdgeOption)

    const cartItem = {
      id: Date.now().toString(),
      type: "plate-order",
      material: selectedMaterialData,
      thickness: selectedThickness,
      edgeOption: selectedEdgeData,
      plates,
      summary: {
        totalPlates: calculateTotalPlates(),
        totalArea: calculateTotalArea(),
        totalPrice: calculateTotalPrice(plates, selectedMaterialData, selectedEdgeData),
        orderDate: new Date().toISOString(),
      },
    }

    // Here you would typically add to a cart context or send to backend
    console.log("Adding to cart:", cartItem)

    toast({
      title: "Added to Cart",
      description: `${calculateTotalPlates()} plates added to cart for ${formatPrice(calculateTotalPrice(plates, selectedMaterialData, selectedEdgeData))}`,
    })
  }

  const selectedMaterialData = materials.find((m) => m.id === selectedMaterial)
  const selectedEdgeData = edgeOptions.find((e) => e.id === selectedEdgeOption)
  const defaultEdgeForMaterial = selectedMaterialData
    ? edgeOptions.find((edge) => edge.material_id === selectedMaterialData.material_id)
    : null
  const selectedPlate = plates.find((p) => p.id === selectedPlateId)

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading materials and edge options...</div>
        </div>
      </div>
    )
  }

  if (loadingError) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-lg text-red-600 mb-2">Error loading data</div>
            <div className="text-sm text-gray-600">{loadingError}</div>
            <Button onClick={() => window.location.reload()} className="mt-4">
              Retry
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (materials.length === 0) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-lg text-gray-600 mb-2">No materials available</div>
            <div className="text-sm text-gray-500">Please add materials in the admin panel first.</div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Main Content - Two Column Layout with Equal Width */}
      <div className="grid grid-cols-2 gap-6">
        {/* Left Column - Current Selection Display */}
        <div className="col-span-1">
          <Card className="sticky top-6 min-h-[60vh]">
            <CardHeader>
              <CardTitle>Current Selection</CardTitle>
            </CardHeader>

            <CardContent>
              <div className="space-y-4 h-full flex flex-col justify-center">
                {/* Plate Preview Only */}
                {selectedPlate && selectedMaterialData && (
                  <div className="text-center">
                    <PlateVisualization
                      plate={selectedPlate}
                      materialData={selectedMaterialData}
                      edgeData={selectedEdgeData}
                    />
                  </div>
                )}

                {!selectedPlate && <div className="text-center text-gray-500 py-8">Select a plate to see preview</div>}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Configuration Sections */}
        <div className="col-span-1 space-y-4">
          {/* Material Selection Section */}
          <Card className={selectedMaterial ? "border-green-200 bg-green-50" : ""}>
            <Collapsible open={materialOpen} onOpenChange={setMaterialOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-3 h-3 rounded-full ${selectedMaterial ? "bg-green-500" : "bg-gray-300"}`}
                      ></div>
                      <CardTitle className="text-lg">1. Material Selection</CardTitle>
                      {selectedMaterial && (
                        <Badge variant="secondary" className="ml-2">
                          {selectedMaterialData?.name}
                        </Badge>
                      )}
                    </div>
                    {materialOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium mb-4 block">Choose Material:</Label>
                      {/* Material Grid - 4 columns to fit better in half width */}
                      <div className="grid grid-cols-4 gap-3">
                        {materials.map((material) => (
                          <MaterialCard
                            key={material.id}
                            material={material}
                            isSelected={selectedMaterial === material.id}
                            onSelect={() => handleMaterialSelect(material.id)}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Thickness Section */}
          <Card className={selectedThickness && selectedMaterial ? "border-green-200 bg-green-50" : ""}>
            <Collapsible open={thicknessOpen} onOpenChange={setThicknessOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-3 h-3 rounded-full ${selectedThickness && selectedMaterial ? "bg-green-500" : "bg-gray-300"}`}
                      ></div>
                      <CardTitle className="text-lg">2. Thickness</CardTitle>
                      {selectedThickness && selectedMaterial && (
                        <Badge variant="secondary" className="ml-2">
                          {selectedThickness}mm
                        </Badge>
                      )}
                    </div>
                    {thicknessOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div>
                    <Label className="text-sm font-medium mb-3 block">Select Thickness:</Label>
                    <div className="grid grid-cols-3 gap-3">
                      {selectedMaterialData?.available_dimensions.map((dimension) => (
                        <Button
                          key={dimension.thickness}
                          variant={selectedThickness === dimension.thickness ? "default" : "outline"}
                          className="h-12 flex items-center justify-center font-medium"
                          onClick={() => handleThicknessSelect(dimension.thickness)}
                        >
                          {dimension.thickness}mm
                        </Button>
                      )) || (
                        <div className="col-span-3 text-center text-gray-500 py-4">
                          Select a material to see available thicknesses
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Edge Options Section - Now using linear layout */}
          <Card
            className={
              selectedEdgeOption && selectedThickness && selectedMaterial ? "border-green-200 bg-green-50" : ""
            }
          >
            <Collapsible open={edgeOpen} onOpenChange={setEdgeOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-3 h-3 rounded-full ${selectedEdgeOption && selectedThickness && selectedMaterial ? "bg-green-500" : "bg-gray-300"}`}
                      ></div>
                      <CardTitle className="text-lg">3. Edge Options</CardTitle>
                      {selectedEdgeData && (
                        <Badge variant="secondary" className="ml-2">
                          {selectedEdgeData.name}
                        </Badge>
                      )}
                    </div>
                    {edgeOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium mb-4 block">Choose Edge Option:</Label>
                      {/* Edge Options - Linear layout instead of grid */}
                      <div className="space-y-3">
                        {edgeOptions.map((edge) => (
                          <EdgeOptionRow
                            key={edge.id}
                            edgeOption={edge}
                            isSelected={selectedEdgeOption === edge.id}
                            isDefault={defaultEdgeForMaterial?.id === edge.id}
                            onSelect={() => handleEdgeSelect(edge.id)}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Plate Dimensions Section */}
          <Card className={plates.some((p) => p.length > 0 && p.width > 0) ? "border-green-200 bg-green-50" : ""}>
            <Collapsible open={dimensionsOpen} onOpenChange={setDimensionsOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-3 h-3 rounded-full ${plates.some((p) => p.length > 0 && p.width > 0) ? "bg-green-500" : "bg-gray-300"}`}
                      ></div>
                      <CardTitle className="text-lg">4. Plate Dimensions</CardTitle>
                      {plates.length > 0 && (
                        <Badge variant="secondary" className="ml-2">
                          {plates.length} plate{plates.length !== 1 ? "s" : ""}
                        </Badge>
                      )}
                    </div>
                    {dimensionsOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  {/* Header - Removed L Edges and W Edges text */}
                  <div className="grid grid-cols-10 gap-3 text-xs font-medium text-gray-600 border-b pb-2 mb-3">
                    <div className="col-span-1 text-center">#</div>
                    <div className="col-span-1 text-center">Qty</div>
                    <div className="col-span-2 text-center">
                      <div>Length (mm)</div>
                      <div className="text-xs text-gray-500 mt-1">
                        50 -{" "}
                        {selectedMaterialData?.available_dimensions.find((d) => d.thickness === selectedThickness)
                          ?.length || 2440}
                      </div>
                    </div>
                    <div className="col-span-2 text-center">
                      <div>Width (mm)</div>
                      <div className="text-xs text-gray-500 mt-1">
                        50 -{" "}
                        {selectedMaterialData?.available_dimensions.find((d) => d.thickness === selectedThickness)
                          ?.width || 1220}
                      </div>
                    </div>
                    <div className="col-span-3 text-center">Notes</div>
                    <div className="col-span-1 text-center">Del</div>
                  </div>

                  {/* Plate Rows */}
                  {plates.map((plate) => (
                    <div
                      key={plate.id}
                      className={`grid grid-cols-10 gap-3 items-start py-3 border-b border-gray-100 cursor-pointer transition-colors ${
                        selectedPlateId === plate.id ? "bg-blue-50 border-blue-200" : "hover:bg-gray-50"
                      }`}
                      onClick={() => setSelectedPlateId(plate.id)}
                    >
                      {/* Position */}
                      <div className="col-span-1 flex justify-center pt-1">
                        <Badge variant={selectedPlateId === plate.id ? "default" : "outline"} className="text-xs">
                          {plate.position}
                        </Badge>
                      </div>

                      {/* Quantity */}
                      <div className="col-span-1">
                        <Input
                          type="number"
                          min="1"
                          value={plate.quantity}
                          onChange={(e) => updatePlate(plate.id, "quantity", Number.parseInt(e.target.value) || 1)}
                          onFocus={(e) => e.target.select()}
                          className="h-8 w-full text-xs text-center"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedPlateId(plate.id)
                          }}
                        />
                      </div>

                      {/* Length + Length Edges (horizontal) */}
                      <div className="col-span-2">
                        <div className="space-y-2">
                          <Input
                            type="number"
                            min="50"
                            max={
                              selectedMaterialData?.available_dimensions.find((d) => d.thickness === selectedThickness)
                                ?.length || 2440
                            }
                            value={plate.length}
                            onChange={(e) => {
                              const value = Number.parseInt(e.target.value) || 0
                              updatePlate(plate.id, "length", value)
                            }}
                            onFocus={(e) => e.target.select()}
                            onBlur={(e) => {
                              const value = Number.parseInt(e.target.value) || 0
                              const maxLength =
                                selectedMaterialData?.available_dimensions.find(
                                  (d) => d.thickness === selectedThickness,
                                )?.length || 2440
                              const clampedValue = Math.min(Math.max(value, 50), maxLength)
                              if (value !== clampedValue) {
                                updatePlate(plate.id, "length", clampedValue)
                              }
                            }}
                            className={`h-8 text-xs text-center ${
                              plate.length < 50 ||
                              plate.length >
                                (selectedMaterialData?.available_dimensions.find(
                                  (d) => d.thickness === selectedThickness,
                                )?.length || 2440)
                                ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                                : ""
                            }`}
                            placeholder="mm (50-max)"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedPlateId(plate.id)
                            }}
                          />
                          <div className="flex gap-1 justify-center">
                            {[0, 1, 2].map((edgeCount) => (
                              <EdgeIcon
                                key={`length-${edgeCount}`}
                                edges={edgeCount}
                                isSelected={plate.lengthEdges === edgeCount}
                                onClick={() => updatePlate(plate.id, "lengthEdges", edgeCount)}
                                orientation="horizontal"
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Width + Width Edges (vertical) */}
                      <div className="col-span-2">
                        <div className="space-y-2">
                          <Input
                            type="number"
                            min="50"
                            max={
                              selectedMaterialData?.available_dimensions.find((d) => d.thickness === selectedThickness)
                                ?.width || 1220
                            }
                            value={plate.width}
                            onChange={(e) => {
                              const value = Number.parseInt(e.target.value) || 0
                              updatePlate(plate.id, "width", value)
                            }}
                            onFocus={(e) => e.target.select()}
                            onBlur={(e) => {
                              const value = Number.parseInt(e.target.value) || 0
                              const maxWidth =
                                selectedMaterialData?.available_dimensions.find(
                                  (d) => d.thickness === selectedThickness,
                                )?.width || 1220
                              const clampedValue = Math.min(Math.max(value, 50), maxWidth)
                              if (value !== clampedValue) {
                                updatePlate(plate.id, "width", clampedValue)
                              }
                            }}
                            className={`h-8 text-xs text-center ${
                              plate.width < 50 ||
                              plate.width >
                                (selectedMaterialData?.available_dimensions.find(
                                  (d) => d.thickness === selectedThickness,
                                )?.width || 1220)
                                ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                                : ""
                            }`}
                            placeholder="mm (50-max)"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedPlateId(plate.id)
                            }}
                          />
                          <div className="flex gap-1 justify-center">
                            {[0, 1, 2].map((edgeCount) => (
                              <EdgeIcon
                                key={`width-${edgeCount}`}
                                edges={edgeCount}
                                isSelected={plate.widthEdges === edgeCount}
                                onClick={() => updatePlate(plate.id, "widthEdges", edgeCount)}
                                orientation="vertical"
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Notes */}
                      <div className="col-span-3">
                        <Input
                          value={plate.notes}
                          onChange={(e) => updatePlate(plate.id, "notes", e.target.value)}
                          placeholder="Notes..."
                          className="h-8 text-xs"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedPlateId(plate.id)
                          }}
                        />
                      </div>

                      {/* Remove Button */}
                      <div className="col-span-1 flex justify-center pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            removePlate(plate.id)
                          }}
                          className="h-8 w-8 p-0"
                          disabled={plates.length === 1}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  {/* Add Plate Button - moved to bottom */}
                  <div className="flex justify-center mt-4 pt-3 border-t border-gray-200">
                    <Button onClick={addPlate} size="sm" variant="outline">
                      <Plus className="w-4 h-4 mr-1" />
                      Add Plate
                    </Button>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>

          {/* Order Summary Section */}
          <Card className={summaryOpen ? "border-green-200 bg-green-50" : ""}>
            <Collapsible open={summaryOpen} onOpenChange={setSummaryOpen}>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className={`w-3 h-3 rounded-full ${summaryOpen ? "bg-green-500" : "bg-gray-300"}`}></div>
                      <CardTitle className="text-lg">5. Order Summary</CardTitle>
                    </div>
                    {summaryOpen ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </div>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent>
                  <div className="space-y-6">
                    {/* Line Items */}
                    <div className="space-y-4">
                      <h4 className="font-medium text-gray-900">Order Details</h4>

                      {/* Material Line */}
                      <div className="flex justify-between items-start py-2 border-b border-gray-100">
                        <div className="flex-1">
                          <div className="font-medium text-sm">
                            {selectedMaterialData?.name || "No material selected"}
                          </div>
                          <div className="text-xs text-gray-600">
                            Thickness: {selectedThickness}mm • {calculateTotalArea().toFixed(2)} m²
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-sm">
                            {formatPrice(
                              plates.reduce((total, plate) => {
                                if (!selectedMaterialData) return total
                                const areaM2 = (plate.length * plate.width) / 1000000
                                const basePricePerM2 = selectedMaterialData.price_per_m2 || 50
                                return total + areaM2 * basePricePerM2 * plate.quantity
                              }, 0),
                            )}
                          </div>
                          <div className="text-xs text-gray-600">Material cost</div>
                        </div>
                      </div>

                      {/* Edge Line */}
                      {selectedEdgeData && (
                        <div className="flex justify-between items-start py-2 border-b border-gray-100">
                          <div className="flex-1">
                            <div className="font-medium text-sm">{selectedEdgeData.name}</div>
                            <div className="text-xs text-gray-600">
                              Edge banding •{" "}
                              {plates
                                .reduce((total, plate) => {
                                  const lengthM = plate.length / 1000
                                  const widthM = plate.width / 1000
                                  return (
                                    total + (lengthM * plate.lengthEdges + widthM * plate.widthEdges) * plate.quantity
                                  )
                                }, 0)
                                .toFixed(1)}{" "}
                              m
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium text-sm">
                              {formatPrice(
                                plates.reduce((total, plate) => {
                                  if (!selectedEdgeData?.price_per_meter) return total
                                  const lengthM = plate.length / 1000
                                  const widthM = plate.width / 1000
                                  const totalEdgeLength = lengthM * plate.lengthEdges + widthM * plate.widthEdges
                                  return total + totalEdgeLength * selectedEdgeData.price_per_meter * plate.quantity
                                }, 0),
                              )}
                            </div>
                            <div className="text-xs text-gray-600">Edge cost</div>
                          </div>
                        </div>
                      )}

                      {/* Plates Summary */}
                      <div className="flex justify-between items-start py-2 border-b border-gray-100">
                        <div className="flex-1">
                          <div className="font-medium text-sm">Plates</div>
                          <div className="text-xs text-gray-600">
                            {calculateTotalPlates()} plates • {plates.length} unique dimension
                            {plates.length !== 1 ? "s" : ""}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-sm">Included</div>
                          <div className="text-xs text-gray-600">No extra cost</div>
                        </div>
                      </div>
                    </div>

                    {/* Order Summary Totals */}
                    <div className="space-y-3 pt-4 border-t border-gray-200">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Total Plates:</span>
                        <span className="font-semibold">{calculateTotalPlates()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Total Area:</span>
                        <span className="font-semibold">{calculateTotalArea().toFixed(2)} m²</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Material:</span>
                        <span className="font-semibold text-sm">{selectedMaterialData?.name || "None selected"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Edge Option:</span>
                        <span className="font-semibold text-sm">{selectedEdgeData?.name || "None selected"}</span>
                      </div>
                      <div className="flex justify-between pt-3 border-t border-gray-200">
                        <span className="text-lg font-semibold">Total Price:</span>
                        <span className="text-lg font-bold text-green-600">
                          {formatPrice(calculateTotalPrice(plates, selectedMaterialData, selectedEdgeData))}
                        </span>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="flex justify-end pt-4">
                      <Button
                        onClick={addToCart}
                        disabled={!selectedMaterial || !selectedEdgeOption || plates.length === 0}
                        className="bg-green-600 hover:bg-green-700 text-white px-8 py-2"
                      >
                        Add to Cart • {formatPrice(calculateTotalPrice(plates, selectedMaterialData, selectedEdgeData))}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </CollapsibleContent>
            </Collapsible>
          </Card>
        </div>
      </div>
    </div>
  )
}
