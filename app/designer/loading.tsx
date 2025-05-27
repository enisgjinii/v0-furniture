"use client"

import { Loader2 } from "lucide-react"

export default function DesignerLoading() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Loading Designer</h2>
        <p className="text-gray-600">Preparing your furniture design workspace...</p>
      </div>
    </div>
  )
}
