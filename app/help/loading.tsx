"use client"

import { Loader2 } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export default function HelpLoading() {
  return (
    <div className="container mx-auto px-4 py-6 space-y-4">
      {/* Header skeleton */}
      <div className="text-center mb-8">
        <Skeleton className="h-10 w-64 rounded animate-pulse mx-auto mb-4" />
        <Skeleton className="h-4 w-96 rounded animate-pulse mx-auto" />
      </div>

      {/* Search skeleton */}
      <div className="max-w-md mx-auto mb-8">
        <Skeleton className="h-12 w-full rounded animate-pulse" />
      </div>

      {/* FAQ categories skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-48 rounded animate-pulse mb-2" />
              <Skeleton className="h-4 w-full rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {[...Array(3)].map((_, j) => (
                  <Skeleton key={j} className="h-4 w-full rounded animate-pulse" />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Contact section skeleton */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48 rounded animate-pulse mb-2" />
          <Skeleton className="h-4 w-72 rounded animate-pulse" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="text-center">
                <Skeleton className="h-12 w-12 rounded-full animate-pulse mx-auto mb-4" />
                <Skeleton className="h-5 w-24 rounded animate-pulse mx-auto mb-2" />
                <Skeleton className="h-4 w-32 rounded animate-pulse mx-auto" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Loading indicator */}
      <div className="flex items-center justify-center mt-8">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-500">Loading help content...</span>
      </div>

      {/* Additional loading skeletons */}
      <Skeleton className="h-12 w-48" />
      <Skeleton className="h-96" />
    </div>
  )
}
