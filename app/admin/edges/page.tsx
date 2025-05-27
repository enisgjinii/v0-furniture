"use client"

import { Suspense } from "react"
import Loading from "./loading"

const EdgesPage = () => {
  return (
    <div>
      <h1>Edges Page</h1>
      <Suspense fallback={<Loading />}>
        {/* Component that uses useSearchParams() */}
        <div>Content that might use useSearchParams</div>
      </Suspense>
    </div>
  )
}

export default EdgesPage
