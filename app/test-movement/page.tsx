"use client"

import dynamic from "next/dynamic"

// Dynamically import the component to avoid SSR issues with React Three Fiber
const FurnitureMovementTest = dynamic(() => import("@/components/furniture-movement-test"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
        <p className="mt-2 text-gray-600">Loading 3D Scene...</p>
      </div>
    </div>
  ),
})

export default function TestMovementPage() {
  return (
    <div className="w-full h-screen">
      <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-20">
        <div className="bg-blue-500 text-white px-6 py-3 rounded-lg shadow-lg text-center">
          <div className="font-bold text-lg">🔍 RIGHT DRAG TEST FROM BACK VIEW</div>
          <div className="text-sm mt-1">Select furniture → Drag RIGHT → Verify X coordinate DECREASES</div>
        </div>
      </div>
      <FurnitureMovementTest />
    </div>
  )
}
