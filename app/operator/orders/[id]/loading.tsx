import { Loader2 } from "lucide-react"

export default function Loading() {
  return (
    <div className="container mx-auto p-4 sm:p-6 flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-500" />
        <p className="text-gray-600">Loading order details...</p>
      </div>
    </div>
  )
}
