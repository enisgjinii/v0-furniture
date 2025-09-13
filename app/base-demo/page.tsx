import { BaseConfigurationDemo } from "@/components/demo/BaseConfigurationDemo"

export default function BaseDemoPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Enhanced Base Configuration Demo
          </h1>
          <p className="text-gray-600">
            Interactive demo showcasing realistic 3D leg and plinth base models with various styles and configurations.
          </p>
        </div>
        
        <BaseConfigurationDemo />
        
        <div className="mt-8 p-6 bg-white rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h3 className="font-medium mb-2">Leg Styles</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Round - Classic cylindrical legs</li>
                <li>• Square - Modern square profile</li>
                <li>• Angled - Angled design with taper</li>
                <li>• Tapered - Wider at top, narrower at bottom</li>
                <li>• Hairpin - V-shaped minimalist design</li>
                <li>• Modern Hairpin - Rounded hairpin with curves</li>
              </ul>
            </div>
            <div>
              <h3 className="font-medium mb-2">Plinth Styles</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Standard - Simple rectangular base</li>
                <li>• Recessed - Frame with recessed center</li>
                <li>• Floating - Elevated with shadow gap</li>
                <li>• Modern - Beveled edges with accent strip</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
