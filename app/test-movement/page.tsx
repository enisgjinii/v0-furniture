"use client"

import FurnitureMovementTest from "@/components/furniture-movement-test"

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
