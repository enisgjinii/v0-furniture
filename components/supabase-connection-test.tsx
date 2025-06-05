"use client"

import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"
import { useEffect, useState } from "react"
import MaterialCreationTest from "./material-creation-test"

export default function SupabaseConnectionTest() {
  const [data, setData] = useState<any>(null)
  const supabase = createClientComponentClient()

  useEffect(() => {
    async function fetchData() {
      const { data, error } = await supabase.from("test").select("*")
      if (error) {
        console.error("Error fetching data:", error)
      } else {
        setData(data)
      }
    }

    fetchData()
  }, [supabase])

  return (
    <div>
      <h1>Supabase Connection Test</h1>
      {data ? (
        <ul>
          {data.map((item: any) => (
            <li key={item.id}>{item.name}</li>
          ))}
        </ul>
      ) : (
        <p>Loading data...</p>
      )}
      <MaterialCreationTest />
    </div>
  )
}
