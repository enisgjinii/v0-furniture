"use client"

import { useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { SaveDesignControl } from "@/components/save-design-control"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { RefreshCcw } from "lucide-react"

export default function TestSavePage() {
  // Simulate a builder state
  const [dims, setDims] = useState({ width: 1200, height: 2000, depth: 600 })
  const [materials, setMaterials] = useState({ type: "oak", finish: "natural" })
  const [config, setConfig] = useState({
    hasDoors: true,
    hasBackPanel: true,
    shelfCount: 4,
    columns: [{ width: 400 }, { width: 400 }, { width: 400 }],
    // add whatever else your builder produces
  })

  const getPayload = useMemo(
    () => () => ({
      furniture_type: "closet",
      dimensions: { ...dims },
      materials: { ...materials },
      model_config: {
        ...dims,
        ...config,
      },
      configuration: {
        ...config,
      },
    }),
    [dims, materials, config],
  )

  return (
    <div className="container py-8 md:py-12">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Test Save</h1>
          <p className="text-muted-foreground text-sm">
            Sign in, then click Save to store a design under your account.
          </p>
        </div>
        <SaveDesignControl getPayload={getPayload} defaultName="Sample Closet – Oak" />
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">Width: {dims.width} mm</Badge>
            <Badge variant="secondary">Height: {dims.height} mm</Badge>
            <Badge variant="secondary">Depth: {dims.depth} mm</Badge>
            <Badge variant="secondary">Material: {materials.type}</Badge>
            <Badge variant="secondary">Finish: {materials.finish}</Badge>
            <Badge variant="secondary">Shelves: {config.shelfCount}</Badge>
            <Badge variant="secondary">{config.hasDoors ? "Doors" : "Open"}</Badge>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() =>
                setDims((d) => ({
                  ...d,
                  width: d.width === 1200 ? 1600 : 1200,
                }))
              }
            >
              <RefreshCcw className="h-4 w-4 mr-2" />
              Toggle Width
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                setMaterials((m) => ({
                  ...m,
                  type: m.type === "oak" ? "walnut" : "oak",
                }))
              }
            >
              <RefreshCcw className="h-4 w-4 mr-2" />
              Toggle Material
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                setConfig((c) => ({
                  ...c,
                  hasDoors: !c.hasDoors,
                }))
              }
            >
              <RefreshCcw className="h-4 w-4 mr-2" />
              Toggle Doors
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 text-sm text-muted-foreground">
        After saving, check your My Projects to see the entry. Only admins can publish designs to the public gallery.
      </div>
    </div>
  )
}
