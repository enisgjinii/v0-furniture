import { Loader2 } from "lucide-react"

export default function BuilderLoading() {
  return (
    <div className="h-screen w-full bg-gray-50 flex items-center justify-center">
      <div className="text-center space-y-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
        <div className="space-y-2">
          <h2 className="text-xl font-semibold">Loading Furniture Builder</h2>
          <p className="text-gray-600">Preparing your design workspace...</p>
        </div>
      </div>
    </div>
  )
}
