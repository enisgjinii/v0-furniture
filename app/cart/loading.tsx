import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export default function CartLoading() {
  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="mb-6">
        <Skeleton className="h-8 w-48 mb-2" />
        <Skeleton className="h-5 w-32" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        {/* Cart Items - Takes up 3 columns */}
        <div className="xl:col-span-3 space-y-6">
          {/* Cart Item Skeletons */}
          {[1, 2, 3].map((item) => (
            <Card key={item} className="overflow-hidden">
              <CardContent className="p-0">
                <div className="flex">
                  {/* Material Image Skeleton */}
                  <div className="w-32 h-32 flex-shrink-0">
                    <Skeleton className="w-full h-full rounded-lg" />
                  </div>

                  {/* Content Skeleton */}
                  <div className="flex-1 p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Skeleton className="h-6 w-20" />
                          <Skeleton className="h-4 w-24" />
                        </div>

                        <div className="space-y-3">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {[1, 2, 3, 4].map((col) => (
                              <div key={col}>
                                <Skeleton className="h-4 w-16 mb-1" />
                                <Skeleton className="h-5 w-20" />
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <Skeleton className="h-8 w-8 ml-4" />
                    </div>

                    <div className="border-t border-gray-200 my-4"></div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-4 w-16" />
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-8 w-8" />
                          <Skeleton className="h-8 w-20" />
                          <Skeleton className="h-8 w-8" />
                        </div>
                      </div>

                      <div className="text-right">
                        <Skeleton className="h-6 w-20 mb-1" />
                        <Skeleton className="h-4 w-16" />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Clear Cart Button Skeleton */}
          <div className="flex justify-center pt-4">
            <Skeleton className="h-10 w-32" />
          </div>
        </div>

        {/* Order Summary Skeleton - Takes up 1 column */}
        <div className="xl:col-span-1">
          <div className="sticky top-6">
            <Card className="shadow-lg">
              <CardHeader>
                <Skeleton className="h-6 w-32" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  {[1, 2, 3].map((row) => (
                    <div key={row} className="flex justify-between">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                  ))}
                </div>

                <div className="border-t border-gray-200 my-4"></div>

                <div className="flex justify-between">
                  <Skeleton className="h-6 w-12" />
                  <Skeleton className="h-6 w-20" />
                </div>

                <Skeleton className="h-12 w-full" />

                <Skeleton className="h-3 w-48 mx-auto" />

                {/* Additional info skeleton */}
                <div className="pt-4 border-t border-gray-200 space-y-2">
                  {[1, 2].map((row) => (
                    <div key={row} className="flex justify-between">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
