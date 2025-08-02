import { Skeleton } from "@/components/ui/skeleton"

export default function HardwareLoading() {
  return (
    <div className="container mx-auto px-4 space-y-4">
      <Skeleton className="h-12 w-48" />
      <div className="flex justify-between items-center mb-6">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-10 w-48" />
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>

      {/* Components Table */}
      <div className="bg-white shadow rounded-lg">
        <div className="p-6 border-b border-gray-200">
          <Skeleton className="h-6 w-56 mb-2" />
          <Skeleton className="h-4 w-72" />
        </div>

        <div className="p-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4 py-4 border-b">
              <Skeleton className="h-10 w-10 rounded" />
              <Skeleton className="h-5 w-56" />
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))}
        </div>
      </div>
      <Skeleton className="h-96" />
    </div>
  )
}
