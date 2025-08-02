"use client"

import { Loader2 } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"

export default function SystemLoading() {
  return (
    <div className="container mx-auto px-4 py-6">
      {/* Header skeleton */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <Skeleton className="h-8 w-64 rounded animate-pulse mb-2" />
          <Skeleton className="h-4 w-96 rounded animate-pulse" />
        </div>
        <Skeleton className="h-10 w-32 rounded animate-pulse" />
      </div>

      {/* Tabs skeleton */}
      <Tabs defaultValue="activity" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="activity" disabled>
            <Skeleton className="h-4 w-20 rounded animate-pulse" />
          </TabsTrigger>
          <TabsTrigger value="pricing" disabled>
            <Skeleton className="h-4 w-20 rounded animate-pulse" />
          </TabsTrigger>
          <TabsTrigger value="changes" disabled>
            <Skeleton className="h-4 w-20 rounded animate-pulse" />
          </TabsTrigger>
          <TabsTrigger value="roles" disabled>
            <Skeleton className="h-4 w-20 rounded animate-pulse" />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="activity" className="mt-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48 rounded animate-pulse mb-2" />
              <Skeleton className="h-4 w-72 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center space-x-4 p-4 border rounded">
                    <Skeleton className="h-10 w-10 rounded-full animate-pulse" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-48 rounded animate-pulse mb-2" />
                      <Skeleton className="h-3 w-32 rounded animate-pulse" />
                    </div>
                    <Skeleton className="h-6 w-16 rounded animate-pulse" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Loading indicator */}
      <div className="flex items-center justify-center mt-8">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-500">Loading system data...</span>
      </div>
    </div>
  )
}
