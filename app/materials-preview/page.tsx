"use client"

import { useEffect, useMemo, useState } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment } from "@react-three/drei"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { FurnitureModel } from "@/components/furniture-model"
import { getAllWoodMaterials, type WoodMaterial } from "@/utils/wood-materials-service"

export default function MaterialsPreviewPage() {
  const [materials, setMaterials] = useState<WoodMaterial[]>([])
  const [filtered, setFiltered] = useState<WoodMaterial[]>([])
  const [selected, setSelected] = useState<WoodMaterial | null>(null)
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        setLoading(true)
        const data = await getAllWoodMaterials(false)
        if (!mounted) return
        setMaterials(data)
        setFiltered(data)
        setSelected((prev) => prev ?? (data.length > 0 ? data[0] : null))
      } catch (e: any) {
        if (!mounted) return
        setError(e?.message || "Failed to load materials")
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    const q = query.trim().toLowerCase()
    if (!q) {
      setFiltered(materials)
      return
    }
    setFiltered(
      materials.filter((m) =>
        [m.name, m.description, m.material_type]
          .filter(Boolean)
          .some((t) => String(t).toLowerCase().includes(q)),
      ),
    )
  }, [query, materials])

  const textureUrl = useMemo(() => {
    if (!selected) return null
    return selected.texture_url || selected.thumbnail_url || null
  }, [selected])

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Materials Preview</h1>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search materials..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-64"
          />
          <Badge variant="secondary">{filtered.length} items</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Select a Material</CardTitle>
          </CardHeader>
          <CardContent>
            {loading && <div className="text-sm text-muted-foreground">Loading materials…</div>}
            {error && <div className="text-sm text-red-600">{error}</div>}
            {!loading && !error && filtered.length === 0 && (
              <div className="text-sm text-muted-foreground">No materials found.</div>
            )}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 gap-3">
              {filtered.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setSelected(m)}
                  className={`group rounded-md border transition-all overflow-hidden text-left ${
                    selected?.id === m.id ? "border-blue-500 ring-2 ring-blue-200" : "border-gray-200 hover:border-gray-300"
                  }`}
                  title={m.name}
                >
                  <div className="aspect-[4/3] bg-gray-100">
                    {m.texture_url || m.thumbnail_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={(m.texture_url || m.thumbnail_url)!}
                        alt={m.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
                        No image
                      </div>
                    )}
                  </div>
                  <div className="p-2">
                    <div className="text-sm font-medium truncate">{m.name}</div>
                    <div className="text-xs text-muted-foreground capitalize">{m.material_type || "material"}</div>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">3D Preview</CardTitle>
            {selected ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{selected.name}</span>
                <span className="opacity-50">•</span>
                <span className="capitalize">{selected.material_type || "wood"}</span>
              </div>
            ) : null}
          </CardHeader>
          <CardContent>
            <div className="w-full h-[520px] rounded-md overflow-hidden border">
              <Canvas camera={{ position: [4, 3, 4], fov: 45 }} shadows>
                <ambientLight intensity={0.6} />
                <directionalLight position={[5, 8, 3]} intensity={1} castShadow />

                {/* Ground */}
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
                  <planeGeometry args={[20, 20]} />
                  <meshStandardMaterial color="#efefef" />
                </mesh>

                {selected && (
                  <FurnitureModel
                    type="closet"
                    dimensions={{ width: 100, height: 180, depth: 45 }}
                    material={selected.material_type || "wood"}
                    finish="natural"
                    hasDoors={true}
                    shelfCount={3}
                    materialColor="#d2b48c"
                    thumbnailUrl={textureUrl}
                    patternFinishType={(selected as any).finish_type || selected.material_type || "wood"}
                    baseConfig={{ type: "standard", height: 0, legStyle: "round", legColor: "#222222", hasAdjustableFeet: false }}
                    showFasteners={false}
                  />
                )}

                <OrbitControls enablePan enableRotate enableZoom />
                <Environment preset="apartment" />
              </Canvas>
            </div>

            <div className="flex items-center justify-end gap-2 mt-3">
              <Button variant="outline" onClick={() => selected && setSelected(selected)} disabled={!selected}>
                Reset View
              </Button>
              <Button asChild disabled={!selected}>
                <a href={textureUrl ?? undefined} target="_blank" rel="noreferrer">
                  Open Texture
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

