"use client"

import { Loader2 } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function ResetPasswordLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mx-auto mb-2" />
          <div className="h-4 w-64 bg-gray-200 rounded animate-pulse mx-auto" />
        </CardHeader>
        <CardContent>
          <div className="text-center space-y-4">
            <div className="h-16 w-16 bg-gray-200 rounded-full animate-pulse mx-auto" />
            <div className="space-y-2">
              <div className="h-4 w-48 bg-gray-200 rounded animate-pulse mx-auto" />
              <div className="h-4 w-32 bg-gray-200 rounded animate-pulse mx-auto" />
            </div>
          </div>

          <div className="flex items-center justify-center mt-6">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            <span className="ml-2 text-gray-500">Loading...</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
