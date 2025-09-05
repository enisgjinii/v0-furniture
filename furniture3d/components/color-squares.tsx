"use client"

import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { getPatternsByCategory } from "@/utils/pattern-service"
import type { Pattern } from "@/types/pattern-types"

interface ColorSquaresProps {
  selectedMaterial: string
  onSelectMaterial: (materialId: string) => void
  category: string
}

export function ColorSquares({ selectedMaterial, onSelectMaterial, category }: ColorSquaresProps) {
  const [patterns, setPatterns] = useState<Pattern[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadPatterns = async () => {
      try {
        setLoading(true)
        console.log(`Loading patterns for category: ${category}`)

        // We're passing category to getPatternsByCategory
        const fetchedPatterns = await getPatternsByCategory(category)

        console.log(
          `Received ${fetchedPatterns.length} patterns:`,
          fetchedPatterns.map((p) => `${p.name} (${p.finishType || p.category})`),
        )

        if (fetchedPatterns.length === 0) {
          console.warn("No patterns found for category:", category)
          // Provide fallback patterns if none were found
          setPatterns([
            {
              id: "oak",
              name: "Oak",
              color: "#D4BE9C",
              finishType: "wood",
              category: "solid-wood",
              thumbnail_url: null,
            },
            {
              id: "walnut",
              name: "Walnut",
              color: "#5C4033",
              finishType: "wood",
              category: "solid-wood",
              thumbnail_url: null,
            },
            {
              id: "white",
              name: "White",
              color: "#FFFFFF",
              finishType: "laminate",
              category: "premium-decor",
              thumbnail_url: null,
            },
            {
              id: "black",
              name: "Black",
              color: "#222222",
              finishType: "laminate",
              category: "premium-decor",
              thumbnail_url: null,
            },
          ])
        } else {
          setPatterns(fetchedPatterns)
        }

        setError(null)
      } catch (err) {
        console.error("Error loading patterns:", err)
        setError("Failed to load materials")
        // Provide fallback patterns
        setPatterns([
          { id: "oak", name: "Oak", color: "#D4BE9C", finishType: "wood", category: "solid-wood", thumbnail_url: null },
          {
            id: "walnut",
            name: "Walnut",
            color: "#5C4033",
            finishType: "wood",
            category: "solid-wood",
            thumbnail_url: null,
          },
          {
            id: "white",
            name: "White",
            color: "#FFFFFF",
            finishType: "laminate",
            category: "premium-decor",
            thumbnail_url: null,
          },
          {
            id: "black",
            name: "Black",
            color: "#222222",
            finishType: "laminate",
            category: "premium-decor",
            thumbnail_url: null,
          },
        ])
      } finally {
        setLoading(false)
      }
    }

    loadPatterns()
  }, [category])

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="w-16 h-16 bg-gray-200 animate-pulse rounded-md"></div>
        ))}
      </div>
    )
  }

  if (error) {
    return <div className="text-sm text-red-500">{error}</div>
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      {patterns.slice(0, 4).map((pattern) => (
        <button
          key={pattern.id}
          onClick={() => onSelectMaterial(pattern.id)}
          className={cn(
            "w-16 h-16 rounded-md border-2 transition-all",
            selectedMaterial === pattern.id ? "border-primary scale-105" : "border-gray-200 hover:border-gray-300",
          )}
          aria-label={`Select ${pattern.name}`}
          title={pattern.name}
        >
          {pattern.thumbnail_url || (pattern as any).texture_url ? (
            <img
              src={(pattern.thumbnail_url || (pattern as any).texture_url || "/placeholder.svg") as string}
              alt={pattern.name}
              className="w-full h-full object-cover rounded-sm"
            />
          ) : (
            <div className="w-full h-full rounded-sm" style={{ backgroundColor: pattern.color || "#CCCCCC" }}></div>
          )}
        </button>
      ))}
    </div>
  )
}
