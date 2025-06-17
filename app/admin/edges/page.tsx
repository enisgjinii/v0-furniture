"use client"

import { Suspense, useState, useEffect } from "react"
import Loading from "./loading"
import { Button } from "@/components/ui/button"
import { PlusCircle, AlertCircle } from "lucide-react"
import EdgeCreator from "./edge-creator"
import { useSearchParams } from "next/navigation"
import { isAdmin } from "@/utils/admin-utils"

const EdgesContent = () => {
  const searchParams = useSearchParams()
  const [showCreator, setShowCreator] = useState(false)
  const [edges, setEdges] = useState([
    { id: 1, name: "Straight Edge", price: 5.99, active: true },
    { id: 2, name: "Rounded Edge", price: 7.99, active: true },
    { id: 3, name: "Beveled Edge", price: 9.99, active: false },
  ])

  const [loading, setLoading] = useState(true)
  const [isAuthorized, setIsAuthorized] = useState(false)

  useEffect(() => {
    async function checkAccess() {
      const adminCheck = await isAdmin()
      setIsAuthorized(adminCheck)
      setLoading(false)
    }

    checkAccess()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    )
  }

  if (!isAuthorized) {
    return (
      <div className="bg-red-50 border-l-4 border-red-500 p-4 my-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <AlertCircle className="h-5 w-5 text-red-500" />
          </div>
          <div className="ml-3">
            <p className="text-sm text-red-700">You do not have permission to access this page.</p>
          </div>
        </div>
      </div>
    )
  }

  // Filter logic using searchParams
  const filter = searchParams.get("filter") || "all"
  const filteredEdges =
    filter === "all"
      ? edges
      : filter === "active"
        ? edges.filter((edge) => edge.active)
        : edges.filter((edge) => !edge.active)

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Edge Options Management</h1>
        <Button onClick={() => setShowCreator(true)} className="flex items-center gap-2">
          <PlusCircle size={18} />
          Add Edge Option
        </Button>
      </div>

      {showCreator && (
        <div className="mb-8 bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Create New Edge Option</h2>
          <EdgeCreator />
          <div className="mt-4 flex justify-end">
            <Button variant="outline" onClick={() => setShowCreator(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-4 mb-6">
        <Button
          variant={filter === "all" ? "default" : "outline"}
          onClick={() => {
            /* Update URL with filter=all */
          }}
        >
          All Edges
        </Button>
        <Button
          variant={filter === "active" ? "default" : "outline"}
          onClick={() => {
            /* Update URL with filter=active */
          }}
        >
          Active Only
        </Button>
        <Button
          variant={filter === "inactive" ? "default" : "outline"}
          onClick={() => {
            /* Update URL with filter=inactive */
          }}
        >
          Inactive Only
        </Button>
      </div>

      {/* Edges table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Price</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredEdges.map((edge) => (
              <tr key={edge.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">{edge.name}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-500">${edge.price.toFixed(2)}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      edge.active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                    }`}
                  >
                    {edge.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <Button variant="ghost" className="text-indigo-600 hover:text-indigo-900 mr-2">
                    Edit
                  </Button>
                  <Button variant="ghost" className="text-red-600 hover:text-red-900">
                    {edge.active ? "Deactivate" : "Activate"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const EdgesPage = () => {
  return (
    <Suspense fallback={<Loading />}>
      <EdgesContent />
    </Suspense>
  )
}

export default EdgesPage
