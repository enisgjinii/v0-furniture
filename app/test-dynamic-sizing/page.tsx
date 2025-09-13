/**
 * Test page for Dynamic Sizing functionality
 * Provides a comprehensive test environment for the dynamic sizing milestone
 */

"use client"

import { DynamicSizingTest } from "@/components/DynamicSizingTest"
import { DynamicFurnitureScaler } from "@/components/DynamicFurnitureScaler"
import { useFurnitureStore } from "@/store/furniture-store"

export default function TestDynamicSizingPage() {
  const selectedFurnitureId = useFurnitureStore((state) => state.selectedFurnitureId)
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Dynamic Sizing Test Environment
          </h1>
          <p className="text-gray-600">
            Test and verify the complete dynamic sizing workflow including proportional scaling,
            connected element adjustments, 3D model updates, and backend data consistency.
          </p>
        </div>
        
        {/* Dynamic Furniture Scaler Component */}
        <DynamicFurnitureScaler 
          furnitureId={selectedFurnitureId}
          enableAutoScaling={true}
          onScalingApplied={(oldDims, newDims) => {
            console.log('🔄 Scaling applied:', { oldDims, newDims })
          }}
        />
        
        {/* Test Suite */}
        <DynamicSizingTest />
      </div>
    </div>
  )
}