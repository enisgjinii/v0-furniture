"use client"

import dynamic from "next/dynamic"
import { Suspense } from "react"

// Dynamically import the component with SSR disabled
const FurnitureMovementTest = dynamic(() => import("@/components/furniture-movement-test"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
        <p className="mt-2 text-gray-600">Loading 3D scene...</p>
      </div>
    </div>
  ),
})

export default function TestMovementPage() {
  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold text-center mb-8">Furniture Movement Test</h1>
        <div className="bg-white rounded-lg shadow-lg p-6">
          <Suspense
            fallback={
              <div className="flex items-center justify-center h-96">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Loading...</p>
                </div>
              </div>
            }
          >
            <FurnitureMovementTest />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
