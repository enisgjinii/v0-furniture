"use client"

import { Suspense } from "react"
import { Loader2 } from "lucide-react"
import HybridFurnitureBuilder from "@/components/hybrid-furniture-builder"

export default function BuilderPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Suspense
        fallback={
          <div className="flex items-center justify-center h-screen">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Loading furniture builder...</span>
          </div>
        }
      >
        <HybridFurnitureBuilder />
      </Suspense>
    </div>
  )
}
